"""Phase 6B contracts on real SQLite; model/external execution is not involved."""

from concurrent.futures import ThreadPoolExecutor
import sqlite3
import json
from threading import Event
from types import SimpleNamespace

import pytest
from sqlalchemy import event, inspect, text

from src.agent.stock_scope import extract_stock_codes
from src.config import Config
from src.services.stock_list_parser import IndexRegistry
from src.storage import ChatSessionStateConflict, DatabaseManager


@pytest.fixture(autouse=True)
def isolated_database_manager():
    DatabaseManager.reset_instance()
    Config.reset_instance()
    yield
    DatabaseManager.reset_instance()
    Config.reset_instance()


@pytest.fixture
def db(tmp_path):
    return DatabaseManager(db_url=f"sqlite:///{tmp_path / 'chat.db'}")


@pytest.fixture
def chat_stock_index(tmp_path, monkeypatch):
    from src.data import stock_index_loader
    from src.services import stock_index_remote_service

    def row(code, display, name, market="US", kind="stock", aliases=None):
        return [code, display, name, "fixture", "fx", aliases or [], market, kind, True, 1]

    payload = [
        row("AAPL", "AAPL", "苹果公司", aliases=["苹果", "AAPL.US"]),
        row("TSLA", "TSLA", "特斯拉"),
        row("MSFT", "MSFT", "微软"),
        row("BABA", "BABA", "阿里巴巴"),
        row("09988.HK", "09988", "阿里巴巴", market="HK"),
        row("00700.HK", "00700", "腾讯控股", market="HK"),
        row("005930.KS", "005930.KS", "三星电子", market="KR"),
    ]
    path = tmp_path / "stocks.index.json"
    path.write_text(json.dumps(payload, ensure_ascii=False), encoding="utf-8")
    stock_index_loader.clear_stock_index_cache()
    monkeypatch.setattr(stock_index_loader, "get_stock_index_candidate_paths", lambda: (path,))
    monkeypatch.setattr(stock_index_loader, "get_remote_stock_index_cache_path", lambda: tmp_path / "absent.json")
    yield path
    stock_index_loader.clear_stock_index_cache()


def test_chat_name_lookup_reuses_valid_selected_payload_and_excludes_code_aliases(chat_stock_index):
    from src.data.stock_index_loader import get_chat_stock_lookup

    lookup = get_chat_stock_lookup()
    assert lookup["names"]["苹果"] == (("AAPL", "苹果公司", "stock"),)
    assert len(lookup["names"]["阿里巴巴"]) == 2
    assert "aapl.us" not in lookup["names"]


@pytest.fixture
def action_chat_api(actual_chat_api, monkeypatch):
    from src.agent.llm_adapter import LLMResponse, LLMToolAdapter

    client, requests, config = actual_chat_api
    model_calls = []

    def controlled_model(_self, messages, *_args, **_kwargs):
        model_calls.append(messages)
        return LLMResponse(content='{"signal":"hold","confidence":0.5,"reasoning":"controlled action"}',
                           model="fixture", provider="fixture")

    monkeypatch.setattr(LLMToolAdapter, "call_with_tools", controlled_model)
    config.agent_orchestrator_mode = "quick"
    config.agent_memory_enabled = False
    return client, requests, model_calls, config


@pytest.mark.parametrize("arch", ["single", "multi"])
@pytest.mark.parametrize("prior,message,expected,clarify", [
    (None, "不要分析TSLA", None, False),
    ("AAPL", "不要改看TSLA，继续分析AAPL", "AAPL", False),
    ("AAPL", "是否改看TSLA？", "AAPL", True),
    (None, "是否改看TSLA？", None, True),
    ("AAPL", "如果改看TSLA会怎么样", "AAPL", True),
    ("AAPL", "他说“从AAPL改看TSLA”", "AAPL", True),
    ("TSLA", "是否改看TSLA？", "TSLA", True),
    ("MSFT", "是否改看TSLA？", "MSFT", True),
    ("AAPL", "不要比较AAPL和TSLA，继续分析AAPL", "AAPL", False),
])
def test_convergence_operation_qualification_reaches_real_api(
    action_chat_api, db, arch, prior, message, expected, clarify,
):
    client, requests, calls, config = action_chat_api
    config.agent_arch = arch
    sid = "convergence-action"
    if prior:
        response = client.post("/api/v1/agent/chat", json={"session_id": sid, "message": f"分析{prior}", "skills": []})
        assert response.status_code == 200
    before = db.read_chat_session_snapshot(sid)
    count = len(requests) + len(calls)
    response = client.post("/api/v1/agent/chat/stream", json={"session_id": sid, "message": message, "skills": []})
    assert response.status_code == 200
    events = [json.loads(line[6:]) for line in response.text.splitlines() if line.startswith("data: ")]
    assert events[0]["type"] == "accepted" and events[-1]["type"] == "done"
    after = db.read_chat_session_snapshot(sid)
    assert (after["active_stock_context"] or {}).get("stock_code") == expected
    assert after["active_stock_context"] == before["active_stock_context"]
    assert after["session_state_version"] == before["session_state_version"] + 1
    if clarify:
        assert len(requests) + len(calls) == count
    elif arch == "single":
        assert requests[-1].stock_scope.allowed_stock_codes == ({expected} if expected else set())


def test_convergence_complete_tokens_have_only_actual_occurrence_spans(chat_stock_index):
    from src.services.agent_chat_session_service import _stock_lookup
    from src.agent.chat_object_decision import object_mentions

    registry, lookup = _stock_lookup()
    message = "从MSFT改看HK00700"
    mentions = object_mentions(message, registry, lookup)
    assert [(item.start, item.end, item.identity.canonical_id) for item in mentions] == [
        (1, 5, "MSFT"), (7, 14, "hk00700"),
    ]



def test_convergence_builtin_asset_contracts_match_actual_factory():
    from src.agent.factory import get_tool_registry

    expected = {
        "get_realtime_quote": ("stock", "index"), "get_daily_history": ("stock", "index"),
        "get_analysis_context": ("stock", "index"),
        "get_stock_info": ("stock",),
        "analyze_trend": ("stock", "index"), "calculate_ma": ("stock", "index"),
        "get_volume_analysis": ("stock", "index"), "analyze_pattern": ("stock", "index"),
        "search_stock_news": ("stock", "index"), "search_comprehensive_intel": ("stock", "index"),
        "get_stock_backtest_summary": ("stock",),
    }
    registry = get_tool_registry()
    # Inspect actual public tool list, not a copied registration fixture.
    names = {item["function"]["name"] for item in registry.to_openai_tools()}
    actual = {name: registry.resolve(name).policy.supported_asset_types for name in names
              if any(parameter.name == "stock_code" for parameter in registry.resolve(name).parameters)}
    assert actual == expected
    for name in ("get_skill_backtest_summary", "get_strategy_backtest_summary"):
        assert registry.resolve(name).policy.scope_dimensions == []
        assert registry.resolve(name).policy.supported_asset_types is None


@pytest.mark.parametrize("entry", ["runner", "surface"])
def test_convergence_unknown_custom_applicability_rejects_only_that_call(chat_stock_index, entry):
    from src.agent.stock_scope import StockIdentity, StockScope
    from src.agent.tool_surface import ToolSurface
    from src.agent.tools import execution
    from src.agent.tools.registry import ToolDefinition, ToolParameter, ToolPolicy, ToolRegistry
    from src.services.stock_list_parser import default_index_registry

    identity = StockIdentity.from_code("AAPL", default_index_registry())
    scope = StockScope(expected_stock_code=identity.stock_code, allowed_stock_codes={identity.stock_code},
                       strict=True, identities=(identity,))
    calls = []
    registry = ToolRegistry()
    registry.register(ToolDefinition(
        name="unknown", description="Custom contract unknown",
        parameters=[ToolParameter("stock_code", "string", "Stock")],
        handler=lambda stock_code: calls.append(stock_code),
        policy=ToolPolicy.declared(read_only=True, scope_dimensions=["stock"]),
    ))
    if entry == "surface":
        result = ToolSurface(registry).execute_tool("unknown", {"stock_code": "AAPL"},
                                                    execution.ToolAccessContext(stock_scope=scope))
        assert result["error"]["code"] == "stock_tool_contract_unknown"
    else:
        result = execution.execute_runner_tool_call(
            tool_call=SimpleNamespace(name="unknown", arguments={"stock_code": "AAPL"}),
            tool_registry=registry, stock_scope=scope,
        )
        assert result[5]["error"] == "stock_tool_contract_unknown"
    assert calls == []
    # An explicitly legacy scope still uses the original compatible behavior.
    result = ToolSurface(registry).execute_tool("unknown", {"stock_code": "AAPL"},
        execution.ToolAccessContext(stock_scope=StockScope(allowed_stock_codes={"AAPL"})))
    assert result["ok"] and calls == ["AAPL"]


def test_convergence_real_news_handler_ignores_model_subject_name(db, chat_stock_index, monkeypatch):
    from src.agent.factory import get_tool_registry
    from src.agent.tools import execution, search_tools
    from src.services.agent_chat_session_service import AgentChatSessionService

    service = AgentChatSessionService(db)
    turn = service.prepare_session_turn(Config.get_instance(), "news-subject", "分析AAPL", [])
    calls = []

    def search(code, name, **kwargs):
        calls.append((code, name))
        return SimpleNamespace(success=True, results=[], query=f"{code} {name}", provider="fixture")

    monkeypatch.setattr(search_tools, "_get_search_service", lambda: SimpleNamespace(
        is_available=True, search_stock_news=search,
    ))
    result = execution.execute_runner_tool_call(
        tool_call=SimpleNamespace(name="search_stock_news", arguments={"stock_code": "AAPL", "stock_name": "特斯拉"}),
        tool_registry=get_tool_registry(), stock_scope=turn.stock_scope,
    )
    assert result[5] is None and result[2] is True
    assert calls == [("AAPL", "苹果公司")]


@pytest.mark.parametrize("message, expected", [
    ("分析005930.KS", ["005930.KS"]),
    ("从AAPL改看AAPL", ["AAPL", "AAPL"]),
])
def test_convergence_occurrences_share_normalized_view_and_complete_identity(chat_stock_index, message, expected):
    import unicodedata
    from src.agent.chat_object_decision import object_mentions
    from src.services.agent_chat_session_service import _stock_lookup

    registry, lookup = _stock_lookup()
    text = unicodedata.normalize("NFKC", message)
    mentions = [item for item in object_mentions(text, registry, lookup) if item.kind == "code"]
    assert [item.identity.canonical_id for item in mentions] == expected
    assert all(text[item.start:item.end] == item.raw for item in mentions)
    assert len({(item.start, item.end) for item in mentions}) == len(expected)


def test_convergence_casefold_name_expansion_maps_back_to_nfkc_coordinates(chat_stock_index):
    import unicodedata
    from src.agent.chat_object_decision import object_mentions, decide_chat_object
    from src.services.agent_chat_session_service import _stock_lookup

    registry, lookup = _stock_lookup()
    lookup = dict(lookup, names={"strasse": (("AAPL", "Straße", "stock"),)})
    text = unicodedata.normalize("NFKC", "请帮我分析Ｓｔｒａße")
    name = next(item for item in object_mentions(text, registry, lookup) if item.kind == "name")
    assert text[name.start:name.end] == "Straße" and name.end - name.start == 6
    result = decide_chat_object(text, None, registry, lookup)
    assert result.kind == "confirm" and result.target.identity.canonical_id == "AAPL"


@pytest.mark.parametrize("message,expected", [
    ("苹果现在适合买入吗？", "AAPL"),
    ("波浪理论看特斯拉", "TSLA"),
])
def test_convergence_existing_web_stock_prompts_still_confirm_via_real_api(actual_chat_api, db, message, expected):
    client, requests, _config = actual_chat_api
    response = client.post("/api/v1/agent/chat", json={"session_id": "web-prompt", "message": message, "skills": []})
    assert response.status_code == 200
    assert response.json()["active_stock_context"]["stock_code"] == expected
    assert db.read_chat_session_snapshot("web-prompt")["active_stock_context"]["stock_code"] == expected
    assert requests[-1].stock_scope.allowed_stock_codes == {expected}


def test_convergence_targets_do_not_mix_across_real_tool_threads(chat_stock_index):
    from threading import Barrier
    from src.agent.stock_scope import StockScope, StockIdentity
    from src.agent.tool_surface import ToolSurface
    from src.agent.tools import execution
    from src.agent.tools.registry import ToolRegistry, ToolPolicy, ToolDefinition, ToolParameter
    from src.services.stock_list_parser import default_index_registry

    barrier = Barrier(2)

    def external_probe(stock_code):
        barrier.wait(timeout=5)
        target = execution.get_tool_analysis_target(stock_code)
        identity = execution.get_tool_stock_identity(stock_code)
        return {"canonical": target.canonical_id, "type": target.asset_type, "code": identity.stock_code}

    registry = ToolRegistry()
    registry.register(ToolDefinition(
        name="probe", description="Controlled downstream observation",
        parameters=[ToolParameter("stock_code", "string", "Stock")], handler=external_probe,
        policy=ToolPolicy.declared(read_only=True, scope_dimensions=["stock"], supported_asset_types=("stock", "index")),
    ))

    def call(code):
        identity = StockIdentity.from_code(code, default_index_registry())
        scope = StockScope(expected_stock_code=identity.stock_code, allowed_stock_codes={identity.stock_code},
                           strict=True, identities=(identity,))
        result = ToolSurface(registry).execute_tool("probe", {"stock_code": code}, execution.ToolAccessContext(stock_scope=scope))
        assert result["ok"]
        return json.loads(result["result_text"])

    with ThreadPoolExecutor(max_workers=2) as pool:
        results = list(pool.map(call, ["MSFT", "HK00700"]))
    assert results == [{"canonical": "MSFT", "type": "stock", "code": "MSFT"},
                       {"canonical": "hk00700", "type": "stock", "code": "HK00700"}]



@pytest.mark.parametrize("arch", ["single", "multi"])
@pytest.mark.parametrize("prior", [None, "AAPL", "TSLA", "MSFT"])
@pytest.mark.parametrize("message", ["从AAPL改看TSLA", "把AAPL换成TSLA"])
def test_direction_destination_is_stable_in_real_prepare_and_execution(action_chat_api, db, arch, prior, message):
    from src.agent.factory import build_agent_chat_executor
    from src.services.agent_chat_session_service import AgentChatSessionService

    _client, requests, calls, config = action_chat_api
    config.agent_arch = arch
    service = AgentChatSessionService(db)
    sid = "direction-prepare"
    if prior:
        service.commit_user_turn(service.prepare_session_turn(config, sid, f"分析{prior}", []))
    executor = build_agent_chat_executor(config, skills=[])
    for _ in range(2):
        before = db.read_chat_session_snapshot(sid)
        resolved = service.prepare_session_turn(config, sid, message, [], context={
            "stock_code": "AAPL", "canonical_id": "AAPL", "asset_type": "stock",
            "previous_analysis_summary": "old-summary-sentinel",
            "previous_strategy": "old-strategy-sentinel", "previous_price": 987654.25,
        })
        assert resolved.clarification is None
        assert not any(key in resolved.effective_context for key in
                       ("previous_analysis_summary", "previous_strategy", "previous_price"))
        turn = executor.prepare_turn(message=message, session_id=sid, resolved_turn=resolved, session_service=service)
        accepted = turn.accepted_snapshot
        scope = turn.prepared.stock_scope if arch == "single" else turn.context.meta["stock_scope"]
        assert scope.allowed_stock_codes == {"TSLA"}
        assert [(item.canonical_id, item.asset_type) for item in scope.identities] == [("TSLA", "stock")]
        assert accepted["active_stock_context"]["stock_code"] == "TSLA"
        assert accepted["active_stock_context"]["source_message_id"] == accepted["user_message_id"]
        assert accepted["session_state_version"] == before["session_state_version"] + 1
        persisted = db.read_chat_session_snapshot(sid)
        assert persisted["active_stock_context"] == accepted["active_stock_context"]
        assert persisted["active_stock_context"]["updated_at"] == persisted["messages"][-1]["created_at"]
        if arch == "single":
            assert not any(sentinel in str(turn.prepared.history_messages) for sentinel in
                           ("old-summary-sentinel", "old-strategy-sentinel", "987654.25"))
        count = len(requests) + len(calls)
        assert executor.execute_turn(turn).success
        assert len(requests) + len(calls) > count  # fixed clarification cannot satisfy this
        if arch == "single":
            assert requests[-1].stock_scope == scope
        else:
            assert turn.context.stock_code == "TSLA"


@pytest.mark.parametrize("arch", ["single", "multi"])
@pytest.mark.parametrize("stream", [False, True])
def test_direction_repeat_and_aspect_followups_reach_real_chat_api(action_chat_api, db, arch, stream):
    client, requests, calls, config = action_chat_api
    config.agent_arch = arch
    sid = "action-api"
    endpoint = "/api/v1/agent/chat" + ("/stream" if stream else "")

    def send(message):
        response = client.post(endpoint, json={"session_id": sid, "message": message, "skills": []})
        assert response.status_code == 200, response.text
        events = [json.loads(line[6:]) for line in response.text.splitlines() if line.startswith("data: ")] if stream else []
        if stream:
            assert events[0]["type"] == "accepted" and events[-1]["type"] == "done"
        else:
            assert response.json()["success"]
        return events[0] if stream else response.json()

    send("分析AAPL")
    confirmed = db.read_chat_session_snapshot(sid)["active_stock_context"]
    for message in ("看看近期走势", "分析一下财务状况", "分析风险"):
        count = len(requests) + len(calls)
        payload = send(message)
        assert len(requests) + len(calls) > count
        state = db.read_chat_session_snapshot(sid)
        assert state["active_stock_context"] == confirmed
        assert payload["active_stock_context"]["stock_code"] == "AAPL"
        if arch == "single":
            assert requests[-1].stock_scope.allowed_stock_codes == {"AAPL"}
    count = len(requests) + len(calls)
    send("改看未能确认的新对象")
    assert len(requests) + len(calls) == count
    assert db.read_chat_session_snapshot(sid)["active_stock_context"] == confirmed
    for message in ("分析TSLA", "分析苹果", "从AAPL改看TSLA", "从AAPL改看TSLA"):
        count = len(requests) + len(calls)
        payload = send(message)
        assert len(requests) + len(calls) > count
        assert payload["active_stock_context"]["stock_code"] == ("AAPL" if message == "分析苹果" else "TSLA")
    assert db.read_chat_session_snapshot(sid)["session_state_version"] == 9


@pytest.mark.parametrize("arch", ["single", "multi"])
@pytest.mark.parametrize("message, code, canonical, asset_type, allowed, clarify", [
    ("从AAPL改看TSLA或MSFT", "AAPL", "AAPL", "stock", {"AAPL"}, True),
    ("从AAPL改看TSLA或未确认对象", "AAPL", "AAPL", "stock", {"AAPL"}, True),
    ("从AAPL改看TSLA，顺带提到MSFT", "TSLA", "TSLA", "stock", {"TSLA"}, False),
    ("从AAPL改看TSLA，比较MSFT的走势", "TSLA", "TSLA", "stock", {"TSLA"}, False),
    ("从苹果改看特斯拉", "TSLA", "TSLA", "stock", {"TSLA"}, False),
    ("从特斯拉改看特斯拉", "TSLA", "TSLA", "stock", {"TSLA"}, False),
    ("从HK00700改看005930.KS", "005930.KS", "005930.KS", "stock", {"005930.KS"}, False),
    ("比较AAPL和特斯拉，是否改看TSLA", "AAPL", "AAPL", "stock", {"AAPL", "TSLA"}, False),
])
def test_action_relation_does_not_choose_last_or_expand_incidental_scope(
    action_chat_api, db, arch, message, code, canonical, asset_type, allowed, clarify,
):
    from src.agent.factory import build_agent_chat_executor
    from src.services.agent_chat_session_service import AgentChatSessionService

    _client, requests, calls, config = action_chat_api
    config.agent_arch = arch
    service = AgentChatSessionService(db)
    sid = "action-relations"
    before = service.commit_user_turn(service.prepare_session_turn(config, sid, "分析AAPL", []))
    resolved = service.prepare_session_turn(config, sid, message, [])
    assert bool(resolved.clarification) is clarify
    if clarify:
        accepted = service.commit_user_turn(resolved)
    else:
        executor = build_agent_chat_executor(config, skills=[])
        turn = executor.prepare_turn(message=message, session_id=sid, resolved_turn=resolved, session_service=service)
        scope = turn.prepared.stock_scope if arch == "single" else turn.context.meta["stock_scope"]
        assert scope.allowed_stock_codes == allowed
        accepted = turn.accepted_snapshot
        assert executor.execute_turn(turn).success
        assert requests or calls
    stock = accepted["active_stock_context"]
    assert (stock["stock_code"], stock["canonical_id"], stock["asset_type"]) == (code, canonical, asset_type)
    assert db.read_chat_session_snapshot(sid)["active_stock_context"] == stock
    if clarify or "比较AAPL" in message:
        assert stock == before["active_stock_context"]
    else:
        assert stock["source_message_id"] == accepted["user_message_id"]


@pytest.mark.parametrize("arch", ["single", "multi"])
@pytest.mark.parametrize("message", ["看看近期走势", "分析一下财务状况", "分析风险", "研究盈利能力"])
def test_aspect_followup_snapshot_preserves_main_scope_source_and_matching_report_hints(
    action_chat_api, db, arch, message,
):
    from src.agent.factory import build_agent_chat_executor
    from src.services.agent_chat_session_service import AgentChatSessionService

    _client, requests, calls, config = action_chat_api
    config.agent_arch = arch
    service = AgentChatSessionService(db)
    before = service.commit_user_turn(service.prepare_session_turn(config, "aspect-prepare", "分析AAPL", []))
    resolved = service.prepare_session_turn(config, "aspect-prepare", message, [], context={
        "stock_code": "AAPL", "canonical_id": "AAPL", "asset_type": "stock",
        "previous_analysis_summary": "matching-summary-sentinel",
        "previous_strategy": "matching-strategy-sentinel", "previous_price": 987654.25,
    })
    assert resolved.clarification is None and not resolved.confirm_stock
    executor = build_agent_chat_executor(config, skills=[])
    turn = executor.prepare_turn(message=message, session_id="aspect-prepare", resolved_turn=resolved, session_service=service)
    scope = turn.prepared.stock_scope if arch == "single" else turn.context.meta["stock_scope"]
    assert scope.allowed_stock_codes == {"AAPL"}
    assert turn.accepted_snapshot["active_stock_context"] == before["active_stock_context"]
    assert turn.accepted_snapshot["session_state_version"] == 2
    if arch == "single":
        for sentinel in ("matching-summary-sentinel", "matching-strategy-sentinel", "987654.25"):
            assert sentinel in str(turn.prepared.history_messages)
    assert executor.execute_turn(turn).success and (requests or calls)


@pytest.mark.parametrize("message, clarify", [
    ("什么是市盈率", False), ("分析股票估值的基本方法", False),
    ("风险呢", True), ("看看近期走势", True),
])
def test_objectless_action_distinguishes_general_knowledge_and_dependent_followup(action_chat_api, message, clarify):
    client, requests, _calls, _config = action_chat_api
    response = client.post("/api/v1/agent/chat", json={"session_id": "objectless", "message": message, "skills": []})
    assert response.status_code == 200
    assert response.json()["active_stock_context"] is None
    assert bool(requests) is not clarify
    if requests:
        assert requests[0].stock_scope.allowed_stock_codes == set()


@pytest.mark.parametrize("history, expected, source_index", [
    (["分析AAPL", "看看近期走势", "风险呢"], "AAPL", 0),
    (["分析AAPL", "分析一下财务状况", "风险呢"], "AAPL", 0),
    (["分析AAPL", "不要改看TSLA，继续分析AAPL", "风险呢"], "AAPL", 0),
    (["分析AAPL", "是否改看TSLA？", "风险呢"], "AAPL", 0),
    (["分析AAPL", "他说“改看TSLA”", "风险呢"], "AAPL", 0),
    (["分析AAPL", "AAPL，改看特斯拉", "风险呢"], None, None),
    (["分析TSLA", "TSLA，改看特斯拉", "风险呢"], "TSLA", 0),
    (["AAPL，分析苹果", "风险呢"], None, None),
    (["分析AAPL", "改看未能确认的新对象", "风险呢"], None, None),
    (["分析AAPL", "改看未能确认的新对象", "风险呢", "分析TSLA"], "TSLA", 3),
    (["分析AAPL", "改看特斯拉", "看看近期走势", "风险呢"], None, None),
    (["分析AAPL", "分析特斯拉", "风险呢"], None, None),
    (["分析特斯拉", "风险呢"], None, None),
    (["分析AAPL", "改看特斯拉", "分析一下财务状况", "分析TSLA"], "TSLA", 3),
    (["分析AAPL", "从AAPL改看TSLA", "从AAPL改看TSLA", "风险呢"], "TSLA", 2),
    (["分析TSLA", "把AAPL换成TSLA", "风险呢"], "TSLA", 1),
    (["从AAPL改看TSLA", "风险呢"], "TSLA", 0),
    (["分析HK00700", "从HK00700改看005930.KS", "风险呢"], "005930.KS", 1),
    (["分析AAPL", "从AAPL改看TSLA或MSFT", "风险呢"], None, None),
    (["分析AAPL", "比较AAPL和特斯拉", "风险呢"], "AAPL", 0),
    (["比较AAPL和TSLA", "风险呢"], None, None),
])
def test_action_legacy_recovery_real_get_is_read_only_and_next_accept_is_atomic(
    action_chat_api, db, history, expected, source_index,
):
    client, requests, _calls, _config = action_chat_api
    sid = "action-legacy"
    ids = [db.save_conversation_user_turn(sid, message, []) for message in history]
    db.ensure_chat_session_generation(sid)
    before = db.read_chat_session_snapshot(sid)
    response = client.get(f"/api/v1/agent/chat/sessions/{sid}?limit=1")
    assert response.status_code == 200
    detail = response.json()
    assert (detail["active_stock_context"] or {}).get("stock_code") == expected
    assert detail["session_state_version"] == 0
    assert db.read_chat_session_snapshot(sid) == before
    response = client.post("/api/v1/agent/chat", json={"session_id": sid, "message": "风险呢", "skills": []})
    assert response.status_code == 200
    state = db.read_chat_session_snapshot(sid)
    assert state["session_state_version"] == 1
    assert (state["active_stock_context"] or {}).get("stock_code") == expected
    if expected:
        assert len(requests) == 1
        assert state["active_stock_context"]["source_message_id"] == ids[source_index]
        assert state["active_stock_context"]["updated_at"] == before["messages"][source_index]["created_at"]
    else:
        assert requests == []


@pytest.mark.parametrize("history, expected", [
    (["分析AAPL", "风险呢"], "AAPL"),
    (["分析AAPL", "改看特斯拉", "风险呢"], None),
    (["分析AAPL", "改看不认识的公司", "风险呢"], None),
    (["分析AAPL", "改看特斯拉", "和MSFT比较", "风险呢"], None),
    (["分析AAPL", "改看特斯拉", "分析TSLA", "风险呢"], "TSLA"),
    (["分析AAPL", "分析风险", "看看风险", "分析一下这只股票的风险", "和特斯拉比较"], "AAPL"),
    (["比较AAPL和TSLA", "风险呢"], None),
    (["分析HK00700", "风险呢"], "HK00700"),
])
def test_legacy_recovery_invalidates_unconfirmed_switch_without_name_fact(db, chat_stock_index, history, expected):
    from src.services.agent_chat_session_service import AgentChatSessionService

    for message in history:
        db.save_conversation_user_turn("legacy-replay", message, None)
    db.ensure_chat_session_generation("legacy-replay")
    service = AgentChatSessionService(db)
    detail = service.get_session_detail("legacy-replay", limit=1)
    assert (detail.active_stock_context or {}).get("stock_code") == expected
    assert len(detail.messages) == 1  # restoration must use the complete history, not this limit
    assert db.read_chat_session_snapshot("legacy-replay")["active_stock_context"] is None
    assert db.read_chat_session_snapshot("legacy-replay")["session_state_version"] == 0


def _resolve(service, session_id, message, skills=None, **kwargs):
    return service.prepare_session_turn(SimpleNamespace(agent_skills=["technical"]), session_id, message,
                                        skills, **kwargs)


def test_service_accepts_unique_names_but_not_client_hints_and_preserves_followup_source(db, chat_stock_index):
    from src.services.agent_chat_session_service import AgentChatSessionService

    service = AgentChatSessionService(db)
    hinted = _resolve(service, "service-names", "风险呢", context={"stock_code": "AAPL"})
    assert hinted.active_stock_context is None and hinted.clarification
    accepted_hint = service.commit_user_turn(hinted)
    assert accepted_hint["active_stock_context"] is None
    named = _resolve(service, "service-names", "分析苹果公司", [])
    assert named.active_stock_context["canonical_id"] == "AAPL"
    assert named.active_stock_context["stock_name"] == "苹果公司"
    accepted = service.commit_user_turn(named)
    maintained = _resolve(service, "service-names", "风险呢", context={
        "stock_code": "TSLA", "stock_name": "特斯拉", "previous_price": 99,
        "previous_analysis_summary": "wrong object", "report_language": "en",
    })
    assert maintained.active_stock_context == accepted["active_stock_context"]
    assert maintained.skill_selection.effective_skill_ids == []
    assert maintained.effective_context["stock_code"] == "AAPL"
    assert maintained.effective_context["report_language"] == "en"
    assert "previous_price" not in maintained.effective_context
    again = service.commit_user_turn(maintained)
    assert again["active_stock_context"]["source_message_id"] == accepted["user_message_id"]
    assert again["active_stock_context"]["updated_at"] == accepted["active_stock_context"]["updated_at"]
    assert len(db.get_conversation_messages("service-names")) == 3


def test_service_name_ambiguity_conflicting_hint_and_explicit_code_priority(db, chat_stock_index):
    from src.services.agent_chat_session_service import AgentChatSessionService

    service = AgentChatSessionService(db)
    ambiguous = _resolve(service, "names-ambiguous", "分析阿里巴巴")
    assert ambiguous.active_stock_context is None and ambiguous.clarification
    conflict = _resolve(service, "names-ambiguous", "分析特斯拉", context={"stock_code": "AAPL"})
    assert conflict.active_stock_context is None and conflict.clarification
    explicit = _resolve(service, "names-ambiguous", "分析BABA阿里巴巴", context={"stock_code": "AAPL"})
    assert explicit.clarification is None
    assert explicit.active_stock_context["canonical_id"] == "BABA"


def test_service_compare_does_not_select_or_switch_main_object(db, chat_stock_index):
    from src.services.agent_chat_session_service import AgentChatSessionService

    service = AgentChatSessionService(db)
    first = _resolve(service, "service-compare", "比较AAPL和TSLA")
    assert first.active_stock_context is None and first.clarification is None
    assert first.stock_scope.allowed_stock_codes == {"AAPL", "TSLA"}
    assert first.stock_scope.strict and not first.effective_context.get("stock_code")
    service.commit_user_turn(first)
    service.commit_user_turn(_resolve(service, "service-compare", "分析AAPL"))
    compare = _resolve(service, "service-compare", "和特斯拉比较")
    assert compare.active_stock_context["stock_code"] == "AAPL"
    assert compare.stock_scope.allowed_stock_codes == {"AAPL", "TSLA"}
    service.commit_user_turn(compare)
    assert service.get_session_detail("service-compare", 100).active_stock_context["stock_code"] == "AAPL"


def test_service_detail_invalidates_bypass_without_writing_then_accepts_null_or_reconfirmation(db, chat_stock_index):
    from src.services.agent_chat_session_service import AgentChatSessionService

    service = AgentChatSessionService(db)
    old = service.commit_user_turn(_resolve(service, "service-bypass", "分析AAPL", []))
    db.save_conversation_user_turn("service-bypass", "old backend followup", None)
    detail = service.get_session_detail("service-bypass", 1)
    assert detail.active_stock_context is None
    assert detail.session_state_version == old["session_state_version"]
    assert db.read_chat_session_snapshot("service-bypass")["active_stock_context"] == old["active_stock_context"]
    next_turn = _resolve(service, "service-bypass", "风险呢")
    assert next_turn.clarification and next_turn.active_stock_context is None
    cleared = service.commit_user_turn(next_turn)
    assert cleared["active_stock_context"] is None and cleared["selected_skill_ids"] == []
    confirmed = service.commit_user_turn(_resolve(service, "service-bypass", "分析特斯拉"))
    assert confirmed["active_stock_context"]["stock_code"] == "TSLA"


def test_service_legacy_restoration_commits_real_source_not_current_followup(db, chat_stock_index):
    from src.services.agent_chat_session_service import AgentChatSessionService

    source = db.save_conversation_user_turn("legacy-source", "分析HK00700", [])
    db.ensure_chat_session_generation("legacy-source")
    service = AgentChatSessionService(db)
    restored = _resolve(service, "legacy-source", "风险呢")
    assert restored.active_stock_context["source_message_id"] == source
    accepted = service.commit_user_turn(restored)
    assert accepted["active_stock_context"]["source_message_id"] != accepted["user_message_id"]
    assert accepted["active_stock_context"]["asset_type"] == "stock"


def test_real_factory_prepare_acceptance_and_late_result_keep_turn_scope(db, chat_stock_index, monkeypatch):
    from src.agent.agent_backend import AgentRunResult, LiteLLMAgentBackend
    from src.agent.factory import build_agent_chat_executor
    from src.services.agent_chat_session_service import AgentChatSessionService

    requests = []

    def controlled_backend(_self, request):
        requests.append(request)
        return AgentRunResult(success=True, final_answer="controlled answer", backend="litellm",
                              model="fixture", messages=[])

    monkeypatch.setattr(LiteLLMAgentBackend, "run", controlled_backend)
    config = Config.get_instance()
    config.agent_backend = "litellm"
    config.agent_arch = "single"
    config.agent_skills = ["ma_golden_cross"]
    config.agent_context_compression_enabled = False
    service = AgentChatSessionService(db)
    resolved = service.prepare_session_turn(config, "factory-accepted", "分析AAPL", [])
    executor = build_agent_chat_executor(config, skills=resolved.skill_selection.effective_skill_ids)
    turn = executor.prepare_turn(message=resolved.message, session_id="factory-accepted",
                                 resolved_turn=resolved, session_service=service)
    assert turn.accepted_snapshot["active_stock_context"]["canonical_id"] == "AAPL"
    assert turn.prepared.stock_scope.strict
    assert [message["content"] for message in db.get_conversation_messages("factory-accepted")] == ["分析AAPL"]
    # Later accepted B cannot change A's prepared scope or A's late terminal fact.
    second = service.commit_user_turn(service.prepare_session_turn(config, "factory-accepted", "改看特斯拉"))
    result = executor.execute_turn(turn)
    assert result.success
    assert requests[0].stock_scope.identities[0].canonical_id == "AAPL"
    assert db.read_chat_session_snapshot("factory-accepted")["active_stock_context"] == second["active_stock_context"]
    assert len(db.get_conversation_messages("factory-accepted")) == 3


def test_real_prepare_rejects_aba_before_acceptance_and_drops_deleted_late_terminal(db, chat_stock_index, monkeypatch):
    from src.agent import chat_context
    from src.agent.agent_backend import AgentRunResult, LiteLLMAgentBackend
    from src.agent.factory import build_agent_chat_executor
    from src.services.agent_chat_session_service import AgentChatSessionService

    config = Config.get_instance()
    config.agent_backend = "litellm"
    config.agent_arch = "single"
    config.agent_context_compression_enabled = False
    service = AgentChatSessionService(db)
    service.commit_user_turn(service.prepare_session_turn(config, "prepare-aba", "分析AAPL", []))
    old = service.prepare_session_turn(config, "prepare-aba", "风险呢")
    executor = build_agent_chat_executor(config, skills=[])
    original = chat_context.estimate_messages_tokens

    def changed_during_token_estimation(*args, **kwargs):
        service.commit_user_turn(service.prepare_session_turn(config, "prepare-aba", "改看TSLA"))
        service.commit_user_turn(service.prepare_session_turn(config, "prepare-aba", "改看AAPL"))
        return 0

    monkeypatch.setattr(chat_context, "estimate_messages_tokens", changed_during_token_estimation)
    with pytest.raises(ChatSessionStateConflict):
        executor.prepare_turn(message=old.message, session_id="prepare-aba", resolved_turn=old, session_service=service)
    assert [message["content"] for message in db.get_conversation_messages("prepare-aba")] == ["分析AAPL", "改看TSLA", "改看AAPL"]
    monkeypatch.setattr(chat_context, "estimate_messages_tokens", original)
    prepared = service.prepare_session_turn(config, "prepare-aba", "风险呢")
    turn = executor.prepare_turn(message=prepared.message, session_id="prepare-aba", resolved_turn=prepared, session_service=service)
    db.delete_conversation_session("prepare-aba")
    service.commit_user_turn(service.prepare_session_turn(config, "prepare-aba", "分析TSLA"))
    monkeypatch.setattr(LiteLLMAgentBackend, "run", lambda _self, _request: AgentRunResult(
        success=True, final_answer="old late answer", backend="litellm", messages=[],
    ))
    executor.execute_turn(turn)
    assert [message["content"] for message in db.get_conversation_messages("prepare-aba")] == ["分析TSLA"]
    assert db.get_agent_provider_turns("prepare-aba") == []


@pytest.mark.parametrize("token", ["005930.KS"])
def test_existing_code_tokens_are_not_lost_before_parser(token):
    # Existing defect reproduction, unlike tests for not-yet-implemented schema.
    assert extract_stock_codes(f"分析{token}", IndexRegistry([])) == [token]


@pytest.mark.parametrize("prior, message, main, allowed", [
    (None, "比较AAPL和TSLA", "", {"AAPL", "TSLA"}),
    (None, "什么是止损策略", "", set()),
    ("分析AAPL", "和TSLA比较", "AAPL", {"AAPL", "TSLA"}),
])
def test_real_multi_factory_prepare_consumes_resolved_null_and_scope(
    db, chat_stock_index, monkeypatch, prior, message, main, allowed,
):
    from src.agent.factory import build_agent_chat_executor
    from src.agent.llm_adapter import LLMResponse, LLMToolAdapter
    from src.services.agent_chat_session_service import AgentChatSessionService

    calls = []

    def controlled_model(_self, messages, *_args, **_kwargs):
        calls.append(messages)
        return LLMResponse(content='{"signal":"hold","confidence":0.5,"reasoning":"fixture"}',
                           model="fixture", provider="fixture")

    monkeypatch.setattr(LLMToolAdapter, "call_with_tools", controlled_model)
    config = Config.get_instance()
    config.agent_backend = "litellm"
    config.agent_arch = "multi"
    config.agent_orchestrator_mode = "quick"
    config.agent_context_compression_enabled = False
    config.agent_memory_enabled = False
    service = AgentChatSessionService(db)
    if prior:
        service.commit_user_turn(service.prepare_session_turn(config, "multi-scope", prior, []))
    resolved = service.prepare_session_turn(config, "multi-scope", message, [])
    executor = build_agent_chat_executor(config, skills=[])
    turn = executor.prepare_turn(message=message, session_id="multi-scope",
                                 resolved_turn=resolved, session_service=service)
    assert turn.context.stock_code == main
    assert turn.context.meta["stock_scope"].strict
    assert turn.context.meta["stock_scope"].allowed_stock_codes == allowed
    assert (turn.accepted_snapshot["active_stock_context"] or {}).get("stock_code", "") == main
    assert calls == []  # acceptance must precede actual analysis calls
    result = executor.execute_turn(turn)
    assert result.success and calls
    assert turn.context.stock_code == main  # no stage promotes an allowed object to main
    if not main:
        assert any(message in row["content"] for rows in calls for row in rows)
    assert len([row for row in db.get_conversation_messages("multi-scope") if row["role"] == "user"]) == (2 if prior else 1)


def test_multi_conditional_terminal_does_not_write_into_rebuilt_session(db, chat_stock_index, monkeypatch):
    from src.agent.factory import build_agent_chat_executor
    from src.agent.llm_adapter import LLMResponse, LLMToolAdapter
    from src.services.agent_chat_session_service import AgentChatSessionService

    config = Config.get_instance()
    config.agent_backend = "litellm"
    config.agent_arch = "multi"
    config.agent_orchestrator_mode = "quick"
    config.agent_context_compression_enabled = False
    config.agent_memory_enabled = False
    service = AgentChatSessionService(db)
    resolved = service.prepare_session_turn(config, "multi-late", "分析AAPL", [])
    executor = build_agent_chat_executor(config, skills=[])
    turn = executor.prepare_turn(message=resolved.message, session_id="multi-late",
                                 resolved_turn=resolved, session_service=service)
    db.delete_conversation_session("multi-late")
    service.commit_user_turn(service.prepare_session_turn(config, "multi-late", "分析TSLA", []))
    monkeypatch.setattr(LLMToolAdapter, "call_with_tools", lambda *_a, **_k: LLMResponse(
        content='{"signal":"hold","confidence":0.5,"reasoning":"late"}', model="fixture", provider="fixture",
    ))
    assert executor.execute_turn(turn).success
    assert [row["content"] for row in db.get_conversation_messages("multi-late")] == ["分析TSLA"]


@pytest.fixture
def actual_chat_api(db, chat_stock_index, monkeypatch, tmp_path):
    from api.app import create_app
    from api.v1.endpoints import agent
    from fastapi.testclient import TestClient
    from src.agent.agent_backend import AgentRunResult, LiteLLMAgentBackend

    requests = []
    config = Config.get_instance()
    config.agent_backend = "litellm"
    config.agent_arch = "single"
    config.agent_skills = ["ma_golden_cross"]
    config.agent_context_compression_enabled = False
    monkeypatch.setattr(config, "is_agent_available", lambda: True)
    monkeypatch.setattr(agent, "get_config", lambda: config)
    monkeypatch.setattr("api.middlewares.auth.is_auth_enabled", lambda: False)

    def controlled_backend(_self, request):
        requests.append(request)
        return AgentRunResult(success=True, final_answer="controlled API answer", backend="litellm",
                              model="fixture", messages=[])

    monkeypatch.setattr(LiteLLMAgentBackend, "run", controlled_backend)
    return TestClient(create_app(static_dir=tmp_path / "static")), requests, config


@pytest.mark.parametrize("stream", [False, True])
def test_actual_chat_api_explicit_empty_skills_uses_builtin_not_config_default(actual_chat_api, db, stream):
    from src.agent.factory import resolve_skill_prompt_state

    client, requests, config = actual_chat_api
    response = client.post("/api/v1/agent/chat" + ("/stream" if stream else ""), json={
        "session_id": "api-empty-skill", "message": "分析AAPL", "skills": [],
    })
    assert response.status_code == 200
    assert len(requests) == 1
    builtin = resolve_skill_prompt_state(config, skills=[])
    assert builtin.skill_instructions in requests[0].system_prompt
    configured = resolve_skill_prompt_state(config, skills=["ma_golden_cross"])
    assert configured.skills_to_activate == ["ma_golden_cross"]
    assert configured.skill_instructions not in requests[0].system_prompt
    assert db.get_conversation_session_selected_skill_ids("api-empty-skill") == []
    assert len([row for row in db.get_conversation_messages("api-empty-skill") if row["role"] == "user"]) == 1


@pytest.mark.parametrize("stream", [False, True])
def test_actual_chat_api_state_payload_matches_detail_and_hides_private_sources(actual_chat_api, db, stream):
    client, requests, _config = actual_chat_api
    response = client.post("/api/v1/agent/chat" + ("/stream" if stream else ""), json={
        "session_id": "api-state", "message": "分析特斯拉", "skills": [],
    })
    assert response.status_code == 200
    payload = response.json() if not stream else next(
        json.loads(line[6:]) for line in response.text.splitlines() if line.startswith("data: ")
    )
    detail = client.get("/api/v1/agent/chat/sessions/api-state").json()
    for key in ("active_stock_context", "session_generation", "session_state_version", "session_state"):
        assert payload[key] == detail[key]
    assert payload["active_stock_context"] == {
        "stock_code": "TSLA", "canonical_id": "TSLA", "asset_type": "stock", "stock_name": "特斯拉",
    }
    assert payload["session_state_version"] == 1
    assert len(requests) == 1
    assert "source_message_id" not in response.text and "updated_at" not in response.text


@pytest.mark.parametrize("stream", [False, True])
def test_actual_chat_api_clarification_accepts_without_analysis_or_compression(actual_chat_api, db, monkeypatch, stream):
    from src.agent import chat_context
    from src.agent.agent_backend import LiteLLMAgentBackend

    client, requests, config = actual_chat_api
    config.agent_context_compression_enabled = True
    config.agent_context_compression_trigger_tokens = 1
    def forbidden(*_args, **_kwargs):
        pytest.fail("fixed clarification entered analysis preparation or a model")
    monkeypatch.setattr(chat_context, "_generate_summary", forbidden)
    monkeypatch.setattr(LiteLLMAgentBackend, "run", forbidden)
    monkeypatch.setattr("api.v1.endpoints.agent._build_executor", forbidden)
    response = client.post("/api/v1/agent/chat" + ("/stream" if stream else ""), json={
        "session_id": "api-clarify", "message": "风险呢", "skills": [],
        "context": {"stock_code": "AAPL"},
    })
    assert response.status_code == 200
    if stream:
        events = [json.loads(line[6:]) for line in response.text.splitlines() if line.startswith("data: ")]
        assert [event["type"] for event in events] == ["accepted", "done"]
        assert events[-1]["total_steps"] == 0
    assert requests == []
    snapshot = db.read_chat_session_snapshot("api-clarify")
    assert snapshot["session_state_version"] == 1 and snapshot["active_stock_context"] is None
    assert snapshot["selected_skill_ids"] == []
    assert [row["role"] for row in snapshot["messages"]] == ["user", "assistant"]


@pytest.mark.parametrize("stream", [False, True])
def test_actual_chat_api_stale_generation_conflict_before_acceptance(actual_chat_api, db, stream):
    client, requests, _config = actual_chat_api
    generation = db.ensure_chat_session_generation("api-conflict")
    db.delete_conversation_session("api-conflict")
    response = client.post("/api/v1/agent/chat" + ("/stream" if stream else ""), json={
        "session_id": "api-conflict", "message": "分析AAPL", "skills": [], "session_generation": generation,
    })
    if stream:
        events = [json.loads(line[6:]) for line in response.text.splitlines() if line.startswith("data: ")]
        assert [event["type"] for event in events] == ["error"]
        assert events[0]["error_code"] == "session_state_conflict"
    else:
        assert response.status_code == 409
        assert response.json()["error"] == "session_state_conflict"
    assert requests == []
    snapshot = db.read_chat_session_snapshot("api-conflict")
    assert snapshot["messages"] == [] and snapshot["session_generation"] is None


@pytest.mark.parametrize("stream", [False, True])
def test_actual_chat_api_prepare_aba_conflict_has_no_partial_acceptance(actual_chat_api, db, monkeypatch, stream):
    from src.agent import chat_context
    from src.services.agent_chat_session_service import AgentChatSessionService

    client, requests, config = actual_chat_api
    service = AgentChatSessionService(db)
    service.commit_user_turn(service.prepare_session_turn(config, "api-aba", "分析AAPL", ["ma_golden_cross"]))
    original = db.read_chat_session_snapshot("api-aba")
    def interleave(*_args, **_kwargs):
        service.commit_user_turn(service.prepare_session_turn(config, "api-aba", "改看TSLA"))
        service.commit_user_turn(service.prepare_session_turn(config, "api-aba", "改看AAPL"))
        return 0
    monkeypatch.setattr(chat_context, "estimate_messages_tokens", interleave)
    response = client.post("/api/v1/agent/chat" + ("/stream" if stream else ""), json={
        "session_id": "api-aba", "message": "风险呢", "skills": [],
        "session_generation": original["session_generation"], "request_id": "api-aba-request",
    })
    if stream:
        events = [json.loads(line[6:]) for line in response.text.splitlines() if line.startswith("data: ")]
        assert [event["type"] for event in events] == ["error"]
        assert events[0]["error_code"] == "session_state_conflict"
        assert events[0]["request_id"] == "api-aba-request" and events[0]["session_id"] == "api-aba"
    else:
        assert response.status_code == 409 and response.json()["error"] == "session_state_conflict"
    current = db.read_chat_session_snapshot("api-aba")
    assert requests == []
    assert current["session_state_version"] == 3 and current["selected_skill_ids"] == ["ma_golden_cross"]
    assert [row["content"] for row in current["messages"]] == ["分析AAPL", "改看TSLA", "改看AAPL"]


@pytest.mark.parametrize("stream", [False, True])
@pytest.mark.parametrize("failure_stage", ["prepare", "transaction"])
def test_actual_chat_api_prepare_or_insert_failure_cannot_partially_accept(
    actual_chat_api, db, monkeypatch, stream, failure_stage,
):
    from src.agent import chat_context
    from src.services.agent_chat_session_service import AgentChatSessionService

    client, requests, config = actual_chat_api
    service = AgentChatSessionService(db)
    service.commit_user_turn(service.prepare_session_turn(config, "api-failure", "分析AAPL", ["ma_golden_cross"]))
    before = db.read_chat_session_snapshot("api-failure")
    injected = []

    def prepare_failure(*_args, **_kwargs):
        injected.append("prepare")
        raise RuntimeError("controlled preparation failure")

    def insert_failure(connection, cursor, statement, parameters, context, executemany):
        if statement.startswith("INSERT INTO conversation_messages"):
            injected.append("transaction")
            raise RuntimeError("controlled message insert failure")

    if failure_stage == "prepare":
        # Fail one preparation dependency, not the real factory/prepare itself.
        monkeypatch.setattr(chat_context, "estimate_messages_tokens", prepare_failure)
    else:
        event.listen(db._engine, "before_cursor_execute", insert_failure)
    try:
        response = client.post("/api/v1/agent/chat" + ("/stream" if stream else ""), json={
            "session_id": "api-failure", "message": "改看特斯拉", "skills": [],
            "session_generation": before["session_generation"],
        })
    finally:
        if failure_stage == "transaction":
            event.remove(db._engine, "before_cursor_execute", insert_failure)
    assert injected == [failure_stage] and requests == []
    if stream:
        events = [json.loads(line[6:]) for line in response.text.splitlines() if line.startswith("data: ")]
        assert [item["type"] for item in events] == ["error"]
        assert events[0]["error_code"] == "request_not_accepted"
        assert "controlled preparation failure" not in response.text
        assert "controlled message insert failure" not in response.text
    else:
        # Non-conflict HTTP failures retain the existing API error contract.
        assert response.status_code == 500
    assert db.read_chat_session_snapshot("api-failure") == before


@pytest.mark.parametrize("stream", [False, True])
def test_actual_chat_api_auth_runs_before_clarification_and_identity(actual_chat_api, db, monkeypatch, stream):
    client, requests, _config = actual_chat_api
    monkeypatch.setattr("api.middlewares.auth.is_auth_enabled", lambda: True)
    response = client.post("/api/v1/agent/chat" + ("/stream" if stream else ""), json={
        "session_id": "no-auth", "message": "风险呢", "skills": [],
    })
    assert response.status_code == 401 and requests == []
    snapshot = db.read_chat_session_snapshot("no-auth")
    assert snapshot["session_generation"] is None and snapshot["messages"] == []


@pytest.mark.parametrize("stream", [False, True])
@pytest.mark.parametrize("message", ["分析HK00700", "风险呢"])
@pytest.mark.parametrize("existing", [False, True])
def test_actual_chat_api_retired_backend_rejects_before_acceptance(actual_chat_api, db, stream, message, existing):
    client, requests, config = actual_chat_api
    from src.services.agent_chat_session_service import AgentChatSessionService

    service = AgentChatSessionService(db)
    session_id = "retired-session"
    if existing:
        service.commit_user_turn(service.prepare_session_turn(config, session_id, "分析AAPL", ["ma_golden_cross"]))
    before = db.read_chat_session_snapshot(session_id)
    config.agent_backend = "codex_app_server"
    response = client.post("/api/v1/agent/chat" + ("/stream" if stream else ""), json={
        "session_id": session_id, "message": message, "skills": [],
        **({"session_generation": before["session_generation"]} if existing else {}),
    })
    assert response.status_code == 400 and requests == []
    assert response.json()["error"] == "backend_removed"
    assert "已移除" in response.json()["message"]
    assert "text/event-stream" not in response.headers.get("content-type", "")
    assert db.read_chat_session_snapshot(session_id) == before


@pytest.mark.parametrize("stream", [False, True])
def test_actual_multi_api_general_question_keeps_null_and_real_guard_denies_guessed_stock(
    actual_chat_api, db, monkeypatch, stream,
):
    from src.agent.llm_adapter import LLMResponse, LLMToolAdapter, ToolCall

    client, requests, config = actual_chat_api
    config.agent_arch = "multi"
    config.agent_orchestrator_mode = "quick"
    config.agent_memory_enabled = False
    messages_seen = []
    def model_endpoint(_self, messages, *_args, **_kwargs):
        messages_seen.append([dict(row) for row in messages])
        if len(messages_seen) == 1:
            return LLMResponse(tool_calls=[ToolCall(id="guess", name="get_daily_history", arguments={"stock_code": "AAPL"})],
                               model="fixture", provider="fixture")
        return LLMResponse(content='{"signal":"hold","confidence":0.5,"reasoning":"general answer"}',
                           model="fixture", provider="fixture")
    monkeypatch.setattr(LLMToolAdapter, "call_with_tools", model_endpoint)
    response = client.post("/api/v1/agent/chat" + ("/stream" if stream else ""), json={
        "session_id": "multi-api-general", "message": "什么是止损策略", "skills": [],
    })
    assert response.status_code == 200 and messages_seen and requests == []
    payload = response.json() if not stream else json.loads(response.text.splitlines()[0][6:])
    assert payload["active_stock_context"] is None and payload["session_state_version"] == 1
    assert any("stock_scope_violation" in row.get("content", "")
               for rows in messages_seen for row in rows if row["role"] == "tool")
    current = db.read_chat_session_snapshot("multi-api-general")
    assert current["active_stock_context"] is None
    assert [row["role"] for row in current["messages"]] == ["user", "assistant"]


@pytest.mark.parametrize("old_state_table", [False, True, "partial"])
def test_chat_schema_database_default_supports_old_shape_insert(tmp_path, old_state_table):
    path = tmp_path / "upgrade.db"
    if old_state_table:
        with sqlite3.connect(path) as old:
            old.execute(
                "CREATE TABLE conversation_session_states ("
                "session_id VARCHAR(100) PRIMARY KEY, selected_skill_ids_json TEXT NOT NULL, "
                "created_at DATETIME NOT NULL, updated_at DATETIME NOT NULL)"
            )
            old.execute(
                "INSERT INTO conversation_session_states VALUES (?, ?, ?, ?)",
                ("existing", '["technical"]', "2026-01-01", "2026-01-01"),
            )
            if old_state_table == "partial":
                old.execute("ALTER TABLE conversation_session_states ADD COLUMN active_stock_code VARCHAR(32)")
                old.execute("ALTER TABLE conversation_session_states ADD COLUMN state_version INTEGER NOT NULL DEFAULT 0")
                old.execute("UPDATE conversation_session_states SET active_stock_code='AAPL'")
    manager = DatabaseManager(db_url=f"sqlite:///{path}")
    columns = {column["name"]: column for column in inspect(manager._engine).get_columns(
        "conversation_session_states"
    )}
    assert str(columns["state_version"]["default"]).strip("'\"") == "0"
    assert columns["state_version"]["nullable"] is False
    # Schema-level rollback evidence: exact old insert shape, no new ORM defaults.
    with manager._engine.begin() as connection:
        connection.execute(text(
            "INSERT INTO conversation_session_states "
            "(session_id, selected_skill_ids_json, created_at, updated_at) "
            "VALUES ('old-new-session', '[]', '2026-01-01', '2026-01-01')"
        ))
    with manager._engine.connect() as connection:
        row = connection.execute(text(
            "SELECT state_version, session_generation FROM conversation_session_states "
            "WHERE session_id='old-new-session'"
        )).one()
        assert row == (0, None)
    DatabaseManager.reset_instance()
    upgraded = DatabaseManager(db_url=f"sqlite:///{path}")
    restored = upgraded.read_chat_session_snapshot("old-new-session")
    assert restored["session_generation"]
    assert restored["selected_skill_ids"] == []
    assert restored["session_state_version"] == 0
    if old_state_table:
        assert upgraded.read_chat_session_snapshot("existing")["selected_skill_ids"] == ["technical"]
        with upgraded._engine.connect() as connection:
            assert connection.execute(text(
                "SELECT created_at, updated_at FROM conversation_session_states WHERE session_id='existing'"
            )).one() == ("2026-01-01", "2026-01-01")
            if old_state_table == "partial":
                assert connection.execute(text(
                    "SELECT active_stock_code, state_version FROM conversation_session_states WHERE session_id='existing'"
                )).one() == ("AAPL", 0)


def test_chat_schema_failure_does_not_publish_half_initialized_manager_and_can_retry(tmp_path):
    from sqlalchemy.engine import Engine

    path = tmp_path / "interrupted-upgrade.db"
    with sqlite3.connect(path) as old:
        old.execute(
            "CREATE TABLE conversation_session_states ("
            "session_id VARCHAR(100) PRIMARY KEY, selected_skill_ids_json TEXT NOT NULL, "
            "created_at DATETIME NOT NULL, updated_at DATETIME NOT NULL)"
        )
        old.execute(
            "INSERT INTO conversation_session_states VALUES (?, ?, ?, ?)",
            ("existing", '["technical"]', "2026-01-01", "2026-01-01"),
        )
    attempted = []

    def interrupt_second_chat_column(connection, cursor, statement, parameters, context, executemany):
        if statement.startswith("ALTER TABLE conversation_session_states ADD COLUMN"):
            attempted.append(statement)
            if "active_stock_canonical_id" in statement:
                raise RuntimeError("controlled Chat schema migration interruption")

    # Inject only a DDL execution failure: real manager, migrations and SQLite remain under test.
    event.listen(Engine, "before_cursor_execute", interrupt_second_chat_column)
    try:
        with pytest.raises(RuntimeError, match="controlled Chat schema migration interruption"):
            DatabaseManager(db_url=f"sqlite:///{path}")
    finally:
        event.remove(Engine, "before_cursor_execute", interrupt_second_chat_column)
    assert len(attempted) == 2
    assert DatabaseManager._instance is None
    with sqlite3.connect(path) as interrupted:
        columns = {row[1] for row in interrupted.execute("PRAGMA table_info(conversation_session_states)")}
        assert "active_stock_code" in columns and "active_stock_canonical_id" not in columns
        assert interrupted.execute("SELECT * FROM conversation_session_states").fetchone() == (
            "existing", '["technical"]', "2026-01-01", "2026-01-01", None,
        )
    recovered = DatabaseManager(db_url=f"sqlite:///{path}")
    snapshot = recovered.read_chat_session_snapshot("existing")
    assert recovered._initialized and snapshot["session_generation"]
    assert snapshot["selected_skill_ids"] == ["technical"] and snapshot["session_state_version"] == 0
    assert len(inspect(recovered._engine).get_columns("conversation_session_states")) == 13
    with recovered._engine.connect() as connection:
        assert connection.execute(text(
            "SELECT created_at, updated_at FROM conversation_session_states WHERE session_id='existing'"
        )).one() == ("2026-01-01", "2026-01-01")


def _stock(code="AAPL", canonical="AAPL"):
    return {
        "stock_code": code, "canonical_id": canonical,
        "asset_type": "stock", "stock_name": None,
    }


def _accept(manager, session_id, content, stock=None, skills=None, confirm=False):
    manager.ensure_chat_session_generation(session_id)
    snapshot = manager.read_chat_session_snapshot(session_id)
    return manager.commit_chat_user_turn(
        snapshot, content, selected_skill_ids=skills,
        active_stock_context=stock, confirm_stock=confirm,
    )


def test_chat_acceptance_commits_one_message_skill_and_stock(db):
    accepted = _accept(db, "atomic", "分析AAPL", _stock(), [], True)
    current = db.read_chat_session_snapshot("atomic")
    assert current["session_state_version"] == accepted["session_state_version"] == 1
    assert current["selected_skill_ids"] == []
    assert len(current["messages"]) == 1
    assert current["active_stock_context"]["canonical_id"] == "AAPL"
    assert current["active_stock_context"]["source_message_id"] == accepted["user_message_id"]
    previous_source = current["active_stock_context"]["updated_at"]
    follow_up = db.commit_chat_user_turn(
        current, "风险呢", active_stock_context=current["active_stock_context"]
    )
    assert follow_up["active_stock_context"]["updated_at"] == previous_source
    assert db.read_chat_session_snapshot("atomic")["selected_skill_ids"] == []


def test_stock_aba_rejects_prepared_old_version_without_partial_write(db):
    _accept(db, "aba", "A", _stock(), ["technical"], True)
    prepared = db.read_chat_session_snapshot("aba")
    _accept(db, "aba", "B", _stock("TSLA", "TSLA"), None, True)
    _accept(db, "aba", "A", _stock(), None, True)
    with pytest.raises(Exception) as failure:
        db.commit_chat_user_turn(prepared, "stale", selected_skill_ids=[],
                                 active_stock_context=prepared["active_stock_context"])
    assert failure.value.code == "session_state_conflict"
    current = db.read_chat_session_snapshot("aba")
    assert current["session_state_version"] == 3
    assert current["selected_skill_ids"] == ["technical"]
    assert [message["content"] for message in current["messages"]] == ["A", "B", "A"]


def test_delete_recreate_same_version_and_message_anchor_rejects_old_generation(db):
    _accept(db, "reused", "old", _stock(), [], True)
    prepared = db.read_chat_session_snapshot("reused")
    db.delete_conversation_session("reused")
    _accept(db, "reused", "new", _stock("TSLA", "TSLA"), [], True)
    # Make all non-generation equality checks collide; do not substitute stock ABA.
    old_id, _role, created_at = prepared["latest_user_anchor"]
    with db._engine.begin() as connection:
        connection.execute(text(
            "UPDATE conversation_messages SET created_at=:created WHERE session_id='reused'"
        ), {"created": created_at.replace("T", " ")})
    rebuilt = db.read_chat_session_snapshot("reused")
    assert rebuilt["latest_user_anchor"] == prepared["latest_user_anchor"]
    assert rebuilt["latest_user_anchor"][0] == old_id
    assert rebuilt["session_state_version"] == prepared["session_state_version"]
    assert rebuilt["session_generation"] != prepared["session_generation"]
    with pytest.raises(Exception) as failure:
        db.commit_chat_user_turn(prepared, "late", active_stock_context=prepared["active_stock_context"])
    assert failure.value.code == "session_state_conflict"
    assert [message["content"] for message in db.read_chat_session_snapshot("reused")["messages"]] == ["new"]


def test_two_connections_accept_same_snapshot_only_once(db):
    db.ensure_chat_session_generation("race")
    prepared = db.read_chat_session_snapshot("race")

    def attempt(content):
        try:
            return db.commit_chat_user_turn(prepared, content, active_stock_context=_stock(), confirm_stock=True)
        except Exception as exc:
            return exc

    with ThreadPoolExecutor(max_workers=2) as pool:
        results = list(pool.map(attempt, ["first", "second"]))
    assert sum(isinstance(result, dict) for result in results) == 1
    assert [getattr(result, "code", None) for result in results].count("session_state_conflict") == 1
    assert len(db.read_chat_session_snapshot("race")["messages"]) == 1


def test_stale_requested_generation_does_not_recreate_session(db):
    generation = db.ensure_chat_session_generation("gone")
    db.delete_conversation_session("gone")
    with pytest.raises(Exception) as failure:
        db.ensure_chat_session_generation("gone", expected_generation=generation)
    assert failure.value.code == "session_state_conflict"
    assert db.read_chat_session_snapshot("gone")["session_generation"] is None


def test_invalid_stock_rolls_back_message_and_skill(db):
    db.ensure_chat_session_generation("invalid")
    snapshot = db.read_chat_session_snapshot("invalid")
    with pytest.raises(ValueError):
        db.commit_chat_user_turn(snapshot, "bad", selected_skill_ids=["technical"],
                                 active_stock_context={"stock_code": "AAPL"}, confirm_stock=True)
    current = db.read_chat_session_snapshot("invalid")
    assert current["messages"] == []
    assert current["selected_skill_ids"] is None
    assert current["session_state_version"] == 0


def test_state_skill_and_message_sources_share_one_read_snapshot(db):
    _accept(db, "snapshot", "old", _stock(), ["technical"], True)
    before = db.read_chat_session_snapshot("snapshot")
    injected = False

    def commit_between_reads(_connection, _cursor, statement, _parameters, _context, _many):
        nonlocal injected
        if not injected and statement.startswith("SELECT") and "FROM conversation_messages" in statement:
            injected = True
            # A separate, actual writer transaction commits after the reader has
            # fetched state but before it reads message sources (SQLite WAL).
            db.commit_chat_user_turn(before, "new", selected_skill_ids=["risk"],
                                     active_stock_context=_stock("TSLA", "TSLA"), confirm_stock=True)

    event.listen(db._engine, "before_cursor_execute", commit_between_reads)
    try:
        consistent = db.read_chat_session_snapshot("snapshot")
    finally:
        event.remove(db._engine, "before_cursor_execute", commit_between_reads)
    assert injected
    assert consistent["session_state_version"] == 1
    assert consistent["selected_skill_ids"] == ["technical"]
    assert consistent["active_stock_context"]["canonical_id"] == "AAPL"
    assert [message["content"] for message in consistent["messages"]] == ["old"]
    after = db.read_chat_session_snapshot("snapshot")
    assert after["session_state_version"] == 2
    assert after["selected_skill_ids"] == ["risk"]
    assert [message["content"] for message in after["messages"]] == ["old", "new"]


def test_existing_compression_cannot_resurrect_deleted_session(db, monkeypatch):
    from src.agent import chat_context

    db.save_conversation_message("late-summary", "user", "分析AAPL" * 50)
    config = SimpleNamespace(
        agent_context_compression_enabled=True,
        agent_context_compression_trigger_tokens=1,
        agent_context_protected_turns=0,
    )
    monkeypatch.setattr(chat_context, "estimate_messages_tokens", lambda *_: 1000)
    monkeypatch.setattr(chat_context, "estimate_text_tokens", lambda *_: 1000)

    def delayed_summary(**_kwargs):
        db.delete_conversation_session("late-summary")
        return "late result", SimpleNamespace(usage={})

    monkeypatch.setattr(chat_context, "_generate_summary", delayed_summary)
    try:
        chat_context._build_visible_history_state("late-summary", None, config)
    except ChatSessionStateConflict:
        pass
    assert db.get_conversation_summary("late-summary") is None
    assert db.get_conversation_messages("late-summary") == []


def _write_summary(db, snapshot, covered_id, summary):
    return db.upsert_conversation_summary(
        snapshot["session_id"], summary, covered_id, 1, 10, source_snapshot=snapshot,
    )


def test_summary_coverage_cas_does_not_regress(db):
    _accept(db, "summary-cas", "first", _stock(), None, True)
    _accept(db, "summary-cas", "second", _stock(), None, True)
    prepared = db.read_chat_session_snapshot("summary-cas")
    assert _write_summary(db, prepared, prepared["messages"][-1]["id"], "newer") is True
    assert _write_summary(db, prepared, prepared["messages"][0]["id"], "older") is False
    assert db.get_conversation_summary("summary-cas")["summary"] == "newer"


def test_summary_and_terminal_reject_deleted_recreated_instance(db):
    accepted = _accept(db, "late-all", "old", _stock(), None, True)
    prepared = db.read_chat_session_snapshot("late-all")
    db.delete_conversation_session("late-all")
    _accept(db, "late-all", "new", _stock(), None, True)
    assert _write_summary(db, prepared, prepared["messages"][0]["id"], "old summary") is False
    assert db.save_conversation_message("late-all", "assistant", "old result", accepted_turn=accepted) is None
    assert db.get_conversation_summary("late-all") is None
    assert [message["content"] for message in db.get_conversation_messages("late-all")] == ["new"]


def test_late_trace_is_guarded_in_same_transaction_as_insert_and_prune(db):
    accepted = _accept(db, "late-trace", "old", _stock(), None, True)
    db.delete_conversation_session("late-trace")
    _accept(db, "late-trace", "new", _stock(), None, True)
    assert db.save_agent_provider_turn(
        session_id="late-trace", run_id="old-run", provider="fixture", model="fixture",
        anchor_user_message_id=accepted["user_message_id"], anchor_assistant_message_id=0,
        messages=[], contains_reasoning=True, contains_tool_calls=False,
        contains_thinking_blocks=False, must_roundtrip=True, estimated_tokens=1,
        accepted_turn=accepted,
    ) is None
    assert db.get_agent_provider_turns("late-trace") == []


def test_real_history_compressors_interleave_without_write_lock_or_coverage_regression(db, monkeypatch):
    from src.agent import chat_context

    first = _accept(db, "compress-race", "first", _stock(), None, True)
    config = SimpleNamespace(
        agent_context_compression_enabled=True,
        agent_context_compression_trigger_tokens=1,
        agent_context_protected_turns=0,
    )
    monkeypatch.setattr(chat_context, "estimate_messages_tokens", lambda *_: 1000)
    monkeypatch.setattr(chat_context, "estimate_text_tokens", lambda *_: 1000)
    pending, release = Event(), Event()
    calls = []

    def summary_generator(**kwargs):
        source_ids = [message.id for message in kwargs["to_summarize"]]
        calls.append(source_ids)
        if source_ids == [first["user_message_id"]]:
            pending.set()
            assert release.wait(5), "old compression did not receive its controlled release"
            return "old summary discarded", SimpleNamespace(usage={})
        return "new summary saved", SimpleNamespace(usage={})

    monkeypatch.setattr(chat_context, "_generate_summary", summary_generator)
    with ThreadPoolExecutor(max_workers=2) as pool:
        older = pool.submit(chat_context._build_visible_history_state,
                            "compress-race", None, config, db_manager=db)
        try:
            assert pending.wait(5)
            # A different connection accepts a new turn while summary generation
            # is suspended. This would time out if it held a database write lock.
            writer = pool.submit(_accept, db, "compress-race", "second", _stock(), None, True)
            second = writer.result(timeout=5)
            newer = chat_context._build_visible_history_state(
                "compress-race", None, config, db_manager=db,
            )
        finally:
            release.set()
        older_result = older.result(timeout=5)
    saved = db.get_conversation_summary("compress-race")
    assert saved["covered_message_id"] == second["user_message_id"]
    assert saved["summary"] == "new summary saved"
    assert older_result.messages == newer.messages
    assert "old summary discarded" not in str(older_result.messages)
    assert len(calls) == 2  # no automatic model retry after the failed summary CAS


def test_context_uses_injected_database_and_original_trace_snapshot(db, monkeypatch):
    from src.agent import chat_context

    user_id = db.save_conversation_message("context-db", "user", "question")
    assistant_id = db.save_conversation_message("context-db", "assistant", "answer")
    db.ensure_chat_session_generation("context-db")
    snapshot = db.read_chat_session_snapshot("context-db")
    db.save_agent_provider_turn(
        session_id="context-db", run_id="later", provider="openai", model="openai/test-model",
        anchor_user_message_id=user_id, anchor_assistant_message_id=assistant_id,
        messages=[{"role": "assistant", "reasoning_content": "not in initial snapshot"}],
        contains_reasoning=True, contains_tool_calls=False, contains_thinking_blocks=False,
        must_roundtrip=True, estimated_tokens=1,
    )

    def no_global_database():
        raise AssertionError("injected history must not re-read a global database")

    monkeypatch.setattr(chat_context, "get_db", no_global_database)
    config = SimpleNamespace(
        agent_context_compression_enabled=False, llm_model_list=[],
        agent_litellm_model="openai/test-model", litellm_model="openai/test-model",
        litellm_fallback_models=[],
    )
    bundle = chat_context.build_agent_chat_context_bundle(
        "context-db", None, config, db_manager=db, source_snapshot=snapshot,
    )
    assert bundle.context_messages == [{"role": "user", "content": "question"},
                                       {"role": "assistant", "content": "answer"}]
    assert bundle.diagnostics["trace_injected"] is False




@pytest.mark.parametrize("arch", ["single", "multi"])
@pytest.mark.parametrize("interleave", ["none", "web", "recreate"])
def test_actual_bot_current_instance_can_reply_after_web(db, chat_stock_index, monkeypatch, arch, interleave):
    from bot.commands.chat import ChatCommand
    from bot.models import BotMessage, ChatType
    from src.agent.llm_adapter import LLMResponse, LLMToolAdapter, ToolCall
    from src.services.agent_chat_session_service import AgentChatSessionService

    config = Config.get_instance()
    config.agent_mode = True
    config.agent_backend = "litellm"
    config.agent_arch = arch
    config.agent_orchestrator_mode = "quick"
    config.agent_context_compression_enabled = False
    config.agent_memory_enabled = False
    service = AgentChatSessionService(db)
    message = BotMessage(platform="fixture", message_id="m", user_id="u", user_name="synthetic",
                         chat_id="room", chat_type=ChatType.PRIVATE, content="")
    sid = "fixture_u:chat"
    fired = False

    def model(_self, messages, *_a, **_kw):
        nonlocal fired
        users = [row for row in db.get_conversation_messages(sid) if row["role"] == "user"]
        if users and users[-1]["content"] == "本轮追问" and not fired:
            fired = True
            if interleave == "recreate":
                db.delete_conversation_session(sid)
            if interleave != "none":
                service.commit_user_turn(service.prepare_session_turn(config, sid, "改看TSLA", []))
            if arch == "single":
                return LLMResponse(tool_calls=[ToolCall(id="bot-trace", name="get_analysis_context",
                                                       arguments={"stock_code": "AAPL"})],
                                   reasoning_content="controlled reasoning", model="deepseek/fixture", provider="deepseek")
        return LLMResponse(content='{"signal":"hold","confidence":0.5,"reasoning":"controlled bot"}',
                           model="fixture", provider="fixture")

    monkeypatch.setattr(LLMToolAdapter, "call_with_tools", model)
    command = ChatCommand()
    first = command.execute(message, ["初次问股"])
    assert "对话执行出错" not in first.text and "对话失败" not in first.text
    accepted = service.commit_user_turn(service.prepare_session_turn(config, sid, "分析AAPL", []))
    reply = command.execute(message, ["本轮追问"])
    assert "对话执行出错" not in reply.text and "对话失败" not in reply.text
    assert fired
    rows = db.get_conversation_messages(sid)
    snapshot = db.read_chat_session_snapshot(sid)
    if interleave == "recreate":
        assert [row["content"] for row in rows] == ["改看TSLA"]
        assert snapshot["session_generation"] != accepted["session_generation"]
        assert db.get_agent_provider_turns(sid) == []
        assert db.get_conversation_summary(sid) is None
    else:
        assert sum(row["role"] == "user" and row["content"] == "本轮追问" for row in rows) == 1
        assert rows[-1]["role"] == "assistant"
        assert snapshot["session_generation"] == accepted["session_generation"]
        assert snapshot["session_state_version"] == (2 if interleave == "web" else 1)
        assert snapshot["active_stock_context"]["stock_code"] == ("TSLA" if interleave == "web" else "AAPL")
        if interleave == "none":
            detail = service.get_session_detail(sid, 100)
            assert detail.active_stock_context == accepted["active_stock_context"]
            assert detail.session_state_version == 1
            assert snapshot["latest_user_anchor"] == snapshot["last_accepted_user_anchor"]
        if arch == "single":
            traces = db.get_agent_provider_turns(sid)
            assert len(traces) == 1
            bot_user = next(row for row in rows if row["content"] == "本轮追问")
            assert traces[0]["anchor_user_message_id"] == int(bot_user["id"])
            assert traces[0]["anchor_assistant_message_id"] == int(rows[-1]["id"])


def _current_bot_probe(actual_chat_api, monkeypatch, arch):
    """Observe real execution; replace only the model boundary."""
    from bot.commands.chat import ChatCommand
    from bot.models import BotMessage, ChatType
    from src.agent.executor import AgentExecutor
    from src.agent.llm_adapter import LLMResponse, LLMToolAdapter
    from src.agent.orchestrator import AgentOrchestrator

    client, requests, config = actual_chat_api
    config.agent_mode = True
    config.agent_arch = arch
    config.agent_orchestrator_mode = "quick"
    config.agent_memory_enabled = False
    scopes, model_calls = [], []
    original_single = AgentExecutor._run_loop
    original_multi = AgentOrchestrator._execute_pipeline

    def single(self, *args, **kwargs):
        scopes.append(kwargs.get("stock_scope"))
        return original_single(self, *args, **kwargs)

    def multi(self, ctx, *args, **kwargs):
        scopes.append(ctx.meta.get("stock_scope"))
        return original_multi(self, ctx, *args, **kwargs)

    def model(_self, messages, *_args, **_kwargs):
        model_calls.append(messages)
        return LLMResponse(content='{"signal":"hold","confidence":0.5,"reasoning":"controlled bot"}',
                           model="fixture", provider="fixture")

    monkeypatch.setattr(AgentExecutor, "_run_loop", single)
    monkeypatch.setattr(AgentOrchestrator, "_execute_pipeline", multi)
    monkeypatch.setattr(LLMToolAdapter, "call_with_tools", model)
    message = BotMessage(platform="fixture", message_id="m", user_id="u", user_name="synthetic",
                         chat_id="room", chat_type=ChatType.PRIVATE, content="")
    return client, requests, config, ChatCommand(), message, scopes, model_calls


@pytest.mark.parametrize("arch", ["single", "multi"])
@pytest.mark.parametrize("message, allowed, preserve", [
    ("风险呢", {"AAPL"}, True),
    ("和TSLA比较", {"AAPL", "TSLA"}, True),
    ("改看TSLA", {"TSLA"}, False),
    ("改看未能确认的新对象", set(), False),
])
def test_current_bot_uses_authoritative_snapshot_without_becoming_stock_writer(
    actual_chat_api, db, monkeypatch, arch, message, allowed, preserve,
):
    client, requests, config, command, bot_message, scopes, model_calls = _current_bot_probe(
        actual_chat_api, monkeypatch, arch,
    )
    sid = "fixture_u:chat"
    # Establish A through the real API single backend, then exercise Bot's
    # current single/multi factory, preparation, transaction and execution.
    config.agent_arch = "single"
    response = client.post("/api/v1/agent/chat", json={"session_id": sid, "message": "分析AAPL", "skills": []})
    assert response.status_code == 200
    config.agent_arch = arch
    before = db.read_chat_session_snapshot(sid)
    reply = command.execute(bot_message, [message])
    after = db.read_chat_session_snapshot(sid)
    detail = client.get(f"/api/v1/agent/chat/sessions/{sid}").json()
    print("BOT_OBSERVATION", json.dumps({
        "arch": arch, "message": message, "scope": [scope.as_log_payload() if scope else None for scope in scopes],
        "before": before, "after": after, "detail": detail, "reply": reply.text, "model_calls": len(model_calls),
    }, default=str, ensure_ascii=False))
    assert "对话执行出错" not in reply.text and "对话失败" not in reply.text
    assert model_calls and len(scopes) == 1
    assert scopes[0] is not None and scopes[0].strict
    assert scopes[0].allowed_stock_codes == allowed
    assert after["active_stock_context"] == before["active_stock_context"]
    assert after["session_state_version"] == before["session_state_version"] == 1
    assert (detail["active_stock_context"] or {}).get("stock_code") == ("AAPL" if preserve else None)
    if preserve:
        assert after["last_accepted_user_anchor"] == after["latest_user_anchor"]
    else:
        assert after["last_accepted_user_anchor"] == before["last_accepted_user_anchor"]
    # Next Web follow-up must actually enter analysis, not merely return 200.
    config.agent_arch = "single"
    count = len(requests)
    next_web = client.post("/api/v1/agent/chat", json={"session_id": sid, "message": "风险呢", "skills": []})
    assert next_web.status_code == 200
    assert len(requests) == count + int(preserve)
    if preserve:
        assert requests[-1].stock_scope.strict
        assert requests[-1].stock_scope.allowed_stock_codes == {"AAPL"}
        final = db.read_chat_session_snapshot(sid)
        assert final["active_stock_context"] == before["active_stock_context"]
    else:
        assert db.read_chat_session_snapshot(sid)["active_stock_context"] is None


@pytest.mark.parametrize("arch", ["single", "multi"])
def test_stale_current_bot_commit_cannot_invalidate_newer_web_accept(
    actual_chat_api, db, monkeypatch, arch,
):
    from src.agent.conversation import ConversationManager

    client, _requests, config, command, bot_message, scopes, model_calls = _current_bot_probe(
        actual_chat_api, monkeypatch, arch,
    )
    sid = "fixture_u:chat"
    config.agent_arch = "single"
    assert client.post("/api/v1/agent/chat", json={
        "session_id": sid, "message": "分析AAPL", "skills": [],
    }).status_code == 200
    config.agent_arch = arch
    prepared, resume = Event(), Event()
    original_commit = ConversationManager.commit_user_turn
    captured, conflicts = [], []

    def barrier(self, database, snapshot, content, *args, **kwargs):
        captured.append(snapshot)
        prepared.set()
        assert resume.wait(10), "test did not release the Bot commit barrier"
        try:
            return original_commit(self, database, snapshot, content, *args, **kwargs)
        except ChatSessionStateConflict as exc:
            conflicts.append(exc.code)
            raise

    monkeypatch.setattr(ConversationManager, "commit_user_turn", barrier)
    with ThreadPoolExecutor(max_workers=1) as pool:
        future = pool.submit(command.execute, bot_message, ["风险呢"])
        try:
            assert prepared.wait(10), "Bot did not reach its real commit boundary"
            assert captured[0]["active_stock_context"]["stock_code"] == "AAPL"
            config.agent_arch = "single"
            assert client.post("/api/v1/agent/chat", json={
                "session_id": sid, "message": "改看TSLA", "skills": [],
            }).status_code == 200
        finally:
            resume.set()
        reply = future.result(timeout=10)
    after = db.read_chat_session_snapshot(sid)
    detail = client.get(f"/api/v1/agent/chat/sessions/{sid}").json()
    print("BOT_CAS_OBSERVATION", json.dumps({
        "arch": arch, "prepared": captured[0], "after": after, "detail": detail,
        "reply": reply.text, "model_calls": len(model_calls), "execution_count": len(scopes),
        "conflicts": conflicts,
    }, default=str, ensure_ascii=False))
    assert conflicts == ["session_state_conflict"]
    assert "refresh the session before retrying" in reply.text
    assert not model_calls and not scopes
    assert not any(row["role"] == "user" and row["content"] == "风险呢" for row in after["messages"])
    assert after["session_state_version"] == 2
    assert after["active_stock_context"]["stock_code"] == "TSLA"
    assert after["latest_user_anchor"] == after["last_accepted_user_anchor"]
    assert detail["active_stock_context"]["stock_code"] == "TSLA"


@pytest.mark.parametrize("disposition", ["preserve", "invalidate"])
def test_current_compatibility_cas_checks_latest_anchor_even_at_same_version(db, chat_stock_index, disposition):
    from src.services.agent_chat_session_service import AgentChatSessionService

    config = Config.get_instance()
    service = AgentChatSessionService(db)
    sid = "current-compatibility-anchor"
    accepted = service.commit_user_turn(service.prepare_session_turn(config, sid, "分析AAPL", []))
    stale_web = service.prepare_session_turn(config, sid, "风险呢", [])
    snapshot = db.read_chat_session_snapshot(sid)
    _scope, first_disposition = service.prepare_compatibility_turn(config, snapshot, "风险呢")
    assert first_disposition == "preserve"
    db.commit_legacy_chat_user_turn(snapshot, "风险呢", state_disposition=first_disposition)
    assert db.read_chat_session_snapshot(sid)["session_state_version"] == 1
    with pytest.raises(ChatSessionStateConflict):
        db.commit_legacy_chat_user_turn(snapshot, "迟到旧问题", state_disposition=disposition)
    with pytest.raises(ChatSessionStateConflict):
        service.commit_user_turn(stale_web)
    after = db.read_chat_session_snapshot(sid)
    assert not any(row["content"] == "迟到旧问题" for row in after["messages"])
    assert after["latest_user_anchor"] == after["last_accepted_user_anchor"]
    assert service.get_session_detail(sid, 100).active_stock_context == accepted["active_stock_context"]


@pytest.mark.parametrize("arch", ["single", "multi"])
@pytest.mark.parametrize("prior, message, expected_main, allowed, clarify", [
    (None, "比较AAPL和特斯拉", None, {"AAPL", "TSLA"}, False),
    ("分析AAPL", "比较AAPL和特斯拉", "AAPL", {"AAPL", "TSLA"}, False),
    ("分析AAPL", "从AAPL改看TSLA", "TSLA", {"TSLA"}, False),
    (None, "分析BABA阿里巴巴", "BABA", {"BABA"}, False),
    (None, "分析阿里巴巴BABA", "BABA", {"BABA"}, False),
    (None, "比较AAPL苹果公司和TSLA特斯拉", None, {"AAPL", "TSLA"}, False),
    ("分析AAPL", "风险呢，顺带提到特斯拉", "AAPL", {"AAPL"}, False),
    # v1.0 convergence contract: an explicit background aside cannot affect
    # the ordinary follow-up or expand its scope, regardless of mention count.
    ("分析AAPL", "风险呢，顺带提到TSLA和MSFT", "AAPL", {"AAPL"}, False),
    ("分析AAPL", "TSLA和AAPL有什么消息", "AAPL", {"AAPL"}, True),
    ("分析AAPL", "从AAPL改看TSLA或MSFT", "AAPL", {"AAPL"}, True),
    (None, "比较AAPL和阿里巴巴", None, set(), True),
])
def test_resolved_mixed_mentions_and_switch_reach_execution_snapshot(
    db, chat_stock_index, prior, message, expected_main, allowed, clarify, arch,
):
    from src.agent.factory import build_agent_chat_executor
    from src.services.agent_chat_session_service import AgentChatSessionService

    config = Config.get_instance()
    config.agent_backend = "litellm"
    config.agent_arch = arch
    config.agent_context_compression_enabled = False
    service = AgentChatSessionService(db)
    sid = "mixed-mentions"
    before = service.commit_user_turn(service.prepare_session_turn(config, sid, prior, [])) if prior else None
    resolved = service.prepare_session_turn(config, sid, message, [], context={
        "stock_code": "AAPL", "canonical_id": "AAPL", "asset_type": "stock",
        "analysis_summary": "OLD REPORT MUST NOT LEAK", "current_price": 123,
    } if prior else None)
    assert bool(resolved.clarification) is clarify
    assert resolved.stock_scope.allowed_stock_codes == allowed
    assert (resolved.active_stock_context or {}).get("stock_code") == expected_main
    if clarify:
        accepted = service.commit_user_turn(resolved)
    else:
        executor = build_agent_chat_executor(config, skills=[])
        turn = executor.prepare_turn(message=message, session_id=sid, resolved_turn=resolved, session_service=service)
        execution_scope = turn.prepared.stock_scope if arch == "single" else turn.context.meta["stock_scope"]
        assert execution_scope == resolved.stock_scope
        if arch == "multi":
            assert turn.context.stock_code == (expected_main or "")
        accepted = turn.accepted_snapshot
        if prior and expected_main == "TSLA":
            history = turn.prepared.history_messages if arch == "single" else turn.context.meta.get("conversation_history", [])
            assert all("OLD REPORT" not in str(row) and "123" not in str(row) for row in history)
    stock = accepted["active_stock_context"]
    assert (stock or {}).get("stock_code") == expected_main
    persisted = db.read_chat_session_snapshot(sid)
    assert persisted["active_stock_context"] == stock
    if before and expected_main == "AAPL":
        assert stock["source_message_id"] == before["active_stock_context"]["source_message_id"]
        assert stock["updated_at"] == before["active_stock_context"]["updated_at"]
    elif stock:
        assert stock["source_message_id"] == accepted["user_message_id"]


@pytest.mark.parametrize("recreate", [False, True])
def test_legacy_chat_backend_uses_its_bound_source_for_terminal_and_trace(db, chat_stock_index, monkeypatch, recreate):
    from src.agent.agent_backend import AgentRunResult, LiteLLMAgentBackend
    from src.agent.factory import build_agent_chat_executor
    from src.services.agent_chat_session_service import AgentChatSessionService

    config = Config.get_instance()
    config.agent_backend = "litellm"
    config.agent_arch = "single"
    config.agent_context_compression_enabled = False
    service = AgentChatSessionService(db)
    sid = "legacy-backend"
    old = service.commit_user_turn(service.prepare_session_turn(config, sid, "分析AAPL", []))

    def controlled_backend(_self, request):
        users = [m for m in db.get_conversation_messages(sid) if m["role"] == "user"]
        assert [m["content"] for m in users] == ["分析AAPL", "legacy question"]
        if recreate:
            db.delete_conversation_session(sid)
        service.commit_user_turn(service.prepare_session_turn(config, sid, "分析TSLA", []))
        messages = [{"role": "system", "content": request.system_prompt}, *request.history_messages,
                    {"role": "user", "content": request.user_message},
                    {"role": "assistant", "content": "", "reasoning_content": "controlled reasoning",
                     "tool_calls": [{"id": "t", "type": "function", "function": {"name": "get_analysis_context", "arguments": "{}"}}],
                     "_trace_provider": "deepseek", "_trace_model": "deepseek/fixture"},
                    {"role": "tool", "tool_call_id": "t", "content": "controlled tool result"}]
        return AgentRunResult(success=True, final_answer="legacy answer", backend="litellm", messages=messages)

    monkeypatch.setattr(LiteLLMAgentBackend, "run", controlled_backend)
    executor = build_agent_chat_executor(config, skills=[])
    turn = executor.prepare_turn(message="legacy question", session_id=sid)
    assert turn.accepted_snapshot["session_generation"] == old["session_generation"]
    assert turn.accepted_snapshot["user_message_id"] != old["user_message_id"]
    assert db.read_chat_session_snapshot(sid)["session_state_version"] == 1
    assert executor.execute_turn(turn).success
    rows = db.get_conversation_messages(sid)
    traces = db.get_agent_provider_turns(sid)
    if recreate:
        assert [m["content"] for m in rows] == ["分析TSLA"]
        assert traces == []
    else:
        assert rows[-1]["content"] == "legacy answer"
        assert len(traces) == 1
        assert traces[0]["anchor_user_message_id"] == turn.user_message_id
        assert traces[0]["anchor_assistant_message_id"] == int(rows[-1]["id"])
    assert db.read_chat_session_snapshot(sid)["active_stock_context"]["stock_code"] == "TSLA"


@pytest.mark.parametrize("arch", ["single", "multi"])
def test_legacy_prepare_deletion_during_compression_cannot_rebind_request(db, chat_stock_index, monkeypatch, arch):
    from src.agent import chat_context
    from src.agent.factory import build_agent_chat_executor
    from src.services.agent_chat_session_service import AgentChatSessionService

    config = Config.get_instance()
    config.agent_backend = "litellm"
    config.agent_arch = arch
    config.agent_context_compression_enabled = True
    config.agent_context_compression_trigger_tokens = 1
    config.agent_context_protected_turns = 1
    service = AgentChatSessionService(db)
    sid = "legacy-summary"
    for i in range(4):
        accepted = service.commit_user_turn(service.prepare_session_turn(config, sid, "分析AAPL", []))
        db.save_conversation_message(sid, "assistant", f"old answer {i}", accepted_turn=accepted)
    called = []

    def summarize(**_kwargs):
        called.append(True)
        db.delete_conversation_session(sid)
        service.commit_user_turn(service.prepare_session_turn(config, sid, "分析TSLA", []))
        return "old summary", SimpleNamespace(usage={})

    monkeypatch.setattr(chat_context, "estimate_messages_tokens", lambda *_: 1000)
    monkeypatch.setattr(chat_context, "estimate_text_tokens", lambda *_: 1000)
    monkeypatch.setattr(chat_context, "_generate_summary", summarize)
    executor = build_agent_chat_executor(config, skills=[])
    with pytest.raises(ChatSessionStateConflict):
        executor.prepare_turn(message="late prepared request", session_id=sid)
    assert called == [True]
    assert [m["content"] for m in db.get_conversation_messages(sid)] == ["分析TSLA"]
    assert db.get_conversation_summary(sid) is None


@pytest.fixture
def bundled_chat_stock_index(tmp_path, monkeypatch):
    """Use the shipped catalogue, including real cross-stock short aliases."""
    from pathlib import Path
    from src.data import stock_index_loader

    bundled = Path(__file__).resolve().parents[1] / "apps/dsa-web/public/stocks.index.json"
    stock_index_loader.clear_stock_index_cache()
    monkeypatch.setattr(stock_index_loader, "get_stock_index_candidate_paths", lambda: (bundled,))
    monkeypatch.setattr(stock_index_loader, "get_remote_stock_index_cache_path", lambda: tmp_path / "absent.json")
    yield
    stock_index_loader.clear_stock_index_cache()



@pytest.fixture
def actual_bundled_chat_api(actual_chat_api, bundled_chat_stock_index):
    # Keep the real HTTP/session/executor chain; only the model boundary is
    # controlled by actual_chat_api. Name lookup uses the complete shipped file.
    return actual_chat_api



@pytest.mark.parametrize("stream", [False, True])
def test_actual_chat_api_a_share_full_name_context_is_rejected(actual_bundled_chat_api, stream):
    client, requests, _config = actual_bundled_chat_api
    response = client.post("/api/v1/agent/chat" + ("/stream" if stream else ""), json={
        "session_id": "repeated-full-name", "message": "请深入分析 长电科技(600584.SH)", "skills": [],
        "context": {"stock_code": "600584"},
    })
    assert response.status_code == 400
    assert response.json()["error_code"] == "unsupported_market_cn"
    assert requests == []

