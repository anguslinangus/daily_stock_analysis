# -*- coding: utf-8 -*-
"""Tests for src/report_marks.py (project-native-marks)."""

import json
from pathlib import Path

import pytest

from src.report_marks import (
    EMOJI_RE,
    MARKS,
    parse_checklist_item,
    render_checklist_item,
    render_mark,
    strip_emoji,
)


@pytest.mark.parametrize(
    "char,matches",
    [
        ("🚀", True),
        ("✅", True),
        ("✓", True),
        ("🇺🇸", True),
        ("■", False),
        ("□", False),
        ("◆", False),
        ("©", False),
        ("→", False),
        ("•", False),
        ("·", False),
    ],
)
def test_emoji_matcher_boundaries(char, matches):
    assert bool(EMOJI_RE.search(char)) is matches


def test_emoji_matcher_takes_whole_flag_and_zwj_sequence():
    assert EMOJI_RE.fullmatch("🇺🇸")
    assert EMOJI_RE.fullmatch("👨‍👩‍👧")
    assert EMOJI_RE.fullmatch("⚠️")
    assert EMOJI_RE.fullmatch("1️⃣")


def test_emoji_matcher_covers_extended_pictographic():
    regex = pytest.importorskip("regex")
    ep = regex.compile(r"\p{Extended_Pictographic}")
    text_symbols = set(map(ord, "©®™‼⁉ℹ⌚⌛⤴⤵▪▫▶◀〰〽㊗㊙"))
    text_symbols |= set(range(0x2190, 0x2200)) | set(range(0x2794, 0x27C0)) | set(range(0x2776, 0x2794))
    text_symbols |= set(range(0x2B05, 0x2B08))
    missing = [
        hex(cp)
        for cp in list(range(0x110000))
        if cp not in text_symbols and (ep.match(chr(cp)) or 0x2700 <= cp <= 0x27BF) and not EMOJI_RE.fullmatch(chr(cp))
    ]
    assert missing == []
    leaked = [hex(cp) for cp in text_symbols if EMOJI_RE.fullmatch(chr(cp))]
    assert leaked == []


@pytest.mark.parametrize(
    "text,state,body",
    [
        ("■ 检查项1：多头排列", "pass", "多头排列"),
        ("◆ 不符 檢查項2：乖離率合理", "fail", "乖離率合理"),
        ("□ Check 3: volume confirms", "check", "volume confirms"),
        ("✅ 检查项1：多头排列", "pass", "多头排列"),
        ("⚠️ 检查项3：量能配合", "check", "量能配合"),
        ("- **❌ 检查项4：无重大利空**", "fail", "无重大利空"),
        ("通過：籌碼健康", "pass", "籌碼健康"),
        ("估值合理", "none", "估值合理"),
    ],
)
def test_parse_checklist_prefix_table(text, state, body):
    assert parse_checklist_item(text) == (state, body)


_SHARED_CASES = json.loads(
    (Path(__file__).parent / "fixtures" / "checklist_prefix_cases.json").read_text(encoding="utf-8")
)["cases"]


@pytest.mark.parametrize("text,state,body", _SHARED_CASES)
def test_parse_checklist_shared_cases(text, state, body):
    """Same table as the web parser test, so both sides read prefixes identically."""
    assert parse_checklist_item(text) == (state, body)


def test_render_mark_by_language():
    assert render_mark("pass", "zh") == "■ 通过"
    assert render_mark("pass", "zh-TW") == "■ 通過"
    assert render_mark("check", "en") == "□ Check"
    assert render_mark("fail", "ko") == "◆ 불일치"
    assert render_mark("fail", "zh", with_label=False) == MARKS["fail"]
    assert render_mark("none", "zh") == ""


def test_render_checklist_item_is_prefix_independent():
    variants = ["❌ 检查项1：多头排列", "◆ 检查项1：多头排列", "不符：多头排列"]
    assert {render_checklist_item(v, "zh") for v in variants} == {"◆ 不符 多头排列"}
    assert render_checklist_item("估值合理", "zh") == "估值合理"


def test_strip_emoji_keeps_text_symbols_and_newlines():
    assert strip_emoji("📢 最新动态") == "最新动态"
    assert strip_emoji("上涨 🚀 继续\n■ 通过 → 下一步 ©") == "上涨 继续\n■ 通过 → 下一步 ©"
    assert strip_emoji("1️⃣ 第一") == "1 第一"
