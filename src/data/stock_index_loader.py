# -*- coding: utf-8 -*-
"""Loader and validation for the generated stock autocomplete index.

The index is frozen to the bundled ``apps/dsa-web/public/stocks.index.json``
(mainland A-share removal, design Q5). The legacy remote cache path helpers
stay only so callers can still validate a cache file written by an older
version.
"""
from __future__ import annotations

import json
import logging
import math
import unicodedata
from pathlib import Path
from threading import RLock
from typing import Any, Dict, Iterable, Optional

from src.data.stock_mapping import is_meaningful_stock_name
from src.services.market_symbol_utils import get_suffix_market, suffix_base_lookup_allowed

logger = logging.getLogger(__name__)

_STOCK_INDEX_FILENAME = "stocks.index.json"
_REPO_ROOT = Path(__file__).resolve().parents[2]
DEFAULT_STOCK_INDEX_CACHE_PATH = _REPO_ROOT / "data" / "cache" / _STOCK_INDEX_FILENAME
# Mainland A-share (CN) and Beijing (BSE) rows are no longer part of the index.
SUPPORTED_STOCK_INDEX_MARKETS = {"HK", "US", "JP", "KR"}


def get_remote_stock_index_cache_path() -> Path:
    """Return the canonical on-disk cache path for remote stock index data."""
    return DEFAULT_STOCK_INDEX_CACHE_PATH


def validate_stock_index_payload(
    payload: Any,
    *,
    min_items: int = 100,
) -> list[list[Any]]:
    """Validate the compressed ``stocks.index.json`` wire format."""
    if not isinstance(payload, list):
        raise ValueError("stock index payload must be a list")
    if len(payload) < min_items:
        raise ValueError(f"stock index payload is unexpectedly small: {len(payload)}")

    for index, item in enumerate(payload):
        if not isinstance(item, list) or len(item) < 10:
            raise ValueError(f"stock index item {index} is not a compressed tuple")

        (
            canonical_code,
            display_code,
            name,
            _pinyin,
            _abbr,
            aliases,
            market,
            asset_type,
            active,
            popularity,
        ) = item[:10]
        if not all(isinstance(value, str) and value.strip() for value in (canonical_code, display_code, name)):
            raise ValueError(f"stock index item {index} is missing code or name")
        if not isinstance(aliases, list):
            raise ValueError(f"stock index item {index} aliases must be a list")
        if market not in SUPPORTED_STOCK_INDEX_MARKETS:
            raise ValueError(f"stock index item {index} has unsupported market: {market!r}")
        if asset_type not in {"stock", "index", "etf"}:
            raise ValueError(f"stock index item {index} has unsupported asset type: {asset_type!r}")
        if not isinstance(active, bool):
            raise ValueError(f"stock index item {index} active flag must be boolean")
        if (
            isinstance(popularity, bool)
            or not isinstance(popularity, (int, float))
            or not math.isfinite(float(popularity))
        ):
            raise ValueError(f"stock index item {index} popularity must be a finite number")

    return payload


def is_valid_remote_stock_index_file(cache_path: Path = DEFAULT_STOCK_INDEX_CACHE_PATH) -> bool:
    """Return whether a cached remote stock-index file is still usable."""
    try:
        payload = json.loads(cache_path.read_text(encoding="utf-8"))
        validate_stock_index_payload(payload)
        return True
    except FileNotFoundError:
        return False
    except (OSError, json.JSONDecodeError, ValueError, TypeError) as exc:
        logger.warning("[stock-index] cached remote index is invalid: %s", exc)
        return False

_STOCK_INDEX_CACHE: Dict[str, str] | None = None
_STOCK_CODE_LOOKUP_CACHE: Dict[str, str] | None = None
_STOCK_CODE_CANDIDATES_CACHE: Dict[str, tuple[str, ...]] | None = None
_CHAT_STOCK_LOOKUP_CACHE: dict | None = None
_REMOTE_INDEX_VALIDITY_CACHE: tuple[Path, float, int, bool] | None = None
_STOCK_INDEX_CACHE_LOCK = RLock()


def get_stock_index_candidate_paths() -> tuple[Path, ...]:
    """Return the supported locations for the generated stock index.

    The index is frozen to the bundled file (plus the legacy ``static`` copy);
    the remote-update cache under ``data/cache`` is no longer a candidate.
    """
    return (
        _REPO_ROOT / "apps" / "dsa-web" / "public" / _STOCK_INDEX_FILENAME,
        _REPO_ROOT / "static" / _STOCK_INDEX_FILENAME,
    )


def _same_path(left: Path, right: Path) -> bool:
    return left == right or left.resolve() == right.resolve()


def _add_lookup_key(keys: set[str], value: str) -> None:
    candidate = str(value or "").strip()
    if not candidate:
        return
    keys.add(candidate)
    keys.add(candidate.upper())


def _build_lookup_keys(canonical_code: str, display_code: str) -> Iterable[str]:
    keys: set[str] = set()
    _add_lookup_key(keys, canonical_code)
    _add_lookup_key(keys, display_code)

    canonical_upper = str(canonical_code or "").strip().upper()
    display_upper = str(display_code or "").strip().upper()

    if "." in canonical_upper:
        base, suffix = canonical_upper.rsplit(".", 1)
        if suffix == "HK" and base.isdigit() and 1 <= len(base) <= 5:
            digits = base.zfill(5)
            _add_lookup_key(keys, digits)
            _add_lookup_key(keys, f"HK{digits}")

    for candidate in (canonical_upper, display_upper):
        if candidate.startswith("HK"):
            digits = candidate[2:]
            if digits.isdigit() and 1 <= len(digits) <= 5:
                digits = digits.zfill(5)
                _add_lookup_key(keys, digits)
                _add_lookup_key(keys, f"HK{digits}")

    return keys


def _load_stock_index_payload(index_path: Path) -> list:
    with index_path.open("r", encoding="utf-8") as fh:
        raw_items = json.load(fh)

    if not isinstance(raw_items, list):
        raise ValueError(
            f"Unexpected {_STOCK_INDEX_FILENAME} payload type: {type(raw_items).__name__}"
        )
    return raw_items


def _build_stock_name_map(raw_items: list) -> Dict[str, str]:
    stock_name_map: Dict[str, str] = {}
    for item in raw_items:
        if not isinstance(item, list) or len(item) < 3:
            continue

        canonical_code, display_code, name_zh = item[0], item[1], item[2]
        if not is_meaningful_stock_name(name_zh, str(display_code or canonical_code or "")):
            continue

        for key in _build_lookup_keys(str(canonical_code or ""), str(display_code or "")):
            stock_name_map[key] = str(name_zh).strip()

    return stock_name_map


def _add_code_lookup(
    lookup: dict[str, set[str]],
    key: str,
    canonical_code: str,
) -> None:
    candidate = str(key or "").strip().upper()
    canonical = str(canonical_code or "").strip()
    if not candidate or not canonical:
        return
    lookup.setdefault(candidate, set()).add(canonical)


def _is_jp_kr_index_code(code: str) -> bool:
    """Return True for index-backed JP/KR suffix symbols eligible for lookup."""
    return get_suffix_market(code) in {"jp", "kr"}


def _build_stock_code_candidates(raw_items: list) -> dict[str, set[str]]:
    candidates: dict[str, set[str]] = {}

    for item in raw_items:
        if not isinstance(item, list) or len(item) < 2:
            continue

        canonical_code = str(item[0] or "").strip().upper()
        display_code = str(item[1] or "").strip().upper()
        if not canonical_code:
            continue
        if len(item) > 8 and item[8] is False:
            continue

        indexed_market = (
            str(item[6] or "").strip().lower()
            if len(item) > 6
            else ""
        )
        if indexed_market not in {"hk", "jp", "kr"}:
            indexed_market = get_suffix_market(canonical_code) or ""
        if indexed_market not in {"hk", "jp", "kr"}:
            continue

        if indexed_market in {"jp", "kr"}:
            _add_code_lookup(candidates, canonical_code, canonical_code)
            _add_code_lookup(candidates, display_code, canonical_code)
            if "." in canonical_code and suffix_base_lookup_allowed(canonical_code):
                base, _suffix = canonical_code.rsplit(".", 1)
                if base.isdigit():
                    _add_code_lookup(candidates, base, canonical_code)
        elif indexed_market == "hk":
            base = canonical_code.removesuffix(".HK")
            if base.isdigit():
                _add_code_lookup(candidates, base.lstrip("0") or "0", canonical_code)

    return candidates


def _load_stock_index_file(index_path: Path) -> Dict[str, str]:
    return _build_stock_name_map(_load_stock_index_payload(index_path))


def _load_remote_stock_index_file(index_path: Path) -> Dict[str, str]:
    raw_items = _load_stock_index_payload(index_path)
    validate_stock_index_payload(raw_items)
    return _build_stock_name_map(raw_items)


def _get_stock_index_signature(index_path: Path) -> tuple[float, int] | None:
    try:
        stat_result = index_path.stat()
    except OSError as exc:
        logger.debug("[股票名称] 读取股票索引元数据失败 %s: %s", index_path, exc)
        return None
    if not index_path.is_file():
        return None
    return stat_result.st_mtime, stat_result.st_size


def _get_fresh_stock_index_candidates(
    candidate_paths: Iterable[Path],
    remote_cache_path: Path,
) -> tuple[Path, ...]:
    paths = tuple(candidate_paths)
    candidates: list[tuple[tuple[float, int], Path]] = []

    for position, candidate_path in enumerate(paths):
        signature = _get_stock_index_signature(candidate_path)
        if signature is None:
            continue

        mtime, _size = signature
        tie_breaker = 0 if _same_path(candidate_path, remote_cache_path) else len(paths) - position
        candidates.append(((mtime, tie_breaker), candidate_path))

    return tuple(path for _sort_key, path in sorted(candidates, reverse=True))


def _is_remote_stock_index_cache_usable(
    index_path: Path,
    remote_cache_path: Path,
    signature: tuple[float, int],
) -> bool:
    global _REMOTE_INDEX_VALIDITY_CACHE

    if not _same_path(index_path, remote_cache_path):
        return True

    mtime, size = signature
    cached = _REMOTE_INDEX_VALIDITY_CACHE
    if cached is not None and cached[:3] == (index_path, mtime, size):
        return cached[3]

    is_valid = is_valid_remote_stock_index_file(index_path)
    _REMOTE_INDEX_VALIDITY_CACHE = (index_path, mtime, size, is_valid)
    return is_valid


def find_existing_stock_index_path(
    candidate_paths: Optional[Iterable[Path]] = None,
    *,
    remote_cache_path: Optional[Path] = None,
) -> Path | None:
    """Return the newest usable stock index across remote and bundled candidates."""
    paths = tuple(candidate_paths) if candidate_paths is not None else get_stock_index_candidate_paths()
    remote_path = remote_cache_path or get_remote_stock_index_cache_path()

    for candidate_path in _get_fresh_stock_index_candidates(paths, remote_path):
        signature = _get_stock_index_signature(candidate_path)
        if signature is None:
            continue
        if not _is_remote_stock_index_cache_usable(candidate_path, remote_path, signature):
            continue

        return candidate_path

    return None


def get_stock_name_index_map() -> Dict[str, str]:
    """Lazily load and cache the generated stock-name index."""
    global _STOCK_INDEX_CACHE

    if _STOCK_INDEX_CACHE is not None:
        return _STOCK_INDEX_CACHE

    with _STOCK_INDEX_CACHE_LOCK:
        if _STOCK_INDEX_CACHE is not None:
            return _STOCK_INDEX_CACHE

        remote_path = get_remote_stock_index_cache_path()
        for index_path in _get_fresh_stock_index_candidates(get_stock_index_candidate_paths(), remote_path):
            try:
                if _same_path(index_path, remote_path):
                    _STOCK_INDEX_CACHE = _load_remote_stock_index_file(index_path)
                else:
                    _STOCK_INDEX_CACHE = _load_stock_index_file(index_path)
                logger.debug(
                    "[股票名称] 已加载前端股票索引映射: %s (%d 条)",
                    index_path,
                    len(_STOCK_INDEX_CACHE),
                )
                return _STOCK_INDEX_CACHE
            except (OSError, TypeError, ValueError) as exc:
                logger.debug("[股票名称] 读取股票索引失败 %s: %s", index_path, exc)

        _STOCK_INDEX_CACHE = {}
        return _STOCK_INDEX_CACHE


def get_index_stock_name(stock_code: str) -> str | None:
    """Resolve a stock name from the generated frontend stock index."""
    code = str(stock_code or "").strip()
    if not code:
        return None

    stock_name_map = get_stock_name_index_map()
    for key in _build_lookup_keys(code, code):
        name = stock_name_map.get(key)
        if is_meaningful_stock_name(name, code):
            return name

    return None


def resolve_index_stock_code(query: str) -> str | None:
    """Resolve an input code against the stock index pool.

    Exact canonical/display-code matches win first. Bare JP/KR base-code matches
    are accepted only when unambiguous, so ``005930`` can resolve to
    ``005930.KS`` when that is the only indexed match.
    """
    code = str(query or "").strip().upper()
    if not code:
        return None

    candidates = resolve_index_stock_code_candidates(code)
    if len(candidates) != 1:
        return None
    candidate = candidates[0]
    return candidate if _is_jp_kr_index_code(candidate) else None


def resolve_index_stock_code_candidates(query: str) -> tuple[str, ...]:
    """Return active indexed identities sharing one supported code alias."""
    code = str(query or "").strip().upper()
    if not code:
        return ()
    return get_stock_code_candidates_map().get(code, ())


def get_stock_code_candidates_map() -> Dict[str, tuple[str, ...]]:
    """Lazily load all indexed identities needed to detect bare-code ambiguity."""
    global _STOCK_CODE_CANDIDATES_CACHE

    if _STOCK_CODE_CANDIDATES_CACHE is not None:
        return _STOCK_CODE_CANDIDATES_CACHE

    with _STOCK_INDEX_CACHE_LOCK:
        if _STOCK_CODE_CANDIDATES_CACHE is not None:
            return _STOCK_CODE_CANDIDATES_CACHE

        merged_candidates: dict[str, set[str]] = {}
        remote_path = get_remote_stock_index_cache_path()
        for index_path in _get_fresh_stock_index_candidates(
            get_stock_index_candidate_paths(),
            remote_path,
        ):
            try:
                raw_items = _load_stock_index_payload(index_path)
                if _same_path(index_path, remote_path):
                    validate_stock_index_payload(raw_items)
                for key, values in _build_stock_code_candidates(raw_items).items():
                    merged_candidates.setdefault(key, set()).update(values)
            except (OSError, TypeError, ValueError) as exc:
                logger.debug(
                    "[股票索引] 解析代码候选失败 %s: %s",
                    index_path,
                    exc,
                )

        _STOCK_CODE_CANDIDATES_CACHE = {
            key: tuple(sorted(values))
            for key, values in merged_candidates.items()
        }
        return _STOCK_CODE_CANDIDATES_CACHE


def get_stock_code_index_map() -> Dict[str, str]:
    """Lazily load and cache generated stock-code lookup entries."""
    global _STOCK_CODE_LOOKUP_CACHE

    if _STOCK_CODE_LOOKUP_CACHE is not None:
        return _STOCK_CODE_LOOKUP_CACHE

    with _STOCK_INDEX_CACHE_LOCK:
        if _STOCK_CODE_LOOKUP_CACHE is not None:
            return _STOCK_CODE_LOOKUP_CACHE

        merged_lookup = {
            key: values[0]
            for key, values in get_stock_code_candidates_map().items()
            if len(values) == 1 and _is_jp_kr_index_code(values[0])
        }

        _STOCK_CODE_LOOKUP_CACHE = merged_lookup
        return _STOCK_CODE_LOOKUP_CACHE


def _load_chat_stock_payload() -> list:
    """Return the freshest stock-index payload that passes wire validation."""
    remote_path = get_remote_stock_index_cache_path()
    for index_path in _get_fresh_stock_index_candidates(get_stock_index_candidate_paths(), remote_path):
        try:
            raw_items = _load_stock_index_payload(index_path)
            if _same_path(index_path, remote_path):
                validate_stock_index_payload(raw_items)
            else:
                validate_stock_index_payload(raw_items, min_items=0)
            return raw_items
        except (OSError, TypeError, ValueError) as exc:
            logger.debug("[股票索引] 解析股票索引失败 %s: %s", index_path, exc)
    logger.warning("[股票索引] 所有股票索引候选均失败，Chat 名称查找为空")
    return []


def get_chat_stock_lookup() -> dict:
    """Read-only name/code lookup over the selected, validated payload."""
    global _CHAT_STOCK_LOOKUP_CACHE
    from src.services.stock_code_utils import is_code_like

    with _STOCK_INDEX_CACHE_LOCK:
        if _CHAT_STOCK_LOOKUP_CACHE is not None:
            return _CHAT_STOCK_LOOKUP_CACHE
        names: dict[str, set[tuple[str, str, str]]] = {}
        codes: dict[str, set[tuple[str, str, str]]] = {}
        for row in _load_chat_stock_payload():
            if len(row) < 10 or row[8] is not True:
                continue
            code, name = str(row[0]).strip(), str(row[2]).strip()
            if not is_meaningful_stock_name(name, code):
                continue
            identity = (code, name, "index" if row[7] == "index" else "stock")
            aliases = [alias for alias in row[5] if isinstance(alias, str)]
            # Search aliases are not universally name aliases. Code-shaped
            # aliases must not introduce a second name-confirmation route.
            for label in [name] + [alias for alias in aliases if not is_code_like(alias)]:
                key = unicodedata.normalize("NFKC", label).strip().casefold()
                if key:
                    names.setdefault(key, set()).add(identity)
            for key in _build_lookup_keys(code, str(row[1])):
                codes.setdefault(key.upper(), set()).add(identity)
        _CHAT_STOCK_LOOKUP_CACHE = {
            "names": {key: tuple(sorted(values)) for key, values in names.items()},
            "codes": {key: tuple(sorted(values)) for key, values in codes.items()},
        }
        return _CHAT_STOCK_LOOKUP_CACHE


def clear_stock_index_cache() -> None:
    """Clear the in-process stock index lookup cache."""
    global _REMOTE_INDEX_VALIDITY_CACHE
    global _STOCK_CODE_CANDIDATES_CACHE, _STOCK_CODE_LOOKUP_CACHE, _STOCK_INDEX_CACHE
    global _CHAT_STOCK_LOOKUP_CACHE
    with _STOCK_INDEX_CACHE_LOCK:
        _STOCK_INDEX_CACHE = None
        _STOCK_CODE_LOOKUP_CACHE = None
        _STOCK_CODE_CANDIDATES_CACHE = None
        _CHAT_STOCK_LOOKUP_CACHE = None
        _REMOTE_INDEX_VALIDITY_CACHE = None


def _clear_stock_index_cache_for_tests() -> None:
    clear_stock_index_cache()
