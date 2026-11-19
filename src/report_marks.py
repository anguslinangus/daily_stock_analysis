# -*- coding: utf-8 -*-
"""Native status marks for text channels (push, bot, Markdown files).

The text-channel vocabulary mirrors the web ``StatusMark``: a filled square for
pass, a hollow square for check, a diamond for fail. These three characters are
``Emoji=No`` in Unicode, so every platform draws them with the text font.

Legacy emoji (what older LLM output and stored reports contain) appear in this
module only as escape sequences, so the repository emoji guard
(``tests/test_no_emoji_governance.py``) needs no exceptions.
"""

from __future__ import annotations

import re
from typing import Literal, Optional, Tuple

MarkState = Literal["pass", "check", "fail", "none"]

MARKS = {"pass": "\u25A0", "check": "\u25A1", "fail": "\u25C6"}

# Extended_Pictographic plus Dingbats U+2700-U+27BF, minus the symbols the web
# EMOJI_PATTERN treats as ordinary text (copyright, arrows, circled digits,
# heavy arrows U+2794-U+27BF, small squares, play triangles, CJK text symbols).
# Generated from the Unicode property once and kept as explicit ranges because
# the ``regex`` package is not a declared dependency; tests/test_report_marks.py
# re-derives the set when ``regex`` is importable.
_EMOJI_CORE_CLASS = (
    "\u2328\u23CF\u23E9-\u23F3\u23F8-\u23FA\u24C2\u25FB-\u25FE\u2600-\u2604\u260E\u2611"
    "\u2614-\u2615\u2618\u261D\u2620\u2622-\u2623\u2626\u262A\u262E-\u262F\u2638-\u263A"
    "\u2640\u2642\u2648-\u2653\u265F-\u2660\u2663\u2665-\u2666\u2668\u267B\u267E-\u267F"
    "\u2692-\u2697\u2699\u269B-\u269C\u26A0-\u26A1\u26A7\u26AA-\u26AB\u26B0-\u26B1"
    "\u26BD-\u26BE\u26C4-\u26C5\u26C8\u26CE-\u26CF\u26D1\u26D3-\u26D4\u26E9-\u26EA"
    "\u26F0-\u26F5\u26F7-\u26FA\u26FD\u2700-\u2775\u2B1B-\u2B1C\u2B50\u2B55"
    "\U0001F004\U0001F02C-\U0001F02F\U0001F094-\U0001F09F\U0001F0AF-\U0001F0B0\U0001F0C0"
    "\U0001F0CF-\U0001F0D0\U0001F0F6-\U0001F0FF\U0001F170-\U0001F171\U0001F17E-\U0001F17F"
    "\U0001F18E\U0001F191-\U0001F19A\U0001F1AF-\U0001F1E5\U0001F201-\U0001F20F\U0001F21A"
    "\U0001F22F\U0001F232-\U0001F23A\U0001F23C-\U0001F23F\U0001F249-\U0001F25F"
    "\U0001F266-\U0001F321\U0001F324-\U0001F393\U0001F396-\U0001F397\U0001F399-\U0001F39B"
    "\U0001F39E-\U0001F3F0\U0001F3F3-\U0001F3F5\U0001F3F7-\U0001F3FA\U0001F400-\U0001F4FD"
    "\U0001F4FF-\U0001F53D\U0001F549-\U0001F54E\U0001F550-\U0001F567\U0001F56F-\U0001F570"
    "\U0001F573-\U0001F57A\U0001F587\U0001F58A-\U0001F58D\U0001F590\U0001F595-\U0001F596"
    "\U0001F5A4-\U0001F5A5\U0001F5A8\U0001F5B1-\U0001F5B2\U0001F5BC\U0001F5C2-\U0001F5C4"
    "\U0001F5D1-\U0001F5D3\U0001F5DC-\U0001F5DE\U0001F5E1\U0001F5E3\U0001F5E8\U0001F5EF"
    "\U0001F5F3\U0001F5FA-\U0001F64F\U0001F680-\U0001F6C5\U0001F6CB-\U0001F6D2"
    "\U0001F6D5-\U0001F6E5\U0001F6E9\U0001F6EB-\U0001F6F0\U0001F6F3-\U0001F6FF"
    "\U0001F7DC-\U0001F7F0\U0001F80C-\U0001F80F\U0001F848-\U0001F84F\U0001F85A-\U0001F85F"
    "\U0001F888-\U0001F88F\U0001F8AE-\U0001F8AF\U0001F8BC-\U0001F8BF\U0001F8C2-\U0001F8CF"
    "\U0001F8D9-\U0001F8FF\U0001F90C-\U0001F93A\U0001F93C-\U0001F945\U0001F947-\U0001F9FF"
    "\U0001FA58-\U0001FA5F\U0001FA6E-\U0001FAFF\U0001FC00-\U0001FFFD"
)
_EMOJI_CORE = f"(?:[{_EMOJI_CORE_CLASS}]|[\U0001F1E6-\U0001F1FF]{{1,2}})"
_EMOJI_TAIL = "(?:[\uFE0E\uFE0F]|[\U0001F3FB-\U0001F3FF]|[\U000E0020-\U000E007F])*"
_EMOJI_UNIT = f"{_EMOJI_CORE}{_EMOJI_TAIL}(?:\u200D{_EMOJI_CORE}{_EMOJI_TAIL})*"
_KEYCAP = "[0-9#*]\uFE0F?\u20E3"

EMOJI_RE = re.compile(f"{_KEYCAP}|{_EMOJI_UNIT}")

_KEYCAP_RE = re.compile(f"([0-9#*])\uFE0F?\u20E3")
_STRIP_RE = re.compile(f"(?:{_EMOJI_UNIT})[ \t　]*")
_STRAY_SELECTOR_RE = re.compile("[\uFE0E\uFE0F]")


def strip_emoji(text: str) -> str:
    """Remove every emoji (and the spaces after it); keep all other symbols and line breaks."""
    if not text:
        return text
    cleaned = _KEYCAP_RE.sub(r"\1", str(text))
    cleaned = _STRIP_RE.sub("", cleaned)
    return _STRAY_SELECTOR_RE.sub("", cleaned)


# ---------------------------------------------------------------------------
# Checklist parsing
# ---------------------------------------------------------------------------

_LEGACY_STATUS = {
    "\u2705": "pass",  # white heavy check mark
    "\u2714": "pass",  # heavy check mark
    "\u2611": "pass",  # ballot box with check
    "\u2713": "pass",  # check mark
    "\u26A0": "check",  # warning sign
    "\u274C": "fail",  # cross mark
    "\u2716": "fail",  # heavy multiplication x
    "\u2717": "fail",  # ballot x
    "\U0001F6A8": "fail",  # police car light
    "\u2757": "fail",  # heavy exclamation mark
}
_MARK_STATUS = {mark: state for state, mark in MARKS.items()}
_WORD_STATUS = {
    "\u901a\u8fc7": "pass",
    "\u901a\u904e": "pass",
    "Pass": "pass",
    "\u5f85\u67e5": "check",
    "Check": "check",
    "\u4e0d\u7b26": "fail",
    "Fail": "fail",
}

# One rule shared with the web parser (apps/dsa-web/src/utils/reportMarks.ts) and locked by
# tests/fixtures/checklist_prefix_cases.json:
# - state words are case-sensitive and never the "Check N:" item number;
# - right after a native mark or legacy emoji, a state word may end with a colon, a space or the text;
# - with no mark, a state word counts only when a colon follows ("Check: ...", "待查：..."), so an
#   English sentence that merely starts with Pass / Check / Fail stays stateless.
_WRAPPER_RE = re.compile(r"^(?:[-*\u2022]\s+)?(?:\*\*)?")
_WORD = r"(\u901a\u8fc7|\u901a\u904e|\u5f85\u67e5|\u4e0d\u7b26|Pass|Check|Fail)(?!\s*\d+\s*[\uff1a:])"
_LABEL_AFTER_MARK_RE = re.compile(rf"^{_WORD}(?:\s*[\uff1a:]\s*|\s+|$)")
_BARE_WORD_RE = re.compile(rf"^{_WORD}\s*[\uff1a:]\s*")
_NATIVE_MARK_RE = re.compile("^([\u25A0\u25A1\u25C6])[\uFE0E\uFE0F]?\s*")
_LEADING_EMOJI_RE = re.compile(f"^(?:(?:{_EMOJI_UNIT})\\s*)+")
_ITEM_NUMBER_RE = re.compile(r"^(?:\u68c0\u67e5\u9879|\u6aa2\u67e5\u9805|Check)\s*\d+\s*[\uff1a:]\s*", re.IGNORECASE)


def parse_checklist_item(text: str) -> Tuple[MarkState, str]:
    """Return ``(state, body)`` for one checklist item in any supported prefix style."""
    item = str(text or "").strip()
    wrapper = _WRAPPER_RE.match(item).group(0)
    if wrapper:
        item = item[len(wrapper):]
        if "**" in wrapper:
            item = item.replace("**", "")
    item = item.strip()

    state: MarkState = "none"
    marked = False
    native = _NATIVE_MARK_RE.match(item)
    emoji = None if native else _LEADING_EMOJI_RE.match(item)
    if native:
        state = _MARK_STATUS[native.group(1)]  # type: ignore[assignment]
        item = item[native.end():]
        marked = True
    elif emoji:
        state = _LEGACY_STATUS.get(emoji.group(0)[0], "none")  # type: ignore[assignment]
        item = _STRAY_SELECTOR_RE.sub("", item[emoji.end():]).lstrip()
        marked = state != "none"
    if marked:
        label = _LABEL_AFTER_MARK_RE.match(item)
        if label:
            item = item[label.end():]
    elif state == "none" and not emoji:
        word = _BARE_WORD_RE.match(item)
        if word:
            state = _WORD_STATUS[word.group(1)]  # type: ignore[assignment]
            item = item[word.end():]

    body = _ITEM_NUMBER_RE.sub("", item.strip()).strip()
    return state, body


def render_mark(state: MarkState, language: Optional[str], with_label: bool = True) -> str:
    """Render ``■ 通过`` style text for a state; ``none`` renders as an empty string."""
    if state not in MARKS:
        return ""
    if not with_label:
        return MARKS[state]
    from src.report_language import get_report_labels, get_report_script, REPORT_SCRIPT_HANT_TW

    label = get_report_labels(language)[f"mark_{state}_label"]
    if get_report_script(language) == REPORT_SCRIPT_HANT_TW:
        label = {"通过": "通過"}.get(label, label)
    return f"{MARKS[state]} {label}"


def render_checklist_item(text: str, language: Optional[str]) -> str:
    """Render one checklist item as ``{mark} {label} {body}`` (body only when stateless)."""
    state, body = parse_checklist_item(text)
    body = strip_emoji(body).strip()
    mark = render_mark(state, language)
    return f"{mark} {body}" if mark else body
