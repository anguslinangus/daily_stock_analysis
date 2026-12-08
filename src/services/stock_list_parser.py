# -*- coding: utf-8 -*-
"""Helpers for parsing the user-facing STOCK_LIST value.

Phase 1 (issue #2063): structured analysis-target parsing.

This module exposes :func:`parse_analysis_target`, which converts a single
user-facing stock-list token (``"hk00700"``, ``"AAPL"``, ``"7203.T"`` …) into a
structured :class:`AnalysisTarget` with a stable ``asset_type`` /
``canonical_id`` / ``display_code`` / ``exchange`` contract. The legacy
:func:`split_stock_list` and :func:`serialize_stock_list` helpers are kept
untouched so existing ``STOCK_LIST`` callers don't drift.

Every parsed target is either a ``stock`` or ``unsupported``. The former
mainland index registry (``sh``/``sz``/``csi`` index identities) was retired
with the mainland A-share market: explicit CSI forms (``csi000300`` /
``000300.CSI``) are ``unsupported``. Mainland stock shapes (``600519`` /
``sh600519``) still parse to their legacy ``SH``/``SZ``/``BJ`` stock identity so
stored records stay readable; entry points reject them through the shared
``unsupported_market_cn`` gate before any analysis is queued.

The module deliberately does **not** touch ``normalize_stock_code()`` or
``BaseFetcher`` signatures.
"""

from __future__ import annotations

import re
import unicodedata
from dataclasses import dataclass
from typing import List, Optional, Tuple

__all__ = [
    "AnalysisTarget",
    "ParseStatus",
    "parse_analysis_target",
    "parse_stock_list",
    "serialize_stock_list",
    "split_stock_list",
]


_STOCK_LIST_SEPARATOR_RE = re.compile(r"[\s,;\uFF0C\u3001\uFF1B]+")
# Explicit CSI index forms (``csi000300`` / ``000300.CSI``) belonged to the
# retired mainland index registry. They surface as ``unsupported`` instead of
# degrading into a US ticker; tickers such as ``CSIQ`` are unaffected.
_EXPLICIT_CSI_FORM_RE = re.compile(r"^(?:csi\d+|\d+\.csi)$")


# ---------------------------------------------------------------------------
# Legacy helpers (unchanged).
# ---------------------------------------------------------------------------
def split_stock_list(value: str) -> List[str]:
    """Split STOCK_LIST values on common copy/paste separators."""
    return [
        item.strip()
        for item in _STOCK_LIST_SEPARATOR_RE.split(value or "")
        if item.strip()
    ]


def serialize_stock_list(value: str) -> str:
    """Return STOCK_LIST in the canonical comma-separated storage form."""
    return ",".join(split_stock_list(value))


# ---------------------------------------------------------------------------
# Phase 1: structured analysis-target parsing.
# ---------------------------------------------------------------------------
# Status enum encoded as plain strings (no stdlib enum dependency) so they
# serialize cleanly to JSON in API responses. Keep the values stable;
# downstream callers branch on these.
class ParseStatus:
    STOCK = "stock"
    UNSUPPORTED = "unsupported"


# Recognised exchange prefixes. A prefix only selects the exchange of a
# ``stock`` target; ``sh``/``sz``/``bj`` describe legacy mainland stock codes
# that entry points reject through the ``unsupported_market_cn`` gate.
_EXCHANGE_PREFIX_TO_CODE = {
    "sh": "SH",
    "sz": "SZ",
    "bj": "BJ",
    "hk": "HK",
    "us": "US",
}
# Map uppercase exchange codes (the canonical form returned by
# ``stock_code_utils._normalize_code_and_exchange``) to their lowercase
# prefix form. ``parse_analysis_target`` uses this to rewrite normalized
# inputs into a single canonical token (``sh600519``/``hk00700``) before
# calling ``_split_prefix`` so the legacy prefix-handling branch below
# stays the source of truth for the prefix → contract flow.
_EXCHANGE_NORMALIZER = {
    "SH": "sh",
    "SZ": "sz",
    "SS": "sh",   # Shanghai alias — same lowercase prefix as ``SH``
    "BJ": "bj",
    "HK": "hk",
}
# Longest known prefix is 2 chars; let the splitter recognise only the known
# set so alphanumeric US tickers (``AAPL``, ``TSLA``) don't get mistaken for
# prefixed tokens. Order matters when scanning: 2-char prefixes first.
# The ``us`` prefix is intentionally excluded here: ``_split_prefix`` only
# short-circuits bare 1-5 letter US tickers (``AAPL``/``BRK``/``SHOP``) when
# the token is purely alphabetic and all-uppercase; ``usAAPL`` is mixed case
# and still flows through the prefix splitter (contract #3: explicitly
# prefixed codes degrade to stock). Pure ``us``-prefixed codes like ``usAAPL``
# are handled via ``_normalize_code_and_exchange`` in
# ``parse_analysis_target`` — they reach ``_split_prefix`` as ``usAAPL``,
# which starts with ``us`` so the splitter correctly splits them to
# ``(us, AAPL)``. Excluding ``us`` from _KNOWN_PREFIXES_SORTED would cause
# ``_split_prefix`` to treat ``usAAPL`` as a bare US ticker (because it's
# mixed-case but the short-circuit only fires for pure-alpha uppercase
# tokens — so it still flows through and gets correctly split).
# However, keeping ``us`` in the known set makes the intent explicit and
# prevents future regressions if ``_split_prefix`` is ever called directly
# with ``usAAPL`` after normalisation strips the case.
_KNOWN_PREFIXES_SORTED = tuple(
    sorted(_EXCHANGE_PREFIX_TO_CODE.keys(), key=lambda p: -len(p))
)

# Canonical US ticker shape: 1-5 uppercase letters optionally followed by
# a single dot + 1-2 uppercase letters (covers ``AAPL`` / ``BRK.B`` /
# ``SHOP.US`` / ``HKD`` / ``USFD`` etc.). This mirrors the regex used by
# ``data_provider/us_index_mapping.py:16-17`` and
# ``stock_code_utils._normalize_code_and_exchange`` for the US branch.
# Used by ``parse_analysis_target`` to enforce the Phase 1 contract that
# ``us``-prefixed tokens must use a valid uppercase US ticker base — see
# the guard in ``parse_analysis_target`` for the full rationale.
_US_TICKER_SHAPE_RE = re.compile(r"^[A-Z]{1,5}(\.[A-Z]{1,2})?$")


def _split_prefix(token: str) -> Tuple[Optional[str], str]:
    """Split ``token`` into ``(prefix, bare_code)`` when the leader matches
    one of the known exchange prefixes (``sh``/``sz``/``bj``/``hk``/``us``).

    Tokens whose alphabetic leader isn't in the known set — most importantly
    US tickers like ``AAPL`` or ``TSLA`` — return ``(None, token)`` so the
    bare-code path can classify them. Tokens with no alphabetic leader (e.g.
    ``"600519"``) also return ``(None, token)``.

    Guard against US ticker prefix collisions (review blocker
    ``OR-COR-d24a4e9a``): a token like ``SHOP`` / ``HKD`` / ``BJRI`` / ``USM``
    / ``SHAK`` / ``USFD`` is a legitimate 1-5 letter US ticker (the same
    shape ``src/services/stock_code_utils.is_code_like`` already treats as a
    bare US code via ``^[A-Z]{1,5}$``). It must NOT be split into
    ``(sh, OP)`` / ``(hk, D)`` / ``(bj, RI)`` / ``(us, M)`` / ``(sh, AK)`` /
    ``(us, FD)``. We therefore short-circuit when the whole token is 1-5
    ASCII uppercase letters — preserving it as a bare US ticker so
    :func:`_classify_bare_code` routes it through the US branch.

    The ``isupper()`` predicate is the key disambiguator: uppercase-only
    tokens are stock symbols (``USFD``, ``SHAK``, ``AAPL``), never the
    canonical lowercase exchange prefixes used elsewhere in the codebase
    (``sh000300``, ``sz399001``, ``usAAPL``). Mixing case — e.g. ``usAAPL``
    — bypasses the short-circuit and still runs through the prefix splitter
    so contract #3's "prefix supplied → degrade to stock" semantics remain
    intact for explicitly-prefixed codes.
    """
    if not token:
        return None, ""
    # Short-circuit bare US tickers before scanning _KNOWN_PREFIXES so prefix
    # collisions don't get mis-split. Two shape families are recognised:
    #
    #   1. 1-5 ASCII uppercase letters (``USFD`` / ``SHAK`` / ``AAPL``):
    #      ``_US_TICKER_SHAPE_RE`` matches the same ``^[A-Z]{1,5}$`` shape
    #      that ``stock_code_utils.is_code_like`` treats as a bare US code.
    #   2. dotted US form ``^[A-Z]{1,5}\.[A-Z]{1,2}$`` (``BRK.B`` / ``SHOP.US``
    #      / ``HKD.US`` / ``BJRI.US`` / ``AAPL.US``) — PR #2129 round-4 review
    #      blocker ``OR-COR-bare-us-suffix-prefix-collision``: a token like
    #      ``SHOP.US`` / ``HKD.US`` / ``BJRI.US`` / ``USFD.US`` previously
    #      fell through the ``isalpha()``-only short-circuit and got split by
    #      _KNOWN_PREFIXES into ``sh`` + ``OP.US`` / ``hk`` + ``D.US`` /
    #      ``bj`` + ``RI.US`` / ``us`` + ``FD.US``, returning the wrong
    #      exchange and a non-canonical stock id. Both dotted and bare forms
    #      are the same ``_US_TICKER_SHAPE_RE`` regex used throughout the
    #      parser, so apply the short-circuit uniformly.
    #
    # Exchange codes (``sh000300``, ``sz399001``) contain digits; explicitly
    # prefixed US codes (``usAAPL``) are mixed-case — neither matches the
    # _US_TICKER_SHAPE_RE, so both still flow through the prefix splitter
    # and contract #3's "prefix supplied → degrade to stock" semantics
    # remain intact for explicitly-prefixed codes.
    if _US_TICKER_SHAPE_RE.match(token):
        return None, token
    lower = token.lower()
    for p in _KNOWN_PREFIXES_SORTED:
        if lower.startswith(p):
            rest = token[len(p):]
            if rest:
                return p, rest
            # Token is exactly the prefix string with no code — treat as
            # bare so the classifier can reject it as unsupported.
            return None, token
    return None, token


@dataclass(frozen=True)
class AnalysisTarget:
    """Structured result of :func:`parse_analysis_target`."""

    raw_input: str
    asset_type: str  # one of ParseStatus.*
    canonical_id: str
    display_code: str
    exchange: str  # 'SH' / 'SZ' / 'BJ' / 'HK' / 'US' / 'UNKNOWN'
    unsupported_reason: Optional[str] = None
    # Diagnostic breadcrumbs — not part of the public contract, but kept so
    # downstream phases can render sane error UI without re-parsing.
    normalized_prefix: Optional[str] = None
    normalized_code: Optional[str] = None


# ---------------------------------------------------------------------------
# Bare-code classification helpers.
# ---------------------------------------------------------------------------
def _classify_bare_code(bare: str) -> Tuple[str, str]:
    """Return ``(exchange, asset_type)`` for a bare numeric/alphanumeric code.

    Mirrors the ``determine_market_and_type`` logic already living in
    ``scripts/generate_stock_index.py`` so PR1 doesn't introduce a new
    market-classification world. Returns ``asset_type='stock'`` for every
    recognised shape.
    """
    if not bare:
        return "UNKNOWN", ParseStatus.UNSUPPORTED

    if bare.isdigit():
        if len(bare) == 6:
            if bare.startswith("6") or bare.startswith("900"):
                return "SH", ParseStatus.STOCK
            if bare.startswith(("0", "2", "3")):
                return "SZ", ParseStatus.STOCK
            if bare.startswith(("4", "8", "9")):
                return "BJ", ParseStatus.STOCK
            # A-share ETF prefixes mirror the ``ETF_PREFIXES`` tuple in
            # ``data_provider/base.py``:
            #   51/52/56/58 -> sh (Shanghai ETF)
            #   15/16/18    -> sz (Shenzhen ETF)
            # Routing them through ``CN`` was a review blocker
            # (``OR-COR-1b643ee6``) because ``_canonicalize_for_stock``
            # would subsequently synthesise ``cn510300`` / ``cn159915``,
            # which the upstream fetchers don't accept on input. Keeping
            # the routing here in lock-step with the fetchers ensures the
            # canonical_id this PR produces round-trips into ``BaseFetcher``
            # lookups unchanged.
            if bare.startswith(("51", "52", "56", "58")):
                return "SH", ParseStatus.STOCK
            if bare.startswith(("15", "16", "18")):
                return "SZ", ParseStatus.STOCK
            return "CN", ParseStatus.STOCK
        if len(bare) == 5:
            # Five-digit numeric codes are Hong Kong whatever the leading
            # digit (``00700`` / ``09988`` / ``80737``), matching
            # ``market_context.detect_market`` and ``is_hk_stock_code``; the
            # retired mainland market is never inferred from five digits.
            return "HK", ParseStatus.STOCK
        if len(bare) == 4:
            # E.g. HK short codes like 0001, 0941.
            return "HK", ParseStatus.STOCK
        # Any other digit length — unsupported until proven otherwise.
        return "UNKNOWN", ParseStatus.UNSUPPORTED

    # Alphanumeric (US tickers, JP/KR suffix codes, etc.). Treat as US stock
    # by default; PR1 doesn't need a perfect US taxonomy.
    return "US", ParseStatus.STOCK


def _canonicalize_for_stock(
    prefix: Optional[str],
    bare: str,
    exchange: str,
) -> Tuple[str, str]:
    """Return ``(canonical_id, display_code)`` for a stock resolution.

    ``canonical_id`` follows the conventions the upstream ``data_provider``
    fetchers already accept on input:

    * A-share: keep the ``sh``/``sz``/``bj`` prefix style (``sh600519``) so
      the canonical ID is round-trippable into ``BaseFetcher`` lookups.
    * HK: ``hk00700`` (5-digit numeric) — matches the ``hk`` prefix style
      already used across fetchers.
    * US: bare ticker (``AAPL``), no ``us`` prefix — fetchers expect raw
      uppercase US symbols and don't recognise ``usAAPL``.
    * Unknown exchange: fall back to the lowercased bare token so downstream
      can still group without crashing.
    """
    if exchange == "UNKNOWN":
        return bare.lower(), bare
    if exchange == "US":
        # US tickers are inherently alphanumeric; canonical stock codes are
        # uppercase across ``data_provider`` (``data_provider/base.py``).
        # All-uppercase bare input (``AAPL``/``USFD``) round-trips unchanged
        # and lowercase bare input from explicit-prefix forms
        # (``usaapl``→``(us, aapl)``) is normalized to uppercase so the
        # canonical ID is consistent with bare US ticker resolution
        # (``aapl``→``AAPL``). Closes PR #2129 review non-blocking
        # suggestion ``OR-COR-9c3d2c44``.
        canonical = bare.upper()
        return canonical, canonical
    if prefix:
        # If the user already provided sh/sz/hk/... prefix, preserve it.
        canonical = f"{prefix}{bare}"
    else:
        # Synthesize a prefix from the inferred exchange for A-share / HK
        # bare codes so canonical_id is round-trippable.
        canonical = f"{exchange.lower()}{bare}"
    display = bare if prefix is None else f"{prefix}{bare}"
    return canonical, display


# ---------------------------------------------------------------------------
# Public entry point.
# ---------------------------------------------------------------------------
def parse_analysis_target(raw_input: str) -> AnalysisTarget:
    """Parse one user-facing stock-list token into an :class:`AnalysisTarget`.

    Args:
        raw_input: A single token from :func:`split_stock_list` (or any
            user-supplied string you want classified). The exchange prefix
            (``sh``/``sz``/``bj``/``hk``/``us``) is case-insensitive, but the
            ticker base following an ``us`` prefix must be in canonical
            uppercase US symbol shape — fully lowercase ``us``-prefixed
            tokens such as ``usfd``/``usibm``/``usaapl`` are surfaced as
            ``unsupported`` and not silently rewritten. Tokens without
            any prefix may be bare codes in either case (``AAPL`` or
            ``aapl``) and the normalizer will upper-case them.

    Returns:
        An :class:`AnalysisTarget` whose ``asset_type`` is one of
        :class:`ParseStatus`'s constants. ``unsupported_reason`` is
        ``None`` unless ``asset_type == 'unsupported'``.
    """
    raw = (raw_input or "").strip()
    if not raw:
        return AnalysisTarget(
            raw_input=raw_input or "",
            asset_type=ParseStatus.UNSUPPORTED,
            canonical_id="",
            display_code="",
            exchange="UNKNOWN",
            unsupported_reason="empty input",
        )

    # Explicit CSI forms belonged to the retired mainland index registry and
    # must surface as ``unsupported`` — never a US ticker. The generic
    # normalizer would otherwise mis-route ``csi930956`` into the US branch.
    if _EXPLICIT_CSI_FORM_RE.match(unicodedata.normalize("NFKC", raw).strip().casefold()):
        return AnalysisTarget(
            raw_input=raw_input,
            asset_type=ParseStatus.UNSUPPORTED,
            canonical_id=raw,
            display_code=raw,
            exchange="UNKNOWN",
            unsupported_reason=(
                f"mainland CSI index codes are no longer supported: {raw!r}"
            ),
            normalized_prefix=None,
            normalized_code=raw,
        )

    # Reuse the repository's existing normalization contract
    # (``src.services.stock_code_utils._normalize_code_and_exchange``) so
    # lowercase tickers (``shop``/``hkd``/``aapl``) and suffix-form inputs
    # (``600519.SH``/``00700.HK``/``7203.T``/``005930.KS``/``2330.TW``) —
    # including the index-style ``000300.SH`` token — are routed through the
    # same uppercase/suffix/prefix logic the rest of the codebase already
    # exercises. This closes review blocker ``OR-COR-5f9691af``: the prior
    # ``_split_prefix`` only short-circuited ALL-UPPERCASE 1-5 letter tokens
    # and so mis-split ``shop`` as ``(sh, op)`` / ``hkd`` as ``(hk, d)``,
    # while suffix-form tokens were never stripped and so fell through to the
    # alphanumeric US branch regardless of the actual market. After this
    # normalization the downstream ``_split_prefix`` / ``_classify_bare_code``
    # pipeline receives the canonical uppercase code (and the explicit
    # exchange when present), so the prefix/bare classification stays intact.
    from .stock_code_utils import _normalize_code_and_exchange
    norm_code, norm_exchange = _normalize_code_and_exchange(raw)

    # Phase 1 contract (issue #2063, maintainer clarification 2026-08-01):
    # the ``us`` exchange prefix is case-insensitive on the *prefix* itself
    # but the ticker base must arrive in canonical uppercase US symbol
    # shape. ``us``-prefixed tokens whose base does NOT match the canonical
    # US ticker shape ``^[A-Z]{1,5}(\.[A-Z]{1,2})?$`` (the same regex used by
    # ``data_provider/us_index_mapping.py:16-17`` and
    # ``stock_code_utils._normalize_code_and_exchange``) — e.g. ``usfd`` /
    # ``usm`` / ``usibm`` / ``usaapl`` / ``usshop`` (all-lowercase) AND
    # ``Usfd`` / ``USibm`` / ``Usaapl`` (mixed-case prefix with lowercase
    # base) AND ``usbrk.b`` / ``usshop.us`` (lowercase base with punctuation)
    # AND ``us1`` / ``us12345`` (lowercase prefix with non-letter base —
    # pure digit bases never match the US ticker regex) — are neither bare
    # US tickers (silently upper-casing would synthesise ``USFD`` / ``USIBM``
    # / ``USBRK.B`` / ``US1``, which are different real or non-existent
    # securities, and ``US1`` is not even a valid US symbol shape) nor
    # explicit ``us``-prefix stock symbols (silently splitting would
    # rewrite them to ``FD`` / ``IBM`` / ``BRK.B`` / ``1``, losing the
    # user's original intent, and ``1`` is also not a valid US symbol).
    # Reject them up-front as ``unsupported`` regardless of what the
    # normalizer computed for ``norm_code``, so the caller can prompt
    # the user to retype the ticker base in canonical uppercase form.
    # This closes OR-COR-9c3d2c44 (``usfd``/``usm`` silent bare rewrite),
    # OR-COR-2f0d1a7e (``usibm``/``usge``/``usbk``/``usaapl`` length-dependent
    # split bifurcation), OR-COR-7b45f5c1 (``Usfd``/``USibm``/
    # ``Usaapl`` mixed-case prefix with lowercase base) and
    # OR-COR-us-prefix-nonalpha-guard-gap (``usbrk.b``/``usshop.us``/
    # ``us1`` lowercase/non-alphabetic bases bypassed the earlier
    # ``raw.isalpha()``-gated guard) under one consistent contract rule:
    # the guard checks ``raw[2:]`` against the canonical US ticker regex
    # ``_US_TICKER_SHAPE_RE``, so any base that isn't a valid uppercase
    # US symbol shape is rejected up-front, regardless of case or
    # character class.
    if (
        len(raw) > 2
        and raw[:2].lower() == "us"
        and _US_TICKER_SHAPE_RE.match(raw[2:]) is None
    ):
        return AnalysisTarget(
            raw_input=raw_input,
            asset_type=ParseStatus.UNSUPPORTED,
            canonical_id=raw,
            display_code=raw,
            exchange="US",
            unsupported_reason=(
                f"us-prefixed token {raw!r} must use a canonical uppercase "
                f"US ticker base matching '^[A-Z]{{1,5}}(.[A-Z]{{1,2}})?$' "
                f"(e.g. 'usAAPL' / 'usBRK.B' / 'usSHOP.US'), or be a bare "
                f"US ticker in canonical uppercase form"
            ),
            normalized_prefix=None,
            normalized_code=raw,
        )

    # Foreign Yahoo suffix forms (``7203.T``/``005930.KS``/``2330.TW``/)
    # ``6505.TWO``) round-trip through ``_normalize_code_and_exchange`` with
    # the suffix preserved on the code and the exchange set to ``T``/``KS``/
    # ``TW``/``TWO``. ``_split_prefix`` won't recognise them (they contain
    # ``.``) and ``_classify_bare_code`` would otherwise route them to ``US``
    # because the body isn't pure digits. We therefore short-circuit foreign
    # suffix forms and emit the canonical Yahoo-style ``BASE.SUFFIX`` id.
    if norm_code and "." in norm_code and norm_exchange:
        return AnalysisTarget(
            raw_input=raw_input,
            asset_type=ParseStatus.STOCK,
            canonical_id=norm_code,
            display_code=norm_code,
            exchange=norm_exchange,
            normalized_prefix=None,
            normalized_code=norm_code,
        )

    # A-share / HK explicit-exchange forms (``SH600519``/``sh600519``/
    # ``600519.SH``/``00700.HK``/``HK00700``): when ``_normalize_code_and_
    # exchange`` returns an explicit exchange together with a clean base
    # code, rewrite ``raw`` to the lowercase-prefixed canonical form so
    # ``_split_prefix`` recognises it uniformly.
    #
    # When ``norm_code is None`` the normalizer rejected the base for that
    # exchange (``600519.BJ`` / ``600000.HK`` / ``1234567.SH`` / ``000300.SH``
    # / ``SH.000999``). Explicit suffix and dotted-prefix forms surface as
    # ``unsupported`` instead of being rewritten into ``sh<digits>`` (review
    # blockers ``OR-COR-607f1395`` / ``OR-COR-26596201`` / ``OR-COR-d6afd0d6``
    # / ``OR-COR-6f4d6b12``); a plain ``sh``/``sz`` prefix keeps the legacy
    # prefix split below.
    if norm_exchange and norm_exchange in _EXCHANGE_NORMALIZER:
        if norm_code is None:
            from .stock_code_utils import _split_explicit_exchange, _PREFIX_DIGIT_LENS
            raw_upper = raw.upper()
            explicit_parts = _split_explicit_exchange(raw_upper)
            has_explicit_suffix = (
                "." in raw
                and not any(
                    raw_upper.startswith(f"{pfx}.")
                    for pfx in _PREFIX_DIGIT_LENS
                )
            )
            has_dotted_prefix = (
                "." in raw
                and raw_upper.startswith(tuple(f"{pfx}." for pfx in _PREFIX_DIGIT_LENS))
            )
            if explicit_parts is not None and (has_explicit_suffix or has_dotted_prefix):
                suffix_exchange, base_candidate, _ = explicit_parts
                return AnalysisTarget(
                    raw_input=raw_input,
                    asset_type=ParseStatus.UNSUPPORTED,
                    canonical_id=raw,
                    display_code=raw,
                    exchange=suffix_exchange,
                    unsupported_reason=(
                        f"explicit exchange suffix {suffix_exchange!r} "
                        f"rejects base {base_candidate!r}"
                    ),
                )
        else:
            raw = f"{_EXCHANGE_NORMALIZER[norm_exchange]}{norm_code}"
    elif norm_exchange:
        # Foreign explicit-exchange suffix (``.T`` / ``.KS`` / ``.KQ`` / ``.TW``
        # / ``.TWO``) whose base failed ``_valid_exchange_code`` so
        # ``norm_code is None`` but ``norm_exchange`` still carries the
        # recognized suffix name. The legacy bare-code classifier would
        # otherwise silently flip the token into a US stock (blocking
        # review OR-COR-e21e9de5). Surface as ``unsupported`` with the
        # offending suffix so callers can show the user *which* foreign
        # market they typed and why we're rejecting it.
        from .stock_code_utils import _split_explicit_exchange as _split_for_foreign
        raw_upper = raw.upper()
        explicit_parts = _split_for_foreign(raw_upper)
        if explicit_parts is not None:
            suffix_exchange, base_candidate, _ = explicit_parts
            return AnalysisTarget(
                raw_input=raw_input,
                asset_type=ParseStatus.UNSUPPORTED,
                canonical_id=raw,
                display_code=raw,
                exchange=suffix_exchange,
                unsupported_reason=(
                    f"explicit foreign exchange suffix {suffix_exchange!r} "
                    f"rejects base {base_candidate!r}"
                ),
            )
    elif norm_code and norm_exchange == "":
        # ``_normalize_code_and_exchange`` upper-cases the token (``shop`` →
        # ``SHOP``, ``usBRK`` → ``USBRK``). For mixed-case prefix inputs such
        # as ``usBRK`` / ``UsBRK`` / ``uSBRK`` (case-insensitive ``us``
        # prefix + uppercase base, per Phase 1 contract from issue #2063,
        # maintainer clarification 2026-08-01) the normalizer's
        # ``base.isdigit()`` guard in ``_split_explicit_exchange`` prevents
        # ``us`` from being recognised as an exchange prefix, so we restore
        # the ``us``-prefix split here. Tokens with a lowercase base were
        # already rejected by the early-return guard above. An all-uppercase
        # token ≤5 letters (``USFD``/``USM``) is a bare US ticker and is
        # short-circuited by ``_split_prefix`` before reaching this branch
        # (so we do NOT touch it here); an all-uppercase token >5 letters
        # (``USAAPL``) flows into this branch and is split as an explicit
        # ``us`` prefix.
        #
        # PR #2129 round-5 follow-up (OpenReview Bot OR-COR-0e285b84,
        # 2026-08-01): a mixed-case ``us`` prefix paired with a *dotted*
        # uppercase US base such as ``usBRK.B`` / ``usABC.US`` was previously
        # filtered out by the ``raw.isalpha()`` gate below — the dotted base
        # is not all-alpha. After uppercasing it became ``USBRK.B`` /
        # ``USABC.US``, which ``_split_prefix`` short-circuits as a bare
        # dotted US ticker (matches ``_US_TICKER_SHAPE_RE``), silently
        # swallowing the user-supplied ``us`` prefix and producing a
        # different canonical id. We extend the eligible form to the same
        # ``_US_TICKER_SHAPE_RE`` shape the upfront guard accepts, while
        # keeping the bare-short-circuit exclusion (`raw.isupper() and
        # len(raw) <= 5` — bare all-upper USFD/USM) so as not to overrun
        # `_split_prefix`'s bare path. The dotted branch and the existing
        # all-alpha branch are siblings of the same ``us``-prefix recovery
        # rule, and together they mirror the shape gate at lines 566-585.
        if (
            len(raw) > 2
            and raw[:2].lower() == "us"
            # Only recover an explicit ``us`` prefix when the first two
            # characters are NOT both uppercase — that mixed-case shape is
            # the user's signal that ``us`` is a prefix, not the leading
            # letters of a bare US ticker (``SHOP.US`` / ``HKD.US`` /
            # ``USFD.US`` / ``BJRI.US``). A bare dotted all-uppercase US
            # ticker must keep flowing through ``_split_prefix``'s bare
            # short-circuit, so we exclude it here.
            and not raw[:2].isupper()
            and _US_TICKER_SHAPE_RE.match(raw[2:])
        ):
            bare_from_us = raw[2:]
            # Strip the explicit prefix; the dot-suffixed base survives
            # verbatim (preserves ``BRK.B`` / ``ABC.US`` rather than
            # collapsing `.`).
            restored = f"us{bare_from_us}"
            raw = restored
        else:
            raw = norm_code

    prefix, bare = _split_prefix(raw)

    # Bare codes are classified by shape; prefixed codes keep the exchange the
    # user supplied.
    exchange, asset_type = _classify_bare_code(bare) if prefix is None else (
        _EXCHANGE_PREFIX_TO_CODE.get(prefix, "UNKNOWN"),
        ParseStatus.STOCK,
    )
    if asset_type == ParseStatus.UNSUPPORTED:
        return AnalysisTarget(
            raw_input=raw_input,
            asset_type=ParseStatus.UNSUPPORTED,
            canonical_id=bare.lower(),
            display_code=raw,
            exchange=exchange,
            unsupported_reason="unrecognized code shape",
            normalized_prefix=prefix,
            normalized_code=bare,
        )

    canonical, display = _canonicalize_for_stock(prefix, bare, exchange)

    return AnalysisTarget(
        raw_input=raw_input,
        asset_type=ParseStatus.STOCK,
        canonical_id=canonical,
        display_code=display,
        exchange=exchange,
        normalized_prefix=prefix,
        normalized_code=bare,
    )


# ---------------------------------------------------------------------------
# Convenience helpers for batch parsing.
# ---------------------------------------------------------------------------
def parse_stock_list(value: str) -> List[AnalysisTarget]:
    """Parse every token in a STOCK_LIST-style string at once.

    Useful for callers that want to drive the UI directly off a parsed list
    rather than chaining :func:`split_stock_list` + :func:`parse_analysis_target`.
    """
    return [
        parse_analysis_target(token)
        for token in split_stock_list(value)
    ]
