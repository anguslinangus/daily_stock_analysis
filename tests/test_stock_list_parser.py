# -*- coding: utf-8 -*-
"""Tests for :mod:`src.services.stock_list_parser`.

Phase 1 (issue #2063): every parsed target is ``stock`` or ``unsupported``.
The mainland index registry (``sh``/``sz``/``csi`` index identities) was
retired: prefixed ``sh``/``sz`` codes stay legacy mainland stock identities and
explicit CSI forms are ``unsupported``.

Also keeps the legacy ``split_stock_list`` / ``serialize_stock_list`` tests
so PR1 is a strict superset of pre-PR coverage rather than a replacement.
"""

from __future__ import annotations

import pytest

from src.services.stock_list_parser import (
    ParseStatus,
    parse_analysis_target,
    parse_stock_list,
    serialize_stock_list,
    split_stock_list,
)
from src.market_context import detect_market
from src.services.market_symbol_utils import (
    UnsupportedMarketError,
    ensure_not_mainland_a_share,
    is_mainland_a_share_code,
)


# ---------------------------------------------------------------------------
# Legacy helpers — unchanged behaviour.
# ---------------------------------------------------------------------------
def test_split_stock_list_accepts_common_copy_paste_separators() -> None:
    value = "NVDA，TSLA  hk00700;AAPL、7203.T\n005930.KS；MSFT"

    assert split_stock_list(value) == [
        "NVDA",
        "TSLA",
        "hk00700",
        "AAPL",
        "7203.T",
        "005930.KS",
        "MSFT",
    ]


def test_serialize_stock_list_uses_canonical_commas() -> None:
    assert serialize_stock_list("NVDA，TSLA\nAAPL") == "NVDA,TSLA,AAPL"


# ---------------------------------------------------------------------------
# Contract #1 — prefixed index white-list.
# ---------------------------------------------------------------------------
class TestContract1PrefixedIndex:
    """Prefixed ``sh``/``sz`` codes keep their legacy mainland stock identity."""


    def test_unknown_prefixed_index_code_degrades_to_stock(self) -> None:
        """``sh000999`` keeps the legacy SH stock identity."""
        target = parse_analysis_target("sh000999")
        assert target.asset_type == ParseStatus.STOCK
        assert target.exchange == "SH"
        assert target.normalized_prefix == "sh"
        assert target.normalized_code == "000999"


# ---------------------------------------------------------------------------
# Contract #2 — bare code defaults to stock.
# ---------------------------------------------------------------------------
class TestContract2BareCodeDefaultsToStock:
    """裸码默认个股 — bare numeric code always resolves to stock."""



    def test_bse_920xxx_is_stock(self) -> None:
        """920xxx — Beijing Stock Exchange new codes (post-2024 migration)."""
        target = parse_analysis_target("920001")
        assert target.asset_type == ParseStatus.STOCK
        assert target.exchange == "BJ"
        assert target.canonical_id == "bj920001"

    def test_bare_us_ticker_is_stock(self) -> None:
        target = parse_analysis_target("AAPL")
        assert target.asset_type == ParseStatus.STOCK
        assert target.exchange == "US"
        # US tickers preserve case so the canonical ID doubles as the
        # display code that fetchers accept directly.
        assert target.canonical_id == "AAPL"
        assert target.display_code == "AAPL"

    def test_bare_hk_5_digit_is_stock(self) -> None:
        target = parse_analysis_target("00700")
        assert target.asset_type == ParseStatus.STOCK
        assert target.exchange == "HK"
        assert target.canonical_id == "hk00700"

    @pytest.mark.parametrize(
        "raw, canonical",
        [
            ("12345", "hk12345"),
            ("80737", "hk80737"),
            ("09988", "hk09988"),
            ("00700", "hk00700"),
        ],
    )
    def test_every_bare_5_digit_code_is_hk_never_cn(
        self, raw: str, canonical: str
    ) -> None:
        # Five-digit bare codes are Hong Kong regardless of the leading digit;
        # the retired mainland market must never surface as ``CN``/``cn…``.
        target = parse_analysis_target(raw)
        assert target.asset_type == ParseStatus.STOCK
        assert target.exchange == "HK"
        assert target.canonical_id == canonical
        assert detect_market(raw) == "hk"
        assert not is_mainland_a_share_code(raw)

    def test_bare_6_digit_code_is_still_rejected_as_mainland(self) -> None:
        assert is_mainland_a_share_code("600519")
        with pytest.raises(UnsupportedMarketError) as excinfo:
            ensure_not_mainland_a_share("600519")
        assert excinfo.value.error_code == "unsupported_market_cn"

    def test_bare_hk_4_digit_is_stock(self) -> None:
        target = parse_analysis_target("0941")
        assert target.asset_type == ParseStatus.STOCK
        assert target.exchange == "HK"
        assert target.canonical_id == "hk0941"


# ---------------------------------------------------------------------------
# Contract #3 — prefixed unknown degrades to stock.
# ---------------------------------------------------------------------------
class TestContract3PrefixedUnknownDegradesToStock:
    """前缀未命中降级为股票 — prefixed unknown → stock (never unsupported)."""

    def test_sh_unknown_code_is_stock(self) -> None:
        target = parse_analysis_target("sh000999")
        assert target.asset_type == ParseStatus.STOCK
        assert target.exchange == "SH"
        assert target.canonical_id == "sh000999"

    def test_sz_unknown_code_is_stock(self) -> None:
        target = parse_analysis_target("sz000999")
        assert target.asset_type == ParseStatus.STOCK
        assert target.exchange == "SZ"
        assert target.canonical_id == "sz000999"

    def test_hk_prefixed_code_is_stock(self) -> None:
        target = parse_analysis_target("hk00700")
        assert target.asset_type == ParseStatus.STOCK
        assert target.exchange == "HK"
        assert target.canonical_id == "hk00700"

    def test_us_prefixed_ticker_is_stock(self) -> None:
        target = parse_analysis_target("usAAPL")
        assert target.asset_type == ParseStatus.STOCK
        assert target.exchange == "US"
        # ``us`` prefix is recognised, but US canonical IDs are the bare
        # ticker (fetchers don't accept ``usAAPL``) — the prefix only biases
        # the exchange detection; it doesn't enter the canonical ID.
        assert target.canonical_id == "AAPL"
        assert target.normalized_prefix == "us"
        assert target.normalized_code == "AAPL"

    @pytest.mark.parametrize(
        "ticker,expected_canonical_id",
        [
            # Phase 1 contract (issue #2063, maintainer clarification
            # 2026-08-01): the ``us`` exchange prefix is case-insensitive
            # on the prefix itself, but the ticker base must arrive in the
            # canonical uppercase US symbol shape (regex
            # ``^[A-Z]{1,5}(\.[A-Z]{1,2})?$``). ``us``-prefixed tokens
            # whose base does NOT match that shape are surfaced as
            # ``unsupported`` so callers can prompt the user to retype in
            # mixed/upper case. This uniformly rejects:
            #   - bare-US collisions (``usfd``/``usm``, previously
            #     OR-COR-9c3d2c44)
            #   - explicit-prefix collisions (``usibm``/``usamd``/``usge``
            #     /``usbk``/``usaapl``/``usshop``, previously OR-COR-2f0d1a7e)
            #   - mixed-case prefix with lowercase base (``Usfd``/``USibm``/
            #     ``Usaapl``/``uSfd``/``USaapl``, previously OR-COR-7b45f5c1)
            #   - lowercase/non-alphabetic base bypassing the earlier
            #     ``raw.isalpha()``-gated guard (``usbrk.b``/``usshop.us``/
            #     ``us1``, previously OR-COR-us-prefix-nonalpha-guard-gap)
            # under one consistent contract rule — no US ticker whitelist
            # or length-dependent heuristic needed. ``canonical_id`` carries
            # the raw token verbatim so the caller can echo it back to the
            # user as the offending input; ``normalized_prefix`` is None
            # because the input was NOT accepted as an explicit prefix form.
            ("usfd", "usfd"),
            ("usm", "usm"),
            ("usibm", "usibm"),
            ("usamd", "usamd"),
            ("usge", "usge"),
            ("usbk", "usbk"),
            ("usaapl", "usaapl"),
            ("usshop", "usshop"),
            # Mixed-case prefix + lowercase base (OR-COR-7b45f5c1): the
            # prefix alone being uppercase (or partially uppercase) is not
            # sufficient — the base must be all uppercase for the explicit
            # ``us``-prefix contract to apply.
            ("Usfd", "Usfd"),
            ("USibm", "USibm"),
            ("Usaapl", "Usaapl"),
            ("uSfd", "uSfd"),
            ("USaapl", "USaapl"),
            # Lowercase base with punctuation/digits (OR-COR-us-prefix-
            # nonalpha-guard-gap): the earlier ``raw.isalpha()``-gated
            # guard let ``usbrk.b`` / ``usshop.us`` / ``us1`` slip through
            # to the normalizer, which silently rewrote them to ``BRK.B``
            # / ``SHOP.US`` / ``1``. The new regex-based guard catches
            # these regardless of character class — digit-only bases,
            # lowercase+dotted bases, lowercase+digit bases alike.
            ("usbrk.b", "usbrk.b"),
            ("usshop.us", "usshop.us"),
            ("us1", "us1"),
            ("us1a", "us1a"),
            ("us12a", "us12a"),
            # All-uppercase but invalid US shape (digits in base): ``US1``
            # contains a digit so it doesn't match ``^[A-Z]{1,5}(\.[A-Z]{1,2})?$``.
            # Previously ``_split_prefix`` would strip ``US`` and the
            # normalizer would accept ``1`` as the canonical_id — surfacing
            # an invalid US symbol to callers. The regex-based guard
            # rejects it up-front.
            ("US1", "US1"),
            ("US12345", "US12345"),
        ],
    )
    def test_lowercase_us_prefix_is_unsupported(
        self,
        ticker: str,
        expected_canonical_id: str,
    ) -> None:
        r"""Regression for PR #2129 review blockers OR-COR-9c3d2c44 (closed),
        OR-COR-2f0d1a7e (closed), OR-COR-7b45f5c1 (closed), and
        OR-COR-us-prefix-nonalpha-guard-gap: ``us``-prefixed tokens whose
        ticker base does NOT match the canonical US symbol shape regex
        ``^[A-Z]{1,5}(\.[A-Z]{1,2})?$`` — whether the prefix itself is
        lowercase, mixed-case, or uppercase, and whether the base
        contains lowercase letters, digits, or punctuation — are neither
        bare US tickers nor explicit-prefix stock symbols under the Phase
        1 contract from issue #2063 (maintainer clarification 2026-08-01).
        They are surfaced as ``unsupported`` so callers can prompt the
        user to retype the ticker base in canonical uppercase form
        (``usAAPL``/``usBRK.B``/``USFD``). The contract closes four
        prior blockers under one uniform rule — no US ticker whitelist
        required:
            * OR-COR-9c3d2c44: ``usfd``/``usm`` silent bare-rewrite bloom
            * OR-COR-2f0d1a7e: ``usibm``/``usge``/``usbk``/``usaapl``
              length-dependent explicit-prefix split bifurcation
            * OR-COR-7b45f5c1: ``Usfd``/``USibm``/``Usaapl`` mixed-case
              prefix with lowercase base bypassing the lowercase-only guard
            * OR-COR-us-prefix-nonalpha-guard-gap: ``usbrk.b``/``usshop.us``/
              ``us1`` lowercase base with punctuation/digits bypassing the
              earlier ``raw.isalpha()``-gated guard
        """
        target = parse_analysis_target(ticker)
        assert target.asset_type == ParseStatus.UNSUPPORTED
        assert target.exchange == "US"
        assert target.canonical_id == expected_canonical_id
        assert target.normalized_prefix is None
        assert target.unsupported_reason is not None
        assert "uppercase" in target.unsupported_reason


# ---------------------------------------------------------------------------
# Edge cases — empty input + unsupported shapes.
# ---------------------------------------------------------------------------
class TestEdgeCases:
    def test_empty_string_is_unsupported(self) -> None:
        target = parse_analysis_target("")
        assert target.asset_type == ParseStatus.UNSUPPORTED
        assert target.canonical_id == ""
        assert target.unsupported_reason == "empty input"

    def test_whitespace_only_is_unsupported(self) -> None:
        target = parse_analysis_target("   ")
        assert target.asset_type == ParseStatus.UNSUPPORTED
        assert target.unsupported_reason == "empty input"

    def test_three_digit_bare_code_is_unsupported(self) -> None:
        """Three-digit bare codes don't map to any known market shape — the
        parser surfaces ``unsupported`` with a reason rather than guessing.
        """
        target = parse_analysis_target("007")
        assert target.asset_type == ParseStatus.UNSUPPORTED
        assert target.unsupported_reason == "unrecognized code shape"

    def test_seven_digit_bare_code_is_unsupported(self) -> None:
        target = parse_analysis_target("1234567")
        assert target.asset_type == ParseStatus.UNSUPPORTED
        assert target.unsupported_reason == "unrecognized code shape"


# ---------------------------------------------------------------------------
# Batch parsing helper.
# ---------------------------------------------------------------------------
class TestParseStockList:
    def test_parse_stock_list_returns_one_target_per_token(self) -> None:
        targets = parse_stock_list("sh000300,AAPL,bk0001")
        # Three tokens, three targets — sh000300 is a legacy mainland stock
        # identity (no index registry), and bk0001 is an unrecognized prefix
        # that degrades to stock.
        assert len(targets) == 3
        assert all(target.asset_type == ParseStatus.STOCK for target in targets)

    def test_parse_stock_list_handles_separators(self) -> None:
        targets = parse_stock_list("MSFT；NVDA\nAAPL、hk00700")
        assert len(targets) == 4
        assert targets[0].asset_type == ParseStatus.STOCK
        assert targets[1].asset_type == ParseStatus.STOCK
        assert targets[2].asset_type == ParseStatus.STOCK
        assert targets[3].exchange == "HK"


# ---------------------------------------------------------------------------
# Regression — exact maintainer spec samples from issue #2063.
# ---------------------------------------------------------------------------
class TestMaintainerSpecSamples:
    """Six samples ZhuLinsen called out as minimum coverage."""


    def test_bare_000300(self) -> None:
        target = parse_analysis_target("000300")
        assert target.asset_type == ParseStatus.STOCK

    def test_bare_920xxx(self) -> None:
        target = parse_analysis_target("920001")
        assert target.asset_type == ParseStatus.STOCK
        assert target.exchange == "BJ"


# ---------------------------------------------------------------------------
# Dataclass serialization sanity — keeps the contract JSON-friendly.
# ---------------------------------------------------------------------------
def test_analysis_target_is_immutable_and_hashable() -> None:
    target = parse_analysis_target("sh000300")
    with pytest.raises(Exception):
        target.asset_type = "mutated"  # type: ignore[misc]
    hash(target)  # should not raise



# ---------------------------------------------------------------------------
# Review-blocker regressions — covers the three correctness blockers raised
# by maintainer on PR #2094 (issue #2063 phase 1):
#   OR-COR-d24a4e9a: 1-5 letter US tickers colliding with sh/sz/bj/hk/us
#                    prefixes were mis-split (SHOP -> shOP, HKD -> hkD, ...)
#   OR-COR-1b643ee6: bare A-share ETF codes (510300 etc.) were canonicalised
#                    to ``cn510300`` which no upstream fetcher accepts.
# These tests pin the fixes so the same regressions can't land unnoticed.
# ---------------------------------------------------------------------------
class TestReviewBlockerRegressions:
    """Maintainer-specified regression inputs (issue #2063 phase 1 review)."""

    # ---- OR-COR-d24a4e9a: US ticker prefix collisions ---------------------

    @pytest.mark.parametrize(
        "ticker",
        ["SHOP", "HKD", "BJRI", "USM", "SHAK", "USFD", "BJDX", "SZKMY",
         "AAPL", "TSLA", "BRK", "A", "Z"],
    )
    def test_us_ticker_prefix_collision_is_not_split(self, ticker: str) -> None:
        """1-5 letter US tickers must round-trip as US stock, not be split
        into ``(sh, OP)`` / ``(hk, D)`` / ... by the prefix scanner.
        """
        target = parse_analysis_target(ticker)
        assert target.asset_type == ParseStatus.STOCK
        assert target.exchange == "US"
        assert target.canonical_id == ticker
        assert target.display_code == ticker
        assert target.normalized_prefix is None
        assert target.normalized_code == ticker

    # ---- OR-COR-bare-us-suffix-prefix-collision ----------------------------

    @pytest.mark.parametrize(
        "ticker",
        # Bare ``.US`` suffix US tickers (round-4 blocker
        # OR-COR-bare-us-suffix-prefix-collision): a token like ``SHOP.US`` /
        # ``HKD.US`` / ``BJRI.US`` / ``USFD.US`` has the same canonical US
        # symbol shape ``^[A-Z]{1,5}\.[A-Z]{1,2}$`` as ``BRK.B`` / ``AAPL.US``.
        # Previously ``_split_prefix`` only short-circuited bare uppercase
        # letters (``USFD``-form), so dotted ``.US`` codes whose first 2
        # letters happened to collide with a known exchange prefix
        # (``sh``/``hk``/``bj``/``us``) were mis-split into
        # ``(sh, OP.US)`` / ``(hk, D.US)`` / ``(bj, RI.US)`` / ``(us, FD.US)``,
        # producing wrong market and non-canonical stock id.
        ["SHOP.US", "HKD.US", "BJRI.US", "USFD.US", "AAPL.US", "BRK.B"],
    )
    def test_bare_dotted_us_suffix_collision_is_not_split(self, ticker: str) -> None:
        r"""Bare ``.US`` / ``.B`` dotted US tickers whose first 1-2 letters
        collide with a known exchange prefix (``sh`` / ``hk`` / ``bj`` /
        ``us``) must round-trip as US stock, not be split by the prefix
        scanner into ``(sh, OP.US)`` / ``(hk, D.US)`` / ``(us, FD.US)`` etc.

        Regression for PR #2129 round-4 review blocker
        ``OR-COR-bare-us-suffix-prefix-collision``.

        Both bare form (``USFD``) and dotted form (``SHOP.US`` / ``BRK.B``)
        share the canonical ``_US_TICKER_SHAPE_RE`` regex
        ``^[A-Z]{1,5}(\.[A-Z]{1,2})?$``, so ``_split_prefix`` now applies
        the same short-circuit to both families.
        """
        target = parse_analysis_target(ticker)
        assert target.asset_type == ParseStatus.STOCK
        assert target.exchange == "US"
        assert target.canonical_id == ticker
        assert target.display_code == ticker
        assert target.normalized_prefix is None
        assert target.normalized_code == ticker

    @pytest.mark.parametrize(
        "ticker,expected_prefix,expected_bare",
        [
            ("usAAPL", "us", "AAPL"),
            ("usBRK", "us", "BRK"),
            ("hk00700", "hk", "00700"),
            ("sh000300", "sh", "000300"),
            ("sz399001", "sz", "399001"),
            ("bj920001", "bj", "920001"),
        ],
    )
    def test_explicit_prefixed_codes_still_split(
        self, ticker: str, expected_prefix: str, expected_bare: str
    ) -> None:
        """Codes with explicit sh/sz/bj/hk/us prefixes that *also* contain
        digits must still be split into ``(prefix, bare)``. The US-ticker
        short-circuit only triggers for 1-5 letter alphabetic tokens.
        """
        target = parse_analysis_target(ticker)
        assert target.normalized_prefix == expected_prefix
        assert target.normalized_code == expected_bare

    # ---- OR-COR-0e285b84: us-prefixed dotted uppercase US base accepted-path
    # regression (PR #2129 round-5 review) -----------------------------

    @pytest.mark.parametrize(
        "ticker,expected_canonical,expected_prefix,expected_bare",
        [
            # mixed-case us-prefix + bare US base: usAAPL / usBRK — the
            # explicit ``us`` prefix is recorded in ``normalized_prefix``
            # and the bare US ticker form is the canonical id.
            ("usAAPL", "AAPL", "us", "AAPL"),
            ("usBRK", "BRK", "us", "BRK"),
            # mixed-case us-prefix + dotted uppercase US base (the new
            # contract): usBRK.B and usABC.US must preserve the explicit
            # ``us`` prefix and pass the bare US short-circuit in
            # ``_split_prefix`` intact — they are valid US-ticker shapes
            # that carry the user's intent of a ``us`` prefix.
            ("usBRK.B", "BRK.B", "us", "BRK.B"),
            ("usABC.US", "ABC.US", "us", "ABC.US"),
        ],
    )
    def test_us_prefixed_dotted_uppercase_us_base_preserves_prefix(
        self, ticker: str, expected_canonical: str, expected_prefix: str, expected_bare: str
    ) -> None:
        """Explicit ``us`` prefix paired with a dotted uppercase US base
        must not be silently rewritten to a bare ticker shape.

        Regression for PR #2129 round-5 review blocker
        ``OR-COR-0e285b84``: previously ``usBRK.B`` / ``usABC.US`` were
        uppercased to ``USBRK.B`` / ``USABC.US`` and then short-circuited
        by ``_split_prefix`` as bare US tickers, swallowing the user's
        explicit ``us`` prefix and producing a different canonical id
        (e.g. canonical ``USBRK.B`` instead of bare ``BRK.B`` with
        ``normalized_prefix='us'``).

        The fix extends the ``us``-prefix recovery gate at
        ``stock_list_parser.py:~825`` to match the same
        ``_US_TICKER_SHAPE_RE`` shape the upfront guard at
        ``~566-585`` already accepts, while keeping the bare all-uppercase
        short-circuit exclusion (``bare USFD.US`` / ``BRK.B``) intact.
        """
        target = parse_analysis_target(ticker)
        assert target.asset_type == ParseStatus.STOCK
        assert target.exchange == "US"
        assert target.canonical_id == expected_canonical
        assert target.normalized_prefix == expected_prefix
        assert target.normalized_code == expected_bare

    # ---- OR-COR-1b643ee6: bare A-share ETF routing ------------------------

    @pytest.mark.parametrize(
        "bare_code,expected_exchange,expected_canonical",
        [
            # Shanghai ETF prefixes 51/52/56/58
            ("510300", "SH", "sh510300"),
            ("510050", "SH", "sh510050"),
            ("520000", "SH", "sh520000"),
            ("562000", "SH", "sh562000"),
            ("588000", "SH", "sh588000"),
            # Shenzhen ETF prefixes 15/16/18
            ("159915", "SZ", "sz159915"),
            ("159919", "SZ", "sz159919"),
            ("160000", "SZ", "sz160000"),
            ("164000", "SZ", "sz164000"),
            ("184000", "SZ", "sz184000"),
        ],
    )
    def test_bare_a_share_etf_routes_to_sh_or_sz(
        self,
        bare_code: str,
        expected_exchange: str,
        expected_canonical: str,
    ) -> None:
        """Bare 6-digit ETF codes must canonicalise through the same sh/sz
        prefixes already used by ``data_provider/{baostock,yfinance}_fetcher,
        py`` and the ``ETF_PREFIXES`` tuple in ``data_provider/base.py`` —
        never through the ``cn`` prefix that no upstream fetcher accepts.
        """
        target = parse_analysis_target(bare_code)
        assert target.asset_type == ParseStatus.STOCK
        assert target.exchange == expected_exchange
        assert target.canonical_id == expected_canonical
        assert target.display_code == bare_code

    # ---- Retired mainland index registry ---------------------------------

    @pytest.mark.parametrize(
        "code,expected_exchange,expected_canonical",
        [
            ("sh000300", "SH", "sh000300"),
            ("SH000016", "SH", "sh000016"),
            ("sz399001", "SZ", "sz399001"),
        ],
    )
    def test_mainland_index_codes_parse_as_legacy_stock_identity(
        self,
        code: str,
        expected_exchange: str,
        expected_canonical: str,
    ) -> None:
        """Without the index registry, prefixed mainland index codes are plain
        legacy stock identities; the ``unsupported_market_cn`` gate rejects
        them at every entry point."""
        target = parse_analysis_target(code)
        assert target.asset_type == ParseStatus.STOCK
        assert target.exchange == expected_exchange
        assert target.canonical_id == expected_canonical
        assert not hasattr(ParseStatus, "INDEX")
        assert not hasattr(target, "matched_index")

# ---------------------------------------------------------------------------
# Explicit-exchange-suffix review-blocker regressions (issue #2063 phase 1
# review): when a user types ``600519.BJ`` / ``00700.HK`` / ``abc.SH`` /
# ``1234567.SH`` they must see ``unsupported`` rather than be silently
# rewritten to a ``sh600519.bj`` / ``hk00700`` / ``sh1234567`` / ``shabc``
# token that no fetcher accepts.
# ---------------------------------------------------------------------------
class TestExplicitExchangeSuffixRejections:
    """Maintainer-specified explicit-suffix rejection inputs."""

    @pytest.mark.parametrize(
        "code,expected_exchange,reason_substr",
        [
            ("600519.BJ", "BJ", "BJ"),
            ("600000.HK", "HK", "HK"),
            ("1234567.SH", "SH", "SH"),
            ("abc.SH", "SH", "SH"),
        ],
    )
    def test_explicit_suffix_with_invalid_base_is_unsupported(
        self,
        code: str,
        expected_exchange: str,
        reason_substr: str,
    ) -> None:
        target = parse_analysis_target(code)
        assert target.asset_type == ParseStatus.UNSUPPORTED
        assert target.exchange == expected_exchange
        assert target.canonical_id == code
        assert target.unsupported_reason is not None
        assert reason_substr in target.unsupported_reason


    # ---- OR-COR-d83a3580: malformed explicit-suffix with embedded hex-like
    #      digits must NOT be silently rebuilt into a valid index alias.
    @pytest.mark.parametrize(
        "code,expected_exchange",
        [
            ("sh0x00300.SH", "SH"),       # hex-like garbage before digits
            ("SZ0x000300.SZ", "SZ"),      # leading 0x-style hex in base
            ("HK0x000700.HK", "HK"),      # hex-like garbage in HK context
        ],
    )
    def test_malformed_explicit_suffix_with_embedded_hex_is_unsupported(
        self, code: str, expected_exchange: str
    ) -> None:
        target = parse_analysis_target(code)
        assert target.asset_type == ParseStatus.UNSUPPORTED
        assert target.exchange == expected_exchange
        assert target.canonical_id == code
        assert target.unsupported_reason is not None
        assert expected_exchange in target.unsupported_reason

    # ---- OR-COR-b3e32200 / OR-COR-6f4d6b12: dotted-prefix form
    #      (``SH.000999`` / ``BJ.600519`` / ``HK.600519`` / ``SS.000999``)
    #      with a base the normalizer rejected must reject as ``unsupported``
    #      rather than degrade to a malformed canonical stock (``sh.000999``)
    #      or — worse — silently flip to US (``SS.000999`` → exchange='US').
    #      Contract #3 (``sh + unknown → degrade to stock``) only applies when
    #      the bare base is a passable code shape; an explicit dotted-prefix
    #      reject is a typo, not a stock.
    #
    #      NOTE: ``SZ.000001`` is intentionally NOT included here — the
    #      normalizer accepts it as the legacy SZ stock ``000001``.
    @pytest.mark.parametrize(
        "code,expected_exchange",
        [
            ("SH.000999", "SH"),
            ("BJ.600519", "BJ"),
            ("HK.600519", "HK"),
            ("SS.000999", "SS"),
        ],
    )
    def test_dotted_prefix_with_invalid_base_is_unsupported(
        self, code: str, expected_exchange: str
    ) -> None:
        target = parse_analysis_target(code)
        assert target.asset_type == ParseStatus.UNSUPPORTED
        assert target.exchange == expected_exchange
        assert target.canonical_id == code
        assert target.unsupported_reason is not None
        assert expected_exchange in target.unsupported_reason

    # ---- OR-COR-e21e9de5: foreign-exchange suffixes (.T/.KS/.KQ/.TW/.TWO)
    #      with invalid bases must reject — not silently flip to US stock.
    @pytest.mark.parametrize(
        "code,expected_exchange",
        [
            ("abc.T", "T"),
            ("!@#.KS", "KS"),
            ("0x.TW", "TW"),
            ("x.TWO", "TWO"),
            ("a1b.KQ", "KQ"),
        ],
    )
    def test_foreign_exchange_suffix_with_invalid_base_is_unsupported(
        self, code: str, expected_exchange: str
    ) -> None:
        target = parse_analysis_target(code)
        assert target.asset_type == ParseStatus.UNSUPPORTED
        assert target.exchange == expected_exchange
        assert target.canonical_id == code
        assert target.unsupported_reason is not None
        assert expected_exchange in target.unsupported_reason


# ---------------------------------------------------------------------------
# Retired CSI index forms.
# ---------------------------------------------------------------------------
class TestIndexAliasMatrix:
    """Explicit CSI forms are unsupported; CSI-like tickers stay stock."""


    def test_unknown_csi_is_unsupported_not_us_stock(self) -> None:
        target = parse_analysis_target("930956.CSI")
        assert target.asset_type == ParseStatus.UNSUPPORTED
        assert target.exchange == "UNKNOWN"
        assert target.unsupported_reason is not None
        assert "CSI" in target.unsupported_reason

    @pytest.mark.parametrize(
        "code",
        [
            "csi930956",
            "CSI930956",
            "930956.CSI",
            "csi000300",
            "CSI000300",
            "csi93095",
            "csi9309557",
            "93095.CSI",
            "9309557.CSI",
        ],
    )
    def test_unregistered_explicit_csi_prefix_and_suffix_is_unsupported(
        self, code: str
    ) -> None:
        """Explicit ``csi`` prefix and ``.CSI`` suffix forms belonged to the
        retired mainland index registry and surface as ``unsupported`` —
        never a US ticker and never a guessed SH/SZ stock."""
        target = parse_analysis_target(code)
        assert target.asset_type == ParseStatus.UNSUPPORTED
        assert target.exchange == "UNKNOWN"
        assert target.canonical_id == code
        assert target.unsupported_reason is not None
        assert "CSI" in target.unsupported_reason


    def test_us_ticker_starting_with_csi_remains_stock(self) -> None:
        target = parse_analysis_target("CSIQ")
        assert target.asset_type == ParseStatus.STOCK
        assert target.canonical_id == "CSIQ"


# ---------------------------------------------------------------------------
# The stock-index generator script shares the bare-code market rule.
# ---------------------------------------------------------------------------
@pytest.mark.parametrize(
    "code, canonical",
    [
        ("12345", "12345.HK"),
        ("80737", "80737.HK"),
        ("09988", "09988.HK"),
        ("00700", "00700.HK"),
    ],
)
def test_generate_stock_index_maps_every_5_digit_code_to_hk(
    code: str, canonical: str
) -> None:
    import sys
    from pathlib import Path

    sys.path.insert(0, str(Path(__file__).parent.parent / "scripts"))
    from generate_stock_index import build_canonical_code, determine_market_and_type

    market, asset_type = determine_market_and_type(code)
    assert (market, asset_type) == ("HK", "stock")
    assert build_canonical_code(code, market) == canonical
