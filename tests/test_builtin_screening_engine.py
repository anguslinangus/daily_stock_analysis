# -*- coding: utf-8 -*-
"""Regression contracts for the DSA-owned screening implementation."""

import os
from pathlib import Path
import tempfile
from types import SimpleNamespace
from unittest.mock import patch

import pandas as pd
import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient as FastAPITestClient

from api.v1.router import router
from src.services.screening import REFERENCE_REVISION
from src.services.screening.dsa_provider import apply_dsa_provider_context
from src.services.screening import pipeline as screening_pipeline
from src.services.screening import post_analysis as screening_post_analysis
from src.services.screening.filter import apply_hard_filters
from src.services.screening.config import Config as ScreeningRuntimeConfig
from src.services.screening.models import HardFilterConfig, Pick, ScreeningConfig, Strategy
from src.services.screening.scorer import compute_screen_scores
from src.services.screening import snapshot as screening_snapshot
from src.services.screening.strategy import list_strategies, load_all_strategies


REPO_ROOT = Path(__file__).resolve().parents[1]
SCREENING_ROOT = REPO_ROOT / "src" / "services" / "screening"


def test_screening_modelflare_channel_uses_shared_default_endpoint() -> None:
    from src.services.screening.config import _parse_llm_channels_env

    with patch.dict(os.environ, {
        "MODELFLARE_KEY": "sk-test",
    }, clear=True):
        channels = _parse_llm_channels_env()
    assert channels[0]["base_url"] == "https://modelflare.dev/v1"
    assert channels[0]["models"] == ["openai/gpt-6.1-sol"]


def test_screening_modelflare_inherits_existing_global_model() -> None:
    from src.services.screening.config import _parse_llm_channels_env

    with patch.dict(os.environ, {
        "LLM_CHANNELS": "modelflare", "LLM_MODELFLARE_API_KEY": "sk-test",
        "LITELLM_MODEL": "openai/account-model",
    }, clear=True):
        channels = _parse_llm_channels_env()
    assert channels[0]["models"] == ["openai/account-model"]


def test_screening_engine_is_collected_from_the_internal_package() -> None:
    requirements = (REPO_ROOT / "requirements.txt").read_text(encoding="utf-8").lower()
    dockerfile = (REPO_ROOT / "docker" / "Dockerfile").read_text(encoding="utf-8")

    assert "alphasift.git" not in requirements
    assert "#egg=alphasift" not in requirements
    assert "import src.services.screening.pipeline" in dockerfile


def test_screening_routes_have_a_primary_prefix_and_no_install_endpoint() -> None:
    app = FastAPI()
    app.include_router(router, prefix="/api/v1")

    schema_paths = app.openapi()["paths"]
    assert "/api/v1/screening/status" in schema_paths
    assert "/api/v1/alphasift/status" not in schema_paths

    client = FastAPITestClient(app)
    assert client.request("OPTIONS", "/api/v1/screening/status").status_code != 404
    assert client.request("OPTIONS", "/api/v1/alphasift/status").status_code == 404
    assert client.request("POST", "/api/v1/screening/install").status_code == 404


def test_bundled_engine_keeps_source_and_license_notices() -> None:
    notice = (REPO_ROOT / "THIRD_PARTY_NOTICES.md").read_text(encoding="utf-8")
    license_text = (SCREENING_ROOT / "LICENSE").read_text(encoding="utf-8")

    assert REFERENCE_REVISION in notice
    assert "Apache License" in license_text
    derived_files = [
        *SCREENING_ROOT.glob("*.py"),
        *(SCREENING_ROOT / "strategies").glob("*.yaml"),
    ]
    assert derived_files
    for path in derived_files:
        source = path.read_text(encoding="utf-8")
        assert f"Derived from AlphaSift revision {REFERENCE_REVISION}." in source


def test_bundled_strategies_are_loaded_from_the_internal_package() -> None:
    strategies = load_all_strategies(SCREENING_ROOT / "strategies")

    assert set(strategies) == {
        "balanced_alpha",
        "blue_chip_income",
        "dual_low",
        "low_volatility_quality",
        "momentum_quality",
        "oversold_reversal",
        "quality_value",
        "shrink_pullback",
    }
    assert strategies["dual_low"].screening.factor_weights["value"] < 0.40
    for strategy in strategies.values():
        assert strategy.screening.market_scope == ["us"]
        assert strategy.screening.threshold_currency == "USD"
        assert strategy.screening.scorecard_profile.get("hot_money_activity_min") is None


def test_list_strategies_preserves_legacy_strategies_dir_override() -> None:
    strategy_yaml = """
name: custom_demo
display_name: 自定义策略
description: custom strategy
screening:
  enabled: true
  market_scope: [us]
  hard_filters: {}
  factor_weights:
    value: 1.0
  max_output: 3
""".strip()

    with tempfile.TemporaryDirectory() as temp_dir:
        strategy_path = Path(temp_dir) / "custom_demo.yaml"
        strategy_path.write_text(strategy_yaml, encoding="utf-8")

        with patch.dict(os.environ, {"STRATEGIES_DIR": temp_dir}, clear=False):
            config = ScreeningRuntimeConfig.from_env()
            strategies = list_strategies()

    assert config.strategies_dir == Path(temp_dir)
    assert [item.name for item in strategies] == ["custom_demo"]


def test_pipeline_passes_daily_history_cache_settings_to_enrichment(monkeypatch) -> None:
    snapshot_df = pd.DataFrame(
        [
            {
                "code": "AAPL",
                "name": "Apple",
                "price": 10.0,
                "change_pct": 1.2,
                "amount": 200_000_000.0,
            }
        ]
    )
    snapshot_df.attrs.update({
        "snapshot_source": "yfinance",
        "source_errors": [],
        "fallback_used": False,
    })
    strategy = Strategy(
        name="demo",
        display_name="Demo",
        description="demo",
        screening=ScreeningConfig(
            enabled=True,
            market_scope=["us"],
            hard_filters=HardFilterConfig(),
            factor_weights={"value": 1.0},
            max_output=3,
        ),
    )
    config = ScreeningRuntimeConfig(
        strategies_dir=SCREENING_ROOT / "strategies",
        daily_enrich_enabled=True,
        daily_history_cache_dir=Path("/tmp/daily-history-cache"),
        daily_history_cache_ttl_hours=6,
        post_analyzers=[],
        risk_enabled=False,
        portfolio_diversity_enabled=False,
    )
    captured: dict[str, object] = {}

    def fake_enrich_daily_features(df: pd.DataFrame, **kwargs):
        captured.update(kwargs)
        enriched = df.copy()
        enriched["daily_source"] = "cache"
        enriched.attrs["daily_errors"] = []
        enriched.attrs["daily_success_count"] = len(enriched)
        enriched.attrs["daily_source_counts"] = {"cache": len(enriched)}
        enriched.attrs["daily_quality_flag_counts"] = {}
        enriched.attrs["daily_source_order_notes"] = []
        enriched.attrs["daily_source_health"] = {}
        return enriched

    monkeypatch.setattr(screening_pipeline, "load_all_strategies", lambda _path: {"demo": strategy})
    monkeypatch.setattr(screening_pipeline, "fetch_snapshot_with_fallback", lambda *args, **kwargs: snapshot_df.copy())
    monkeypatch.setattr(screening_pipeline, "apply_hard_filters", lambda df, _filters: df.copy())
    monkeypatch.setattr(
        screening_pipeline,
        "compute_screen_scores",
        lambda df, _screening: df.assign(screen_score=88.0),
    )
    monkeypatch.setattr(screening_pipeline, "enrich_daily_features", fake_enrich_daily_features)
    monkeypatch.setattr(screening_pipeline, "apply_dsa_provider_context", lambda picks, _context: [])
    monkeypatch.setattr(screening_pipeline, "apply_risk_overlay", lambda picks, **kwargs: (picks, []))
    monkeypatch.setattr(screening_pipeline, "apply_portfolio_overlay", lambda picks, **kwargs: (picks, []))
    monkeypatch.setattr(screening_pipeline, "run_post_analyzers", lambda picks, **kwargs: (picks, []))

    history_fetcher = lambda *_args, **_kwargs: pd.DataFrame()
    result = screening_pipeline.screen(
        "demo",
        use_llm=False,
        config=config,
        daily_history_fetcher=history_fetcher,
    )

    assert captured["cache_dir"] == Path("/tmp/daily-history-cache")
    assert captured["cache_ttl_seconds"] == 6 * 60 * 60
    assert captured["history_fetcher"] is history_fetcher
    assert result.daily_enriched is True
    assert result.effective_factor_weights == {"value": 1.0}


def test_dsa_post_analyzer_records_attempted_and_capped_statuses(monkeypatch) -> None:
    picks = [
        Pick(
            rank=index,
            code=f"00000{index}",
            name=f"Stock {index}",
            final_score=90.0 - index,
            screen_score=90.0 - index,
        )
        for index in range(1, 5)
    ]
    config = ScreeningRuntimeConfig(
        strategies_dir=SCREENING_ROOT / "strategies",
        dsa_api_url="https://dsa.example",
    )

    def fake_analyze(candidates, **_kwargs):
        candidates[0].deep_analysis_status = "completed"
        candidates[0].deep_analysis_summary = "completed"
        candidates[1].deep_analysis_status = "failed"
        candidates[1].deep_analysis_summary = "failed"
        return candidates, ["one failure"]

    monkeypatch.setattr(screening_post_analysis, "analyze_picks_with_dsa", fake_analyze)
    # A completed remote overlay can move an attempted pick below an
    # unattempted one. Status ownership must follow the original attempted
    # objects, not the post-overlay list positions.
    monkeypatch.setattr(
        screening_post_analysis,
        "apply_dsa_overlay",
        lambda candidates: [candidates[2], candidates[0], candidates[3], candidates[1]],
    )

    analyzed, degradation = screening_post_analysis.run_post_analyzers(
        picks,
        analyzer_names=["dsa"],
        run_id="run-1",
        config=config,
        max_picks=2,
    )

    status_by_code = {
        pick.code: pick.post_analysis_status.get("dsa")
        for pick in analyzed
    }
    assert status_by_code == {
        "000001": "completed",
        "000002": "failed",
        "000003": "skipped",
        "000004": "skipped",
    }
    assert degradation == ["one failure"]


def test_scorecard_reranks_before_capped_dsa_analyzer(monkeypatch) -> None:
    picks = [
        Pick(
            rank=index,
            code=f"00000{index}",
            name=f"Stock {index}",
            final_score=91.0 - index,
            screen_score=91.0 - index,
            factor_scores={"value": 50.0, "stability": 50.0},
        )
        for index in range(1, 5)
    ]
    # The original fourth candidate crosses the remote Top-3 cutoff after the
    # full-pool scorecard applies its value/quality bonus.
    picks[3].factor_scores = {"value": 100.0, "stability": 100.0}
    config = ScreeningRuntimeConfig(
        strategies_dir=SCREENING_ROOT / "strategies",
        dsa_api_url="https://dsa.example",
    )
    attempted_codes: list[str] = []

    def fake_analyze(candidates, *, max_picks, **_kwargs):
        attempted = candidates[:max_picks]
        attempted_codes.extend(pick.code for pick in attempted)
        for pick in attempted:
            pick.deep_analysis_status = "completed"
        return candidates, []

    monkeypatch.setattr(screening_post_analysis, "analyze_picks_with_dsa", fake_analyze)
    monkeypatch.setattr(screening_post_analysis, "apply_dsa_overlay", lambda candidates: candidates)

    analyzed, degradation = screening_post_analysis.run_post_analyzers(
        picks,
        analyzer_names=["scorecard", "dsa"],
        run_id="run-1",
        config=config,
        max_picks=3,
    )

    assert attempted_codes == ["000001", "000004", "000002"]
    assert {
        pick.code: pick.post_analysis_status.get("dsa")
        for pick in analyzed
    } == {
        "000004": "completed",
        "000001": "completed",
        "000002": "completed",
        "000003": "skipped",
    }
    assert degradation == []


def test_external_post_analyzer_rejects_results_beyond_remote_cap(monkeypatch) -> None:
    picks = [
        Pick(
            rank=index,
            code=f"00000{index}",
            name=f"Stock {index}",
            final_score=90.0 - index,
            screen_score=90.0 - index,
        )
        for index in range(1, 4)
    ]
    config = ScreeningRuntimeConfig(
        strategies_dir=SCREENING_ROOT / "strategies",
        post_analyzer_url="https://analyzer.example/rank",
    )
    captured = {}

    def fake_post(_url, *, json, timeout):
        captured["payload"] = json
        captured["timeout"] = timeout
        return SimpleNamespace(
            raise_for_status=lambda: None,
            json=lambda: [
                {"code": "000001", "score_delta": 1.0, "risk_flags": ["submitted"]},
                {"code": "000001", "score_delta": 50.0, "risk_flags": ["duplicate"]},
                {"code": "000003", "score_delta": 50.0, "risk_flags": ["not-submitted"]},
            ],
        )

    monkeypatch.setattr(screening_post_analysis.requests, "post", fake_post)

    analyzed, degradation = screening_post_analysis.run_post_analyzers(
        picks,
        analyzer_names=["external_http"],
        run_id="run-1",
        config=config,
        max_picks=2,
    )

    by_code = {pick.code: pick for pick in analyzed}
    assert [item["code"] for item in captured["payload"]["candidates"]] == ["000001", "000002"]
    assert by_code["000001"].final_score == 90.0
    assert by_code["000001"].risk_flags == ["submitted"]
    assert by_code["000001"].post_analysis_status["external_http"] == "completed"
    assert by_code["000002"].post_analysis_status["external_http"] == "failed"
    assert by_code["000003"].final_score == 87.0
    assert by_code["000003"].risk_flags == []
    assert by_code["000003"].post_analysis_status["external_http"] == "skipped"
    assert degradation == []


def test_pipeline_uses_ranker_success_flag_instead_of_partial_llm_scores(monkeypatch) -> None:
    snapshot_df = pd.DataFrame(
        [
            {
                "code": "AAPL",
                "name": "Apple",
                "price": 10.0,
                "change_pct": 1.2,
                "amount": 200_000_000.0,
            }
        ]
    )
    snapshot_df.attrs.update({
        "snapshot_source": "yfinance",
        "source_errors": [],
        "fallback_used": False,
    })
    strategy = Strategy(
        name="demo",
        display_name="Demo",
        description="demo",
        screening=ScreeningConfig(
            enabled=True,
            market_scope=["us"],
            hard_filters=HardFilterConfig(),
            factor_weights={"value": 1.0},
            max_output=3,
        ),
    )
    config = ScreeningRuntimeConfig(
        strategies_dir=SCREENING_ROOT / "strategies",
        llm_model="openai/gpt-5-mini",
        llm_api_key="test-key",
        post_analyzers=[],
        risk_enabled=False,
        portfolio_diversity_enabled=False,
    )

    def fake_ranker(picks, *_args, **_kwargs):
        leaked_pick = picks[0]
        leaked_pick.llm_score = 99.0
        return SimpleNamespace(
            picks=picks,
            ranked=False,
            market_view="",
            selection_logic="",
            portfolio_risk="",
            coverage=0.5,
            errors=["coverage below threshold"],
        )

    monkeypatch.setattr(screening_pipeline, "load_all_strategies", lambda _path: {"demo": strategy})
    monkeypatch.setattr(screening_pipeline, "fetch_snapshot_with_fallback", lambda *args, **kwargs: snapshot_df.copy())
    monkeypatch.setattr(screening_pipeline, "apply_hard_filters", lambda df, _filters: df.copy())
    monkeypatch.setattr(
        screening_pipeline,
        "compute_screen_scores",
        lambda df, _screening: df.assign(screen_score=88.0),
    )
    monkeypatch.setattr(screening_pipeline, "apply_dsa_provider_context", lambda picks, _context: [])
    monkeypatch.setattr(screening_pipeline, "rank_candidates_with_metadata", fake_ranker)
    monkeypatch.setattr(screening_pipeline, "apply_risk_overlay", lambda picks, **kwargs: (picks, []))
    monkeypatch.setattr(screening_pipeline, "apply_portfolio_overlay", lambda picks, **kwargs: (picks, []))
    monkeypatch.setattr(screening_pipeline, "run_post_analyzers", lambda picks, **kwargs: (picks, []))

    result = screening_pipeline.screen("demo", use_llm=True, config=config)

    assert result.llm_ranked is False
    assert result.picks[0].llm_score is None
    assert result.picks[0].final_score == result.picks[0].screen_score
    assert "LLM ranking failed: fell back to screen_score" in result.degradation


def test_default_scorecard_scores_full_pool_before_seeded_rotation(monkeypatch) -> None:
    snapshot_df = pd.DataFrame([
        {
            "code": f"00000{index}",
            "name": f"Stock {index}",
            "price": 10.0,
            "change_pct": 1.0,
            "amount": 200_000_000.0,
            "raw_score": score,
        }
        for index, score in enumerate([84.2, 84.1, 84.0, 83.9, 83.8], start=1)
    ])
    snapshot_df.attrs.update({
        "snapshot_source": "yfinance",
        "source_errors": [],
        "fallback_used": False,
    })
    strategy = Strategy(
        name="demo",
        display_name="Demo",
        description="demo",
        screening=ScreeningConfig(
            enabled=True,
            market_scope=["us"],
            hard_filters=HardFilterConfig(),
            factor_weights={"value": 1.0},
            max_output=3,
        ),
    )
    config = ScreeningRuntimeConfig(
        strategies_dir=SCREENING_ROOT / "strategies",
        post_analyzers=["scorecard"],
        post_analysis_max_picks=3,
        llm_candidate_multiplier=2,
        llm_max_candidates=10,
        risk_enabled=False,
        portfolio_diversity_enabled=False,
    )
    observed_statuses: list[list[str | None]] = []
    original_variant = screening_pipeline.apply_seeded_selection_variant

    def capture_variant(picks, **kwargs):
        observed_statuses.append([
            pick.post_analysis_status.get("scorecard") for pick in picks
        ])
        return original_variant(picks, **kwargs)

    run_ids = iter(f"{index:012d}" for index in range(20))
    monkeypatch.setattr(screening_pipeline, "load_all_strategies", lambda _path: {"demo": strategy})
    monkeypatch.setattr(screening_pipeline, "fetch_snapshot_with_fallback", lambda *args, **kwargs: snapshot_df.copy())
    monkeypatch.setattr(screening_pipeline, "apply_hard_filters", lambda df, _filters: df.copy())
    monkeypatch.setattr(
        screening_pipeline,
        "compute_screen_scores",
        lambda df, _screening: df.assign(screen_score=df["raw_score"]),
    )
    monkeypatch.setattr(screening_pipeline, "apply_dsa_provider_context", lambda picks, _context: [])
    monkeypatch.setattr(screening_pipeline, "apply_seeded_selection_variant", capture_variant)
    monkeypatch.setattr(screening_pipeline.uuid, "uuid4", lambda: SimpleNamespace(hex=next(run_ids)))

    variants = {
        tuple(
            pick.code
            for pick in screening_pipeline.screen(
                "demo",
                max_output=3,
                use_llm=False,
                selection_seed="browser-a",
                config=config,
            ).picks
        )
        for _ in range(20)
    }

    assert all(statuses == ["completed"] * 5 for statuses in observed_statuses)
    assert len(variants) >= 2


def test_dsa_provider_context_respects_host_max_candidates_setting() -> None:
    picks = [
        Pick(rank=index + 1, code=f"00000{index + 1}", name=f"Stock {index + 1}", final_score=90.0, screen_score=90.0)
        for index in range(5)
    ]
    requested_codes: list[str] = []

    def get_candidate_context(code: str, _name: str) -> dict[str, object]:
        requested_codes.append(code)
        return {"enriched": True, "quote": {"price": 10.0}}

    notes = apply_dsa_provider_context(
        picks,
        {"dsa": {"max_candidates": 3, "get_candidate_context": get_candidate_context}},
    )

    assert requested_codes == ["000001", "000002", "000003"]
    assert all(pick.dsa_context.get("enriched") is True for pick in picks[:3])
    assert all(pick.dsa_context == {} for pick in picks[3:])
    assert notes == ["DSA provider context applied 3 of 3 candidates"]


def test_hard_filter_and_factor_scoring_keep_core_semantics() -> None:
    frame = pd.DataFrame(
        [
            {
                "code": "low_value",
                "name": "Low Value",
                "price": 10.0,
                "amount": 200_000_000,
                "pe_ratio": 5.0,
                "pb_ratio": 0.6,
                "turnover_rate": 2.0,
                "volume_ratio": 1.2,
                "change_pct": 0.0,
            },
            {
                "code": "high_value",
                "name": "High Value",
                "price": 10.0,
                "amount": 20_000_000,
                "pe_ratio": 15.0,
                "pb_ratio": 2.0,
                "turnover_rate": 2.0,
                "volume_ratio": 1.2,
                "change_pct": 0.0,
            },
        ]
    )

    filtered = apply_hard_filters(frame, HardFilterConfig(amount_min=100_000_000))
    assert filtered["code"].tolist() == ["low_value"]

    scored = compute_screen_scores(
        frame,
        ScreeningConfig(factor_weights={"value": 1.0}),
    ).set_index("code")
    assert scored.loc["low_value", "screen_score"] > scored.loc["high_value", "screen_score"]


# --- threshold_currency (usd-base-currency) ---------------------------------

def test_snapshot_rejects_non_us_markets_without_fetching(monkeypatch) -> None:
    from src.services.screening import snapshot_us

    monkeypatch.setattr(
        snapshot_us,
        "fetch_us_snapshot",
        lambda *args, **kwargs: (_ for _ in ()).throw(AssertionError("must not fetch")),
    )
    for market in ("cn", "hk"):
        with pytest.raises(ValueError, match="supported: us"):
            screening_snapshot.fetch_snapshot_with_fallback(market=market)


def test_us_snapshot_uses_yfinance_adapter_and_reports_missing_columns(monkeypatch, caplog) -> None:
    from src.services.screening import snapshot_us

    expected = pd.DataFrame([{"code": "AAPL", "name": "Apple", "price": 190.0, "pe_ratio": None}])
    monkeypatch.setattr(snapshot_us, "fetch_us_snapshot", lambda *args, **kwargs: expected)

    with caplog.at_level("WARNING"):
        result = screening_snapshot.fetch_snapshot_with_fallback(required_columns=["price", "pe_ratio", "amount"])

    assert result is expected
    assert "US snapshot missing columns: pe_ratio,amount" in caplog.text


class _StubFx:
    def __init__(self, rate=None, status="fresh", rate_date=None):
        from datetime import date

        self.rate = rate
        self.status = status
        self.rate_date = rate_date or date(2026, 11, 19)
        self.calls = []

    def get_quote(self, from_currency, to_currency, *, as_of=None, allow_fetch=False):
        from src.services.fx_service import FxQuote

        self.calls.append((from_currency, to_currency, allow_fetch))
        if self.rate is None:
            return FxQuote(from_currency, to_currency, None, "missing")
        return FxQuote(from_currency, to_currency, self.rate, self.status, self.rate_date)


def _hkd_threshold_screening() -> ScreeningConfig:
    return ScreeningConfig(
        enabled=True,
        market_scope=["us"],
        hard_filters=HardFilterConfig(amount_min=78_000_000.0),
        factor_weights={"value": 1.0},
        threshold_currency="HKD",
    )


def test_hkd_thresholds_convert_to_usd_boundary() -> None:
    from src.services.screening.strategy import convert_threshold_filters

    screening = _hkd_threshold_screening()
    fx = _StubFx(rate=0.1282)
    filters, notes = convert_threshold_filters(screening, "us", fx_service=fx)

    assert fx.calls == [("HKD", "USD", True)]
    assert filters.amount_min == pytest.approx(9_999_600.0)
    assert screening.hard_filters.amount_min == 78_000_000.0  # cached strategy untouched
    assert notes == []

    df = pd.DataFrame(
        [
            {"code": "AAA", "name": "Below", "price": 10.0, "amount": 9_999_000.0},
            {"code": "BBB", "name": "AtBoundary", "price": 10.0, "amount": 9_999_600.0},
            {"code": "CCC", "name": "Above", "price": 10.0, "amount": 12_000_000.0},
        ]
    )
    kept = apply_hard_filters(df, filters)
    assert list(kept["code"]) == ["BBB", "CCC"]


def test_stale_threshold_rate_adds_degradation_note() -> None:
    from datetime import date

    from src.services.screening.strategy import convert_threshold_filters

    fx = _StubFx(rate=7.2, status="stale", rate_date=date(2026, 11, 16))
    _filters, notes = convert_threshold_filters(_hkd_threshold_screening(), "us", fx_service=fx)
    assert notes == ["FX threshold conversion: HKD/USD stale rate_date=2026-11-16"]


def test_builtin_strategies_do_not_look_up_fx(monkeypatch) -> None:
    from src.services import fx_service
    from src.services.screening.strategy import convert_threshold_filters

    def _boom(*_args, **_kwargs):
        raise AssertionError("built-in USD strategy on us must not query FX")

    monkeypatch.setattr(fx_service.FxService, "get_quote", _boom)
    strategies = load_all_strategies(SCREENING_ROOT / "strategies")
    assert strategies
    for strategy in strategies.values():
        assert strategy.screening.threshold_currency == "USD"
        filters, notes = convert_threshold_filters(strategy.screening, "us")
        assert filters is strategy.screening.hard_filters
        assert notes == []


def test_missing_threshold_rate_fails_the_run(monkeypatch) -> None:
    strategy = Strategy(name="usd_demo", display_name="USD", description="", screening=_hkd_threshold_screening())
    config = ScreeningRuntimeConfig(
        strategies_dir=SCREENING_ROOT / "strategies",
        post_analyzers=[],
        risk_enabled=False,
        portfolio_diversity_enabled=False,
    )
    fetched = []
    monkeypatch.setattr(screening_pipeline, "load_all_strategies", lambda _path: {"usd_demo": strategy})
    monkeypatch.setattr(
        screening_pipeline,
        "fetch_snapshot_with_fallback",
        lambda *args, **kwargs: fetched.append(True) or pd.DataFrame(),
    )
    original = screening_pipeline.convert_threshold_filters
    monkeypatch.setattr(
        screening_pipeline,
        "convert_threshold_filters",
        lambda screening, market, **kwargs: original(screening, market, fx_service=_StubFx(rate=None)),
    )

    try:
        screening_pipeline.screen("usd_demo", use_llm=False, config=config)
    except ValueError as exc:
        assert "HKD/USD" in str(exc)
    else:  # pragma: no cover - contract violation
        raise AssertionError("expected ValueError for missing FX")
    assert fetched == []


def test_invalid_threshold_currency_fails_strategy_loading(tmp_path) -> None:
    from src.services.screening.strategy import load_strategy

    path = tmp_path / "bad.yaml"
    path.write_text(
        "name: bad\nscreening:\n  enabled: true\n  threshold_currency: EUR\n  hard_filters:\n    amount_min: 1\n",
        encoding="utf-8",
    )
    try:
        load_strategy(path)
    except ValueError as exc:
        assert "threshold_currency" in str(exc)
    else:  # pragma: no cover
        raise AssertionError("expected ValueError")

    ok = tmp_path / "ok.yaml"
    ok.write_text(
        "name: ok\nscreening:\n  enabled: true\n  threshold_currency: usd\n  hard_filters:\n    amount_min: 1\n",
        encoding="utf-8",
    )
    assert load_strategy(ok).screening.threshold_currency == "USD"
