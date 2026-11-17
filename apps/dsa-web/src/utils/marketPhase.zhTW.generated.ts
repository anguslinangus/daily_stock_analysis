// 此檔案由 scripts/generate-zh-tw.mjs 自動產生，勿手改，執行 npm run i18n:zh-tw 重新產生。
// 來源：zh 文案經 OpenCC s2twp 轉換並套用 src/i18n/zhTwOverrides.ts。

import type { MarketPhaseText } from './marketPhase';

export const MARKET_PHASE_TEXT_ZH_TW: MarketPhaseText = {
  "requestPhaseLabels": {
    "auto": "自動階段",
    "premarket": "盤前",
    "intraday": "盤中",
    "postmarket": "盤後"
  },
  "marketPhaseLabels": {
    "premarket": "盤前",
    "intraday": "盤中",
    "lunch_break": "午間休市",
    "closing_auction": "臨近收盤",
    "postmarket": "盤後",
    "non_trading": "非交易日",
    "unknown": "階段未知"
  },
  "requestPrefix": "請求階段",
  "finalPrefix": "市場階段",
  "partialBar": "日線未完成"
};
