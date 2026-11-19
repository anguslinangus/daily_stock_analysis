# -*- coding: utf-8 -*-
"""Taiwan financial-term overrides applied after OpenCC ``s2twp`` conversion.

Keys are Simplified Chinese source terms; values are the Taiwan Traditional
terms that must appear in ``zh-TW`` report output. Keep this table in sync with
the Web frontend override table (``apps/dsa-web/src/i18n/zhTwOverrides.ts``).
"""

from __future__ import annotations

from typing import Dict

ZH_TW_TERM_OVERRIDES: Dict[str, str] = {
    "止损": "停損",
    "止盈": "停利",
    "市盈率": "本益比",
    "市净率": "股價淨值比",
    "筹码": "籌碼",
    "做多": "作多",
    "做空": "放空",
    "空仓": "空手",
    "持仓": "持股",
    "仓位": "部位",
    "加仓": "加碼",
    "减仓": "減碼",
    "金叉": "黃金交叉",
    "死叉": "死亡交叉",
    "换手率": "週轉率",
    "利好": "利多",
    "主力资金": "主力資金",
    # OpenCC s2twp 會把「复盘」轉成「覆盤」；台灣慣用「復盤」。
    "复盘": "復盤",
    "实时": "即時",
    # OpenCC s2twp 會把狀態記號後的「通过」轉成「透過」；只修正記號標籤，不動一般句子。
    "\u25a0 通过": "\u25a0 通過",
}
