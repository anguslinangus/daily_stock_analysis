# -*- coding: utf-8 -*-
"""Plain-text helpers for bot replies.

Bot replies carry no emoji. When a reply embeds text produced elsewhere (agent
answers, analyzer reports, deep research), checklist lines that still use the
legacy emoji status prefixes are rewritten with the native marks from
``src.report_marks``; every other emoji is removed.
"""

from __future__ import annotations

import re
from typing import Optional

from src.report_marks import EMOJI_RE, parse_checklist_item, render_checklist_item, strip_emoji

# Leading indentation plus an optional list bullet, kept when a line is rewritten.
_LINE_PREFIX_RE = re.compile(r"^(\s*(?:[-*\u2022]\s+)?)")
# A checklist item names its number right after the status emoji ("<emoji> 检查项1：...").
_ITEM_NUMBER_AFTER_EMOJI_RE = re.compile(
    f"^\\**(?:{EMOJI_RE.pattern})\\s*(?:\u68c0\u67e5\u9879|\u6aa2\u67e5\u9805|Check)\\s*\\d+\\s*[\uff1a:]"
)
_CHECKLIST_HEADING_RE = re.compile("\u68c0\u67e5\u6e05\u5355|\u6aa2\u67e5\u6e05\u55ae|[Cc]hecklist")
_HEADING_RE = re.compile(r"^\s*(?:#{1,6}\s|\*\*[^*]+\*\*\s*[:\uff1a]?\s*$)")


def _bot_language() -> Optional[str]:
    try:
        from src.config import get_config

        return getattr(get_config(), "report_language", None)
    except Exception:
        return None


def to_plain_reply_text(text: str, language: Optional[str] = None) -> str:
    """Return ``text`` without emoji; only real checklist lines get native marks.

    A line is a checklist line when its status emoji is followed by an item number
    (检查项N / 檢查項N / Check N) or when it is a list item under a checklist heading.
    Any other line just loses its emoji, so no verdict word is invented for prose such
    as a completion notice or a risk headline.
    """
    if not text or not EMOJI_RE.search(text):
        return text
    if language is None:
        language = _bot_language()
    lines = []
    in_checklist = False
    for line in str(text).split("\n"):
        if _HEADING_RE.match(line):
            in_checklist = bool(_CHECKLIST_HEADING_RE.search(line))
        if EMOJI_RE.search(line):
            prefix = _LINE_PREFIX_RE.match(line).group(1)
            rest = line[len(prefix):]
            is_list_item = bool(prefix.strip())
            is_checklist_line = bool(_ITEM_NUMBER_AFTER_EMOJI_RE.match(rest)) or (in_checklist and is_list_item)
            if is_checklist_line and parse_checklist_item(rest)[0] != "none":
                line = prefix + render_checklist_item(rest, language)
            else:
                line = strip_emoji(line)
        lines.append(line)
    return "\n".join(lines)
