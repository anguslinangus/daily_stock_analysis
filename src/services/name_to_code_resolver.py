# -*- coding: utf-8 -*-
"""
===================================
名称到代码解析引擎
===================================

将股票名称解析为代码：全局 ``stockDB`` 上的精确匹配 +
混合匹配（子串/拼音/模糊）。
"""

from __future__ import annotations

import difflib
import logging
import re
import threading
import unicodedata
from dataclasses import dataclass
from typing import Dict, List, Optional, Set, Tuple

from src.data.stock_mapping import STOCK_NAME_MAP
from src.services.stock_code_utils import is_code_like, normalize_code

logger = logging.getLogger(__name__)

# stockDB 读写锁：意图解析在 asyncio.to_thread 工作线程中并发执行，
# 读路径持锁迭代 stockDB，保持与历史调用方的锁契约。RLock 允许嵌套获取。
_db_lock = threading.RLock()


def _contains_cjk(text: str) -> bool:
    """当文本包含中日韩(CJK)字符时返回 True。"""
    return any("\u3400" <= ch <= "\u9fff" for ch in text)


def _normalize_stock_name(name: str) -> str:
    """股票名称的统一归一：NFKC 宽度归一（全角字母/数字 → 半角）+ 去除全部
    空白。

    分词管道对用户输入做同样的 NFKC（web_intent_tokenizer._preprocess_text
    的工作副本），库内名称若保留源数据拼写（全角字母、内嵌空格），窗口/
    片段与归一后的输入永远不相等——不仅全名精确匹配落空，还会被更短的库
    内名误切出错误实体。输入侧与库侧必须同源同变换：本地映射初值与全部
    查询口共用本函数。展示名随之统一为归一拼写
    （与 token 层"单一代码身份"原则一致）。
    """
    return "".join(unicodedata.normalize("NFKC", name).split())


def _is_code_like(s: str) -> bool:
    """共享的“形似代码”检查的向后兼容包装。"""
    return is_code_like(s)


def _normalize_code(raw: str) -> Optional[str]:
    """共享代码规范化的向后兼容包装。"""
    return normalize_code(raw)


def _build_reverse_map_no_duplicates(
    code_to_name: Dict[str, str],
) -> Dict[str, str]:
    """
    构建 name -> code 映射。若一个名称映射到多个代码（有歧义），则将其排除。
    """
    name_to_codes: Dict[str, Set[str]] = {}
    for code, name in code_to_name.items():
        if not name or not code:
            continue
        name = name.strip()
        if name not in name_to_codes:
            name_to_codes[name] = set()
        name_to_codes[name].add(code)
    # Only include names with exactly one code
    return {name: next(iter(codes)) for name, codes in name_to_codes.items() if len(codes) == 1}


def _build_local_name_indexes(code_to_name: Dict[str, str]) -> Tuple[Dict[str, str], Set[str]]:
    """
    Build cached local lookup structures:
    - unique name -> code
    - ambiguous names that should fail fast
    """
    name_to_codes: Dict[str, Set[str]] = {}
    for code, name in code_to_name.items():
        if not name or not code:
            continue
        normalized_name = _normalize_stock_name(name)
        if not normalized_name:
            continue
        name_to_codes.setdefault(normalized_name, set()).add(code)

    unique_names = {
        name: next(iter(codes))
        for name, codes in name_to_codes.items()
        if len(codes) == 1
    }
    ambiguous_names = {
        name
        for name, codes in name_to_codes.items()
        if len(codes) > 1
    }
    return unique_names, ambiguous_names


_LOCAL_REVERSE_MAP, _LOCAL_AMBIGUOUS_NAMES = _build_local_name_indexes(STOCK_NAME_MAP)


# =========================================================================
# Stock — immutable code/name/market value object
# =========================================================================


@dataclass(frozen=True)
class Stock:
    """股票条目：code / name / market（"hk" | "us"）。"""

    code: str
    name: str = ""
    market: str = ""


# =========================================================================
# stockDB — 全局 code->name 数据库（本地精选港股/美股名称表）
# =========================================================================


stockDB: Dict[str, str] = {
    # 初值即归一（与输入侧 NFKC 同变换）：源数据的全角拼写/内嵌空白
    # 不带入库内视图
    code: _normalize_stock_name(name) for code, name in STOCK_NAME_MAP.items()
}

# 证券改名后的旧名称别名（code -> {旧名}）。本地精选库目前没有别名来源，
# 保留结构供名称匹配与意图分词共用同一口径。
stockAliases: Dict[str, Set[str]] = {}

_MARKET_ORDER: Dict[str, int] = {"hk": 0, "us": 1}


# =========================================================================
# 名称/拼音缓存 —— 以 (database 对象, len) 为键：对数据库的任何插入或
# 删除都会自动使其失效，无需手动重置。
# =========================================================================


_names_cache: List = [None, None, None]  # [database, len(database), names]
_pinyin_cache: List = [None, None]  # [names, pinyins]


def _database_names(database: Dict[str, str]) -> List[str]:
    """*database* 中去重、保持顺序的名称列表（带缓存）。

    除了 canonical（规范）名称，还会包含 stockDB 的旧名称别名；这样旧名称也能参与
    精确、子串、拼音和模糊匹配。
    """
    with _db_lock:
        if _names_cache[0] is database and _names_cache[1] == len(database):
            return _names_cache[2]
        names = list(dict.fromkeys(database.values()))
        if database is stockDB:
            for aliases in stockAliases.values():
                for alias in aliases:
                    if alias not in names:
                        names.append(alias)
        _names_cache[:] = [database, len(database), names]
        return names


def _database_pinyins(
    database: Dict[str, str], names: Optional[List[str]] = None
) -> List[str]:
    """与 *names* 对齐的全拼小写拼音列表（带缓存）。

    传入外层快照时按快照构建，保证与调用方本地 names 同源同序，
    避免并发合并期间两次取列表导致 zip 错位配对。
    """
    if names is None:
        names = _database_names(database)
    with _db_lock:
        if _pinyin_cache[0] is not names:
            try:
                from pypinyin import lazy_pinyin

                pinyins = ["".join(lazy_pinyin(name)).lower() for name in names]
            except Exception:
                pinyins = [""] * len(names)
            _pinyin_cache[:] = [names, pinyins]
        return _pinyin_cache[1]


# =========================================================================
# 名称匹配辅助函数
# =========================================================================


def _exact_names(fragment: str, database: Dict[str, str]) -> List[str]:
    """返回 database 名称中与 *fragment* 不区分大小写精确匹配的结果。"""
    fragment_lower = fragment.lower()
    return [name for name in _database_names(database) if name.lower() == fragment_lower]


def _is_single_char_typo(input_name: str, candidate_name: str) -> bool:
    """当两个名称仅有一个字符位不同时返回 True。"""
    if not input_name or not candidate_name:
        return False
    if len(input_name) != len(candidate_name):
        return False
    # Keep typo fallback conservative: only for names with enough signal.
    if len(input_name) < 3:
        return False
    diff = sum(1 for a, b in zip(input_name, candidate_name) if a != b)
    return diff == 1


# 拼音子串匹配的最短长度：拼音字母是逐音节的高频粒子，过短片段（o/k/ai/ma）
# 会命中大量无关名称的拼音子串，把普通英文输入误解析成股票。
_MIN_PINYIN_FRAGMENT_LEN = 5


def _fix_name(fragment: str, database: Dict[str, str]) -> List[str]:
    """通过混合匹配将名称片段解析为完整股票名称。

    策略链（按顺序）：
    1. 精确匹配（不区分大小写）
    2. 子串匹配（不区分大小写；片段含 >= 2 个 CJK 字符，如 茅台 -> 贵州茅台）
    3. 拼音子串匹配（如 "maotai" ⊂ "guizhoumaotai"）
    4. difflib 模糊匹配（cutoff 0.8，另加 0.7 的保守单字符错别字回退，
       如 贵州茅苔 -> 贵州茅台）
    """
    if not fragment:
        return []
    fragment_lower = fragment.lower()
    names = _database_names(database)

    # 1. Exact match
    exact = [name for name in names if name.lower() == fragment_lower]
    if exact:
        return exact

    # 2. Substring match
    if sum(1 for ch in fragment if "\u3400" <= ch <= "\u9fff") >= 2:
        matches = [name for name in names if fragment_lower in name.lower()]
        if matches:
            return matches

    # 3. Pinyin substring match — 仅对纯 ASCII 片段生效
    # （设计场景是英文拼音输入："maotai" ⊂ "guizhoumaotai"）。CJK 片段
    # 转拼音后粒度失控：实义字 + 助词（"阿里的" → "alide"）恰好 5 字母
    # 过最短长度闸门，与不相干全名（"alide" ⊂ "zhongdalide" 中大力德）
    # 发生子串碰撞；且 CJK 的合法场景已被其余三层覆盖（精确/子串/difflib）
    if _contains_cjk(fragment):
        fragment_pinyin = ""
    else:
        try:
            from pypinyin import lazy_pinyin

            fragment_pinyin = "".join(lazy_pinyin(fragment)).lower()
        except Exception:
            fragment_pinyin = ""
    if len(fragment_pinyin) >= _MIN_PINYIN_FRAGMENT_LEN:
        matches = [
            name
            for name, pinyin in zip(names, _database_pinyins(database, names))
            if fragment_pinyin in pinyin
        ]
        if matches:
            return matches

    # 4. Fuzzy match
    if len(fragment) > 2:
        matches = difflib.get_close_matches(fragment, names, n=5, cutoff=0.8)
        if matches:
            return matches
        typo_matches = difflib.get_close_matches(fragment, names, n=5, cutoff=0.7)
        matches = [m for m in typo_matches if _is_single_char_typo(fragment, m)]
        if matches:
            return matches

    return []


def _infer_code_market(code: str) -> Optional[str]:
    """根据代码格式推断市场：5 位数字→"hk"，字母→"us"；其余（含陆股 6 位）→None。"""
    c = code.strip()
    if c.isdigit():
        return "hk" if len(c) == 5 else None
    return "us" if re.fullmatch(r"[A-Z]{1,5}(\.[A-Z])?", c) else None


def _find_codes_for_name(name: str, database: Dict[str, str]) -> List[Tuple[str, str]]:
    """查找 *database* 中映射到 *name* 的所有 (code, market) 组合。"""
    results: List[Tuple[str, str]] = []
    # 持锁迭代：与并发读路径共用同一把锁
    with _db_lock:
        for code, mapped_name in database.items():
            if mapped_name == name or (
                database is stockDB and name in stockAliases.get(code, set())
            ):
                market = _infer_code_market(code)
                if market:
                    results.append((code, market))
    return results


# =========================================================================
# 公开 API
# =========================================================================


def resolver_name_to_code_list(name: str) -> List[Stock]:
    """将股票名称解析为匹配的 ``Stock`` 条目（最多 5 个）。暂不解析股票代码。

    1. 在 ``stockDB`` 上做精确匹配。
    2. 在本地库上做混合匹配（精确/子串/拼音/模糊）。

    结果按 港股 → 美股 排序。

    示例：
        "阿里巴巴" → [Stock("09988", "阿里巴巴", "hk"), Stock("BABA", "阿里巴巴", "us")]
        "你好世界"  → []
    """
    if not name or not isinstance(name, str):
        return []
    # 查询输入与入库同源归一：源形态（全角拼写/内嵌空格）与常规拼写同样可解析
    s = _normalize_stock_name(name)
    # 单字符不可能是股票名（最短 2 字），短路避免全名表扫描
    if len(s) < 2:
        return []

    full_names = _exact_names(s, stockDB)
    if not full_names:
        full_names = _fix_name(s, stockDB)
    if not full_names:
        return []

    stocks: List[Stock] = []
    seen: Set[str] = set()
    for full_name in full_names:
        for code, market in _find_codes_for_name(full_name, stockDB):
            if code not in seen:
                seen.add(code)
                stocks.append(Stock(code=code, name=stockDB.get(code, full_name), market=market))

    stocks.sort(key=lambda r: _MARKET_ORDER.get(r.market, 99))
    return stocks[:5]


def US_stock_code_match(segment: str) -> List[Stock]:
    """匹配美股代码：1~5 个英文字母的 ticker，仅本地库存在该代码时才返回。

    避免把普通英文单词（hello/open/...）误判为股票代码。
    """
    if not isinstance(segment, str) or not segment.isascii() or not segment.isalpha():
        return []
    if not 1 <= len(segment) <= 5:
        return []
    upper = segment.upper()
    name = stockDB.get(upper, "")
    return [Stock(code=upper, name=name, market="us")] if name else []


def lookup_stock_by_code(code: str) -> Optional[Stock]:
    """按规范化代码查库，返回完整 (code/name/market) 三元组；查不到返回 None。

    格式合法不等于存在：stockDB 未命中即 None，绝不虚构（LLM 幻觉/过期
    代码不得直接注入 stocks）。本地库港股键为裸 5 位（"00700"），HK 前缀
    形态（"HK00700"）自动补查去前缀裸键。
    """
    c = (code or "").strip().upper()
    if not c:
        return None
    with _db_lock:
        name = stockDB.get(c)
        if not name and c.startswith("HK"):
            name = stockDB.get(c[2:])
        if not name:
            return None
    if c.startswith("HK"):
        market = "hk"
    else:
        market = _infer_code_market(c) or ""
    return Stock(code=c, name=name, market=market)


def is_known_stock_name(name: str) -> bool:
    """判断 *name* 是否为 stockDB 中已知的股票全名（含改名别名）。

    只做本地名称表成员判定。代码键
    （如 "00700"）不算名称命中：分词管道（web_intent_tokenizer）用本
    函数保护"已识别名称 token"，代码形文本必须继续进入代码提取步骤
    重新标注，而不是被当作名称跳过。
    """
    if not isinstance(name, str):
        return False
    s = _normalize_stock_name(name)
    if not s:
        return False
    return s in _database_names(stockDB)


def resolve_name_to_code(name: str) -> Optional[str]:
    """
    Resolve stock name to code.

    Strategy (in order):
    1. If input looks like a code (5-6 digits or 1-5 letters), return it normalized.
    2. Local STOCK_NAME_MAP reverse (exclude ambiguous names).
    3. Pinyin match against local names.
    4. Fuzzy match (difflib).
    5. Return None.

    Args:
        name: Stock name or code string.

    Returns:
        Resolved stock code, or None if ambiguous/failed.
    """
    if not name or not isinstance(name, str):
        return None
    s = _normalize_stock_name(name)
    if not s:
        return None

    # 1. Input looks like code
    if _is_code_like(s):
        return _normalize_code(s)

    # 2. Local reverse map (no duplicates)
    local_reverse = _LOCAL_REVERSE_MAP
    if s in local_reverse:
        return local_reverse[s]
    if s in _LOCAL_AMBIGUOUS_NAMES:
        logger.debug(f"[NameResolver] 命中本地歧义名称，快速返回 None: {s}")
        return None

    # 3. Pinyin match (exact)
    try:
        from pypinyin import lazy_pinyin

        input_pinyin = "".join(lazy_pinyin(s)).lower()
        for local_name, code in local_reverse.items():
            local_pinyin = "".join(lazy_pinyin(local_name)).lower()
            if input_pinyin == local_pinyin:
                return code
    except ImportError:
        pass
    except Exception as e:
        logger.debug(f"[NameResolver] Pinyin match failed: {e}")

    # Skip fuzzy fallback for non-CJK free text such as random Latin noise.
    # These paths are expensive and only meaningfully help Chinese stock names.
    if not _contains_cjk(s):
        logger.debug(f"[NameResolver] Skip CJK-only fallbacks for non-CJK input: {s}")
        return None

    # 4. Fuzzy match against the local name table
    all_name_to_code = dict(local_reverse)
    # Skip fuzzy matching for very short inputs (<=2 chars) to avoid false positives,
    # e.g. '中国' matching arbitrary company names.
    # Use a higher cutoff (0.8) to reduce mis-hits on longer inputs as well.
    if len(s) > 2:
        names = list(all_name_to_code.keys())
        matches = difflib.get_close_matches(s, names, n=1, cutoff=0.8)
        if matches:
            logger.debug(f"[NameResolver] 命中模糊匹配: input={s}, matched={matches[0]}")
            return all_name_to_code[matches[0]]

        # Conservative fallback for one-character typo in medium/long names.
        # This keeps the strict default threshold while fixing obvious misspellings
        # such as "腾讯空股" -> "腾讯控股".
        typo_matches = difflib.get_close_matches(s, names, n=1, cutoff=0.7)
        if typo_matches and _is_single_char_typo(s, typo_matches[0]):
            logger.debug(f"[NameResolver] 命中单字误写兜底: input={s}, matched={typo_matches[0]}")
            return all_name_to_code[typo_matches[0]]

    logger.debug(f"[NameResolver] 解析失败: {s}")
    return None
