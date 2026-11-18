// 此檔案由 scripts/generate-zh-tw.mjs 自動產生，勿手改，執行 npm run i18n:zh-tw 重新產生。
// 來源：zh 文案經 OpenCC s2twp 轉換並套用 src/i18n/zhTwOverrides.ts。

import type { ReportComponentTextZhTw } from './reportComponents';

export const REPORT_COMPONENT_TEXT_ZH_TW: ReportComponentTextZhTw = {
  "marketStructure": {
    "text": {
      "eyebrow": "市場位置",
      "title": "題材主線與個股位置",
      "marketLayer": "大盤題材層",
      "stockLayer": "個股位置層",
      "activeThemes": "活躍題材",
      "leadingConcepts": "領漲概念",
      "leadingIndustries": "領漲行業",
      "primaryTheme": "主關聯題材",
      "themePhase": "題材階段",
      "stockRole": "個股位置",
      "riskTags": "風險標籤",
      "dataQuality": "資料品質",
      "missingFields": "缺失證據",
      "empty": "暫無",
      "status": {
        "ok": "可用",
        "partial": "部分可用",
        "unknown": "未知",
        "not_supported": "不支援"
      },
      "phase": {
        "warming": "升溫",
        "accelerating": "加速",
        "cooling": "降溫",
        "unknown": "未知"
      },
      "role": {
        "leader": "龍頭",
        "follower": "跟隨",
        "edge": "邊緣關聯",
        "unknown": "未知"
      }
    },
    "riskTags": {
      "theme_data_partial": "題材主線資料不完整",
      "stock_theme_evidence_partial": "個股板塊未匹配到市場題材榜單，個股位置按降級證據處理",
      "board_membership_missing": "缺少個股所屬板塊證據，無法判斷題材位置"
    }
  },
  "analysisContext": {
    "blockLabels": {
      "quote": "行情",
      "daily_bars": "日線",
      "technical": "技術",
      "news": "新聞",
      "fundamentals": "基本面",
      "chip": "籌碼"
    },
    "text": {
      "eyebrow": "資料上下文",
      "title": "輸入資料塊",
      "counts": "狀態計數",
      "source": "來源",
      "sourceUnavailable": "未記錄輸入來源",
      "warnings": "告警",
      "missingReasons": "說明",
      "diagnosticCode": "診斷碼",
      "inputScope": "本次分析輸入",
      "evidenceScope": "僅代表進入本次 LLM 的輸入，不等同於資料來源執行成功",
      "qualityScore": "品質分",
      "limitations": "資料限制",
      "newsResultCount": "新聞結果數",
      "triggerSource": "觸發來源",
      "qualityLevel": {
        "good": "良好",
        "usable": "可用",
        "limited": "受限",
        "poor": "較差"
      },
      "status": {
        "available": "可用",
        "missing": "缺失",
        "not_supported": "不支援",
        "fallback": "降級",
        "stale": "過期",
        "estimated": "估算",
        "partial": "部分可用",
        "fetch_failed": "抓取失敗"
      },
      "summaryRegionLabel": "本次分析資料狀態",
      "summaryPrefix": "分析資料：",
      "summaryOk": "{count} 項正常",
      "summaryLimited": "{count} 項有限制",
      "summaryUnavailable": "{count} 項未取得",
      "summaryNotApplicable": "{count} 項不適用",
      "summaryAllOk": "{count} 項全部正常",
      "summarySeparator": "・",
      "qualityShort": "品質 {score}/100",
      "scopeNote": "僅列出進入本次 AI 分析的資料，不代表資料源執行狀態",
      "advancedTitle": "進階：來源與診斷碼",
      "warningCodes": "告警代碼",
      "reasonCodes": "原因代碼",
      "blockScore": "分數",
      "statusLabel": {
        "available": "正常",
        "fallback": "使用備用來源",
        "stale": "資料可能過時",
        "estimated": "估算值",
        "partial": "部分取得",
        "missing": "未取得",
        "fetch_failed": "取得失敗",
        "not_supported": "不適用",
        "unknown": "狀態不明"
      }
    },
    "missingReasons": {
      "daily_bars_missing": "日線資料未進入本次分析，技術指標可能不完整；請檢查日線資料來源、網路或限流後重新分析",
      "news_context_missing": "新聞未進入本次 LLM 分析，結論未使用新聞上下文；報告頁相關資訊由獨立介面補充，顯示與否不代表已進入本次分析。請檢查搜尋配置、網路或限流後重新分析",
      "realtime_quote_missing": "即時行情未進入本次分析，目前價格相關結論可能受限；請檢查行情資料來源、網路或限流後重新分析",
      "trend_result_missing": "技術分析結果未進入本次分析，技術面判斷可能不完整；請檢查日線完整性後重新分析",
      "fundamental_context_missing": "基本面未進入本次分析，結論未使用基本面資料；請檢查基本面資料來源、網路或限流後重新分析",
      "fundamental_pipeline_failed": "基本面抓取失敗，本次分析未使用基本面資料；請檢查資料來源配置、網路或限流後重新分析",
      "fundamentals_not_supported": "目前市場或標的不支援基本面資料，本次分析未使用該資料；請結合其他指標判斷",
      "fundamental_coverage_missing": "基本面覆蓋資料未進入本次分析，結論可能缺少部分財務資訊；請檢查資料來源覆蓋範圍後重新分析",
      "fundamental_source_chain_missing": "未記錄基本面來源鏈後設資料；基本面是否進入本次分析以目前狀態為準，請結合來源和告警複核資料出處",
      "chip_distribution_missing": "籌碼資料未進入本次分析，結論未使用籌碼分佈；請確認目前市場或標的資料支援情況",
      "chip_not_supported": "目前市場或標的不支援籌碼資料，本次分析未使用該指標；請結合其他指標判斷",
      "today_missing": "今日資料未進入本次分析，盤中判斷可能受限；請結合即時行情複核後重新分析",
      "yesterday_missing": "昨日資料未進入本次分析，日線對比可能不完整；請等待資料來源更新後重新分析"
    },
    "unknownReasonDetails": "未記錄明確原因；請結合狀態、來源和告警排查",
    "statusFallbackGuidance": {
      "missing": "資料未進入本次分析，相關結論可能不完整；請檢查資料來源、配置或網路後重新分析",
      "fetch_failed": "資料抓取失敗，本次分析未使用該資料；請檢查資料來源、網路或限流後重新分析",
      "not_supported": "目前市場或標的不支援該資料，本次分析未使用該資料；請結合其他指標判斷",
      "fallback": "本次分析使用了備用資料路徑；請結合來源和告警複核結果",
      "stale": "本次分析使用的不是最新資料；請檢查更新時間並按需重新分析",
      "estimated": "本次分析使用了估算資料；請結合原始資料複核結果",
      "partial": "僅部分資料進入本次分析，相關結論可能不完整；請檢查告警和資料來源後重新分析"
    }
  },
  "reportDiagnostics": {
    "text": {
      "eyebrow": "執行診斷",
      "title": "執行狀態",
      "loading": "診斷載入中...",
      "unavailable": "執行診斷暫不可用",
      "noComponents": "暫無元件診斷",
      "components": "關鍵鏈路",
      "advanced": "進階欄位",
      "copy": "複製排障資訊",
      "copied": "已複製",
      "scope": "抓取 / LLM / 儲存 / 通知鏈路",
      "trace": "Trace",
      "task": "Task",
      "query": "Query",
      "trigger": "觸發來源",
      "overall": {
        "normal": "正常",
        "degraded": "部分降級",
        "failed": "失敗",
        "unknown": "未知"
      },
      "component": {
        "ok": "正常",
        "degraded": "最近失敗後已降級",
        "failed": "失敗",
        "unknown": "未知",
        "not_configured": "未配置",
        "skipped": "已跳過"
      }
    }
  },
  "marketReview": {
    "text": {
      "reviewSummary": "復盤摘要",
      "reviewConclusion": "復盤結論",
      "noReviewSummary": "暫無摘要",
      "noSentimentScore": "暫無評分",
      "rotationAndFunds": "輪動與資金",
      "noRotationView": "暫無輪動觀點",
      "riskAndWatch": "風險與觀察",
      "noRiskWatch": "暫無觀察重點",
      "structuredMarketData": "結構化大盤資料",
      "noBreadthData": "暫無資料",
      "advancers": "上漲家數",
      "decliners": "下跌家數",
      "limitUpDown": "漲停/跌停",
      "turnover": "成交額",
      "index": "指數",
      "last": "最新",
      "change": "漲跌幅",
      "highLow": "高/低",
      "industryBoards": "行業板塊",
      "conceptBoards": "概念板塊",
      "leading": "領漲",
      "lagging": "領跌",
      "reportKicker": "大盤復盤報告",
      "overview": "概覽",
      "sectionFallback": "復盤",
      "titleFallback": "大盤復盤"
    }
  },
  "reportNews": {
    "sourceText": {
      "sourceLabel": "相關資訊/後續檢索",
      "sourceHint": "來源：報告頁補充資訊；是否用於分析以輸入資料塊為準。"
    }
  },
  "sentimentLabels": {
    "极度悲观": "極度悲觀",
    "悲观": "悲觀",
    "中性": "中性",
    "乐观": "樂觀",
    "极度乐观": "極度樂觀"
  }
};
