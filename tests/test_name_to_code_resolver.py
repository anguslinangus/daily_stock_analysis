# -*- coding: utf-8 -*-
"""Tests for name_to_code_resolver.

Covers:
- Local mapping (STOCK_NAME_MAP reverse)
- Code format boundary (_is_code_like, _normalize_code)
- Pinyin match (when pypinyin available)
- Fuzzy match (difflib)
- Ambiguous names return None
- Stock dataclass / resolver_name_to_code_list / US_stock_code_match
- AkShare name table removal
"""


import pytest

from src.data.stock_mapping import STOCK_NAME_MAP
from src.services import name_to_code_resolver as ntc
from src.services.name_to_code_resolver import (
    Stock,
    resolve_name_to_code,
    resolver_name_to_code_list,
    US_stock_code_match,
    _is_code_like,
    _normalize_code,
    _build_reverse_map_no_duplicates,
)


@pytest.fixture()
def clean_db(request):
    """Isolate the global stockDB/caches."""
    yield
    # 恢复用归一后的本地映射（与模块初值同构，见 _normalize_stock_name）
    ntc.stockDB.clear()
    ntc.stockDB.update(
        {c: ntc._normalize_stock_name(n) for c, n in STOCK_NAME_MAP.items()}
    )
    ntc._names_cache[:] = [None, None, None]
    ntc._pinyin_cache[:] = [None, None]
    ntc.stockAliases.clear()


# ---------------------------------------------------------------------------
# _is_code_like
# ---------------------------------------------------------------------------

class TestIsCodeLike:
    def test_a_share_5_digits(self):
        assert _is_code_like("60051") is True
        assert _is_code_like("600519") is True

    def test_a_share_6_digits(self):
        assert _is_code_like("300750") is True

    def test_bse_with_exchange_hint(self):
        assert _is_code_like("920493.BJ") is True
        assert _is_code_like("BJ920493") is True

    def test_bj_exchange_hint_rejects_non_bse_code(self):
        assert _is_code_like("600519.BJ") is False
        assert _is_code_like("BJ600519") is False

    def test_hk_5_digits(self):
        assert _is_code_like("00700") is True

    def test_us_stock_letters(self):
        assert _is_code_like("AAPL") is True
        assert _is_code_like("TSLA") is True
        assert _is_code_like("BRK.B") is True

    def test_rejects_non_code(self):
        assert _is_code_like("贵州茅台") is False
        assert _is_code_like("1234") is False  # too short
        assert _is_code_like("1234567") is False  # too long
        assert _is_code_like("") is False
        assert _is_code_like("   ") is False


# ---------------------------------------------------------------------------
# _normalize_code
# ---------------------------------------------------------------------------

class TestNormalizeCode:
    def test_preserves_valid_a_share(self):
        assert _normalize_code("600519") == "600519"
        assert _normalize_code("  600519  ") == "600519"

    def test_strips_suffix(self):
        assert _normalize_code("600519.SH") == "600519"
        assert _normalize_code("000001.SZ") == "000001"
        assert _normalize_code("920493.BJ") == "920493"

    def test_strips_bse_prefix(self):
        assert _normalize_code("BJ920493") == "920493"

    def test_bj_exchange_hint_rejects_non_bse_code(self):
        assert _normalize_code("600519.BJ") is None
        assert _normalize_code("BJ600519") is None

    def test_preserves_us_stock(self):
        assert _normalize_code("AAPL") == "AAPL"
        assert _normalize_code("brk.b") == "BRK.B"

    def test_returns_none_for_invalid(self):
        assert _normalize_code("") is None
        assert _normalize_code("1234") is None
        assert _normalize_code("贵州茅台") is None


# ---------------------------------------------------------------------------
# _build_reverse_map_no_duplicates
# ---------------------------------------------------------------------------

class TestBuildReverseMapNoDuplicates:
    def test_excludes_ambiguous_names(self):
        # "阿里巴巴" maps to both BABA and 09988
        code_to_name = {"BABA": "阿里巴巴", "09988": "阿里巴巴", "600519": "贵州茅台"}
        result = _build_reverse_map_no_duplicates(code_to_name)
        assert "阿里巴巴" not in result
        assert result.get("贵州茅台") == "600519"

    def test_includes_unique_names(self):
        code_to_name = {"600519": "贵州茅台", "00700": "腾讯控股"}
        result = _build_reverse_map_no_duplicates(code_to_name)
        assert result["贵州茅台"] == "600519"
        assert result["腾讯控股"] == "00700"


# ---------------------------------------------------------------------------
# resolve_name_to_code
# ---------------------------------------------------------------------------

class TestResolveNameToCode:
    def test_code_like_input_returned_normalized(self):
        assert resolve_name_to_code("600519") == "600519"
        assert resolve_name_to_code("600519.SH") == "600519"
        assert resolve_name_to_code("920493.BJ") == "920493"
        assert resolve_name_to_code("  AAPL  ") == "AAPL"

    def test_local_map_exact_match(self):
        assert resolve_name_to_code("苹果") == "AAPL"
        assert resolve_name_to_code("腾讯控股") == "00700"

    def test_returns_none_for_empty_or_invalid_input(self):
        assert resolve_name_to_code("") is None
        assert resolve_name_to_code("   ") is None
        assert resolve_name_to_code(None) is None  # type: ignore

    def test_ambiguous_name_returns_none(self):
        # "阿里巴巴" maps to both BABA and 09988 in STOCK_NAME_MAP
        assert resolve_name_to_code("阿里巴巴") is None

    def test_fuzzy_match_fallback(self):
        # Typo: 腾讯空股 -> should fuzzy match 腾讯控股
        result = resolve_name_to_code("腾讯空股")
        assert result == "00700"

    def test_returns_none_when_no_match(self):
        result = resolve_name_to_code("不存在的股票名称xyz")
        assert result is None

    def test_returns_none_for_non_cjk_garbage_input(self):
        result = resolve_name_to_code("aaaaaaa")
        assert result is None



# ---------------------------------------------------------------------------
# Stock dataclass
# ---------------------------------------------------------------------------

class TestStock:
    def test_fields(self):
        s = Stock(code="AAPL", name="苹果", market="us")
        assert (s.code, s.name, s.market) == ("AAPL", "苹果", "us")

    def test_value_equality(self):
        assert Stock("AAPL", "苹果", "us") == Stock("AAPL", "苹果", "us")
        assert Stock("AAPL", "苹果", "us") != Stock("00700", "腾讯控股", "hk")


# ---------------------------------------------------------------------------
# resolver_name_to_code_list
# ---------------------------------------------------------------------------

class TestResolverNameToCodeList:
    @pytest.mark.usefixtures("clean_db")
    def test_exact_match(self):
        assert resolver_name_to_code_list("腾讯控股") == [Stock("00700", "腾讯控股", "hk")]

    @pytest.mark.usefixtures("clean_db")
    def test_exact_match_cross_market_sorted(self):
        # 阿里巴巴 in STOCK_NAME_MAP: BABA (us) + 09988 (hk) → hk before us
        assert resolver_name_to_code_list("阿里巴巴") == [
            Stock("09988", "阿里巴巴", "hk"),
            Stock("BABA", "阿里巴巴", "us"),
        ]

    @pytest.mark.usefixtures("clean_db")
    def test_substring_match(self):
        assert resolver_name_to_code_list("腾讯") == [Stock("00700", "腾讯控股", "hk")]

    @pytest.mark.usefixtures("clean_db")
    def test_pinyin_substring_match(self):
        # Non-CJK input: resolved locally via pinyin
        assert resolver_name_to_code_list("tengxun") == [Stock("00700", "腾讯控股", "hk")]

    @pytest.mark.usefixtures("clean_db")
    def test_cjk_fragment_skips_pinyin_layer(self):
        # 回归：CJK 片段不得走拼音子串层。"平果"拼音 pingguo 与苹果全名
        # 拼音完全相撞，预修复会经策略 3 误命中苹果；CJK 片段的拼音粒度
        # 失控（实义字+助词转拼音后可与不相干全名碰撞，如"阿里的"→
        # "alide" ⊂ "zhongdalide" 中大力德），仅 ASCII 拼音输入走该层。
        assert resolver_name_to_code_list("平果") == []

    @pytest.mark.usefixtures("clean_db")
    def test_fuzzy_typo_match(self):
        assert resolver_name_to_code_list("腾讯空股") == [Stock("00700", "腾讯控股", "hk")]

    @pytest.mark.usefixtures("clean_db")
    def test_no_match_returns_empty(self):
        assert resolver_name_to_code_list("你好世界") == []

    @pytest.mark.usefixtures("clean_db")
    def test_invalid_input_returns_empty(self):
        assert resolver_name_to_code_list("") == []
        assert resolver_name_to_code_list(None) == []  # type: ignore
        assert resolver_name_to_code_list("腾") == []  # single char is never a name

class TestCompactLookupInputs:
    """查询侧同源压平：带内嵌空格的"源形态"输入（如 "腾 讯 控 股"）与常规
    无空格拼写同样可解析——入库压平后查询入口若只做
    首尾 strip，源形态输入会在精确/子串/模糊全部层级落空。"""

    def test_spaced_input_resolves_via_list(self):
        assert resolver_name_to_code_list("腾 讯 控 股") == [
            Stock("00700", "腾讯控股", "hk")
        ]

    def test_spaced_input_is_known_name(self):
        assert ntc.is_known_stock_name("腾 讯 控 股") is True

    def test_spaced_input_resolves_legacy(self):
        # 本地映射已有无空格拼写：legacy 入口对带空格输入同样命中
        assert resolve_name_to_code("腾 讯 控 股") == "00700"


# ---------------------------------------------------------------------------
# US_stock_code_match
# ---------------------------------------------------------------------------

class TestUSStockCodeMatch:
    def test_known_ticker(self):
        assert US_stock_code_match("AAPL") == [Stock("AAPL", "苹果", "us")]
        assert US_stock_code_match("aapl") == [Stock("AAPL", "苹果", "us")]

    def test_unknown_word_returns_empty(self):
        assert US_stock_code_match("HELLO") == []  # ordinary English word
        assert US_stock_code_match("TOOLONGTICKER") == []
        assert US_stock_code_match("贵州茅台") == []


# ---------------------------------------------------------------------------
# Name width normalization (local table)
# ---------------------------------------------------------------------------


class TestStockNameWidthNormalization:
    """库名宽度归一（_normalize_stock_name = NFKC + 去空白）：全角拼写与
    NFKC 归一后的用户输入必须同源同变换。"""

    def test_local_name_indexes_normalized(self):
        # 构建器内部归一：全角拼写输入的索引键为半角
        unique, ambiguous = ntc._build_local_name_indexes({"00700": "腾讯控股Ａ"})
        assert unique == {"腾讯控股A": "00700"}
        assert ambiguous == set()


# ---------------------------------------------------------------------------
# AkShare name table removed together with mainland A-share support
# ---------------------------------------------------------------------------


class TestAkShareNameTableRemoved:
    def test_akshare_entry_points_are_gone(self):
        for attr in (
            "extend_AkShare",
            "warmup_akshare_cache",
            "is_market_db_complete",
            "_get_akshare_name_to_code",
            "_fetch_akshare_df",
        ):
            assert not hasattr(ntc, attr), attr

    def test_akshare_call_helper_module_is_removed(self):
        import importlib.util

        assert importlib.util.find_spec("src.services.akshare_call") is None

    def test_local_table_has_no_mainland_a_share_names(self):
        assert not any(code.isdigit() and len(code) == 6 for code in ntc.stockDB)
        assert ntc._infer_code_market("600519") is None
        assert resolver_name_to_code_list("贵州茅台") == []
