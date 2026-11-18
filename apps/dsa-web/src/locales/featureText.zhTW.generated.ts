// 此檔案由 scripts/generate-zh-tw.mjs 自動產生，勿手改，執行 npm run i18n:zh-tw 重新產生。
// 來源：zh 文案經 OpenCC s2twp 轉換並套用 src/i18n/zhTwOverrides.ts。

export const FEATURE_TEXT_ZH_TW: Record<string, unknown> = {
  "BACKTEST_TEXT": {
    "codePlaceholder": "按股票代碼篩選（留空表示全部）",
    "filter": "篩選",
    "evalWindow": "評估視窗",
    "phase": "階段",
    "startDate": "開始日期",
    "startDateAria": "分析開始日期",
    "endDate": "結束日期",
    "endDateAria": "分析結束日期",
    "oneDayValidation": "1 日驗證",
    "forceRerun": "強制重跑",
    "running": "回測中...",
    "runBacktest": "執行回測",
    "oneDayModeDescription": "1 日驗證模式會用下一個交易日收盤表現校驗 AI 預測。",
    "windowModeDescription": "將評估視窗設為 1，可檢視 AI 預測與下一個交易日收盤表現的匹配情況。",
    "overallPerformance": "整體表現",
    "noMetricsTitle": "暫無指標",
    "noMetricsDescription": "執行回測後會生成組合級表現指標。",
    "loadingResults": "正在載入結果...",
    "noResultsTitle": "暫無結果",
    "noResultsDescription": "執行回測後可評估歷史分析準確性。",
    "noResultsNextStep": "選擇股票與日期後按「執行回測」。",
    "parameters": "回測參數",
    "nextDayValidation": "次日驗證",
    "resultSet": "結果集",
    "allStocks": "全部股票",
    "filteredStock": "篩選 {code}",
    "dayWindow": "{days} 日視窗",
    "fromDate": "自 {date}",
    "toDate": "至 {date}",
    "stock": "股票",
    "analysisDate": "分析日期",
    "aiPrediction": "AI 預測",
    "actualPerformance": "實際表現",
    "windowReturn": "視窗收益",
    "accuracy": "準確性",
    "directionMatch": "方向匹配",
    "result": "結果",
    "status": "狀態",
    "totalPage": "共 {total} 條結果 · 第 {page} / {pages} 頁",
    "directionAccuracy": "方向準確率",
    "winRate": "勝率",
    "avgSimulatedReturn": "平均模擬收益",
    "avgStockReturn": "平均個股收益",
    "stopLossTriggerRate": "停損觸發率",
    "takeProfitTriggerRate": "停利觸發率",
    "avgDaysToFirstHit": "平均命中天數",
    "evaluationCount": "評估數",
    "outcomeSummary": "盈 / 虧 / 中",
    "phaseDistribution": "階段分佈：{text}",
    "processed": "已處理:",
    "saved": "已儲存:",
    "completed": "已完成:",
    "insufficient": "資料不足:",
    "errors": "錯誤:",
    "yes": "是",
    "no": "否",
    "unknown": "未知"
  },
  "BACKTEST_PHASE_FILTER_OPTIONS": [
    {
      "value": "all",
      "label": "全部階段"
    },
    {
      "value": "premarket",
      "label": "盤前"
    },
    {
      "value": "intraday",
      "label": "盤中"
    },
    {
      "value": "postmarket",
      "label": "盤後"
    },
    {
      "value": "unknown",
      "label": "未知"
    }
  ],
  "BACKTEST_PHASE_LABELS": {
    "premarket": "盤前",
    "intraday": "盤中",
    "postmarket": "盤後",
    "unknown": "未知"
  },
  "BACKTEST_OUTCOME_LABELS": {
    "win": "盈利",
    "loss": "虧損",
    "neutral": "中性"
  },
  "BACKTEST_STATUS_LABELS": {
    "completed": "已完成",
    "insufficient": "資料不足",
    "insufficient_data": "資料不足",
    "error": "錯誤"
  },
  "BACKTEST_MOVEMENT_LABELS": {
    "up": "上漲",
    "down": "下跌",
    "flat": "持平"
  },
  "BACKTEST_DIRECTION_EXPECTED_LABELS": {
    "long": "作多",
    "cash": "空手",
    "up": "看漲",
    "down": "看跌",
    "not_down": "不看跌",
    "flat": "持平"
  },
  "ALERT_TYPE_LABELS": {
    "price_cross": "價格突破",
    "price_change_percent": "漲跌幅",
    "volume_spike": "成交量放大",
    "ma_price_cross": "價格均線穿越",
    "rsi_threshold": "RSI 閾值",
    "macd_cross": "MACD 黃金交叉/死亡交叉",
    "kdj_cross": "KDJ 黃金交叉/死亡交叉",
    "cci_threshold": "CCI 閾值",
    "portfolio_stop_loss": "組合停損",
    "portfolio_concentration": "組合集中度",
    "portfolio_drawdown": "組合回撤",
    "portfolio_price_stale": "組合價格狀態",
    "market_light_status": "大盤紅綠燈狀態",
    "market_light_score_drop": "大盤紅綠燈分數下降"
  },
  "ALERT_SEVERITY_LABELS": {
    "info": "提示",
    "warning": "警告",
    "critical": "嚴重"
  },
  "ALERT_SCOPE_LABELS": {
    "single_symbol": "單標的",
    "watchlist": "自選股",
    "portfolio_holdings": "持股標的",
    "portfolio_account": "持股帳戶",
    "market": "大盤市場"
  },
  "ALERT_MARKET_REGION_LABELS": {
    "cn": "A 股",
    "hk": "港股",
    "us": "美股"
  },
  "ALERT_MARKET_LIGHT_STATUS_LABELS": {
    "yellow": "黃燈",
    "red": "紅燈"
  },
  "ALERT_DIRECTION_LABELS": {
    "abovePrice": "上破",
    "belowPrice": "下破",
    "upChange": "上漲",
    "downChange": "下跌",
    "aboveThreshold": "上穿",
    "belowThreshold": "下穿",
    "bullishCross": "黃金交叉",
    "bearishCross": "死亡交叉",
    "stopLossNear": "接近停損",
    "stopLossBreach": "已觸發停損"
  },
  "ALERT_LIST_TEXT": {
    "title": "告警規則",
    "subtitle": "{total} 條規則",
    "enabledFilter": "啟停狀態",
    "alertTypeFilter": "規則型別",
    "loadingRules": "正在載入規則",
    "emptyTitle": "暫無告警規則",
    "emptyDescription": "已建立的告警規則會列在這裡，可按啟停狀態與型別篩選；用「建立告警規則」表單新增第一條。",
    "rule": "規則",
    "target": "目標",
    "type": "型別",
    "parameters": "參數",
    "status": "狀態",
    "cooldown": "冷卻",
    "updatedAt": "更新時間",
    "action": "操作",
    "source": "來源：{source}",
    "allAccounts": "全部帳戶",
    "accountTarget": "帳戶 {target}",
    "enabled": "已啟用",
    "disabled": "已停用",
    "coolingDown": "冷卻中",
    "notCoolingDown": "未冷卻",
    "childTargetCooldown": "子目標見觸發歷史",
    "test": "測試",
    "testing": "測試中",
    "disabling": "停用中",
    "enabling": "啟用中",
    "disable": "停用",
    "enable": "啟用",
    "delete": "刪除",
    "cancel": "取消",
    "scoreDropAtLeast": "Score 下降 >= {value}",
    "deleteAria": "刪除 {name}",
    "deleteTitle": "刪除告警規則",
    "deleteMessage": "確認刪除「{name}」嗎？該操作不會刪除已有觸發歷史。"
  },
  "ALERT_ENABLED_FILTER_OPTIONS": [
    {
      "value": "all",
      "label": "全部狀態"
    },
    {
      "value": "enabled",
      "label": "已啟用"
    },
    {
      "value": "disabled",
      "label": "已停用"
    }
  ],
  "ALERT_TYPE_FILTER_OPTIONS": [
    {
      "value": "all",
      "label": "全部型別"
    },
    {
      "value": "price_cross",
      "label": "價格突破"
    },
    {
      "value": "price_change_percent",
      "label": "漲跌幅"
    },
    {
      "value": "volume_spike",
      "label": "成交量放大"
    },
    {
      "value": "ma_price_cross",
      "label": "價格均線穿越"
    },
    {
      "value": "rsi_threshold",
      "label": "RSI 閾值"
    },
    {
      "value": "macd_cross",
      "label": "MACD 黃金交叉/死亡交叉"
    },
    {
      "value": "kdj_cross",
      "label": "KDJ 黃金交叉/死亡交叉"
    },
    {
      "value": "cci_threshold",
      "label": "CCI 閾值"
    },
    {
      "value": "portfolio_stop_loss",
      "label": "組合停損"
    },
    {
      "value": "portfolio_concentration",
      "label": "組合集中度"
    },
    {
      "value": "portfolio_drawdown",
      "label": "組合回撤"
    },
    {
      "value": "portfolio_price_stale",
      "label": "組合價格狀態"
    },
    {
      "value": "market_light_status",
      "label": "大盤紅綠燈狀態"
    },
    {
      "value": "market_light_score_drop",
      "label": "大盤紅綠燈分數下降"
    }
  ],
  "ALERT_FORM_TEXT": {
    "accountLoadFailed": "帳戶載入失敗",
    "allAccounts": "全部帳戶",
    "cardTitle": "建立告警規則",
    "cardSubtitle": "Web 告警中心",
    "ruleName": "規則名稱",
    "ruleNamePlaceholder": "可選，例如 茅臺價格突破",
    "targetScope": "目標範圍",
    "targetCode": "標的代碼",
    "target": "目標",
    "marketRegion": "市場區域",
    "account": "帳戶",
    "ruleType": "規則型別",
    "severity": "嚴重級別",
    "direction": "方向",
    "priceThreshold": "價格閾值",
    "changePctThreshold": "漲跌幅閾值（%）",
    "volumeMultiplier": "成交量放大倍數",
    "crossDirection": "交叉方向",
    "thresholdDirection": "閾值方向",
    "maDirection": "穿越方向",
    "maWindow": "均線週期",
    "rsiPeriod": "RSI 週期",
    "rsiThreshold": "RSI 閾值",
    "fastPeriod": "快線週期",
    "slowPeriod": "慢線週期",
    "signalPeriod": "訊號週期",
    "kdjPeriod": "KDJ 週期",
    "kPeriod": "K 平滑週期",
    "dPeriod": "D 平滑週期",
    "cciPeriod": "CCI 週期",
    "cciThreshold": "CCI 閾值",
    "stopLossMode": "停損模式",
    "triggerStatus": "觸發狀態",
    "scoreDropThreshold": "Score 下降閾值",
    "enableAfterCreate": "建立後立即啟用",
    "creating": "建立中...",
    "create": "建立規則",
    "positiveNumber": "{label}必須是大於 0 的數字",
    "integerRange": "{label}必須是 {min} 到 {max} 的整數",
    "required": "{label}不能為空",
    "finiteNumber": "{label}必須是有效數字",
    "rsiRange": "RSI 閾值必須在 0 到 100 之間",
    "requiredBarsLimit": "{label} 週期組合需要 {requiredBars} 根日線，最多支援 {max} 根",
    "fastLessThanSlow": "快線週期必須小於慢線週期",
    "noMarketStatus": "至少選擇一個紅綠燈狀態",
    "invalidStockCode": "股票代碼格式不正確"
  },
  "ALERT_SYMBOL_TYPE_OPTIONS": [
    {
      "value": "price_cross",
      "label": "價格突破"
    },
    {
      "value": "price_change_percent",
      "label": "漲跌幅"
    },
    {
      "value": "volume_spike",
      "label": "成交量放大"
    },
    {
      "value": "ma_price_cross",
      "label": "價格均線穿越"
    },
    {
      "value": "rsi_threshold",
      "label": "RSI 閾值"
    },
    {
      "value": "macd_cross",
      "label": "MACD 黃金交叉/死亡交叉"
    },
    {
      "value": "kdj_cross",
      "label": "KDJ 黃金交叉/死亡交叉"
    },
    {
      "value": "cci_threshold",
      "label": "CCI 閾值"
    }
  ],
  "ALERT_PORTFOLIO_TYPE_OPTIONS": [
    {
      "value": "portfolio_stop_loss",
      "label": "組合停損"
    },
    {
      "value": "portfolio_concentration",
      "label": "組合集中度"
    },
    {
      "value": "portfolio_drawdown",
      "label": "組合回撤"
    },
    {
      "value": "portfolio_price_stale",
      "label": "組合價格狀態"
    }
  ],
  "ALERT_MARKET_TYPE_OPTIONS": [
    {
      "value": "market_light_status",
      "label": "大盤紅綠燈狀態"
    },
    {
      "value": "market_light_score_drop",
      "label": "大盤紅綠燈分數下降"
    }
  ],
  "ALERT_TARGET_SCOPE_OPTIONS": [
    {
      "value": "single_symbol",
      "label": "單標的"
    },
    {
      "value": "watchlist",
      "label": "自選股"
    },
    {
      "value": "portfolio_holdings",
      "label": "持股標的"
    },
    {
      "value": "portfolio_account",
      "label": "持股帳戶"
    },
    {
      "value": "market",
      "label": "大盤市場"
    }
  ],
  "ALERT_SEVERITY_OPTIONS": [
    {
      "value": "info",
      "label": "提示"
    },
    {
      "value": "warning",
      "label": "警告"
    },
    {
      "value": "critical",
      "label": "嚴重"
    }
  ],
  "ALERT_PRICE_DIRECTION_OPTIONS": [
    {
      "value": "above",
      "label": "上破"
    },
    {
      "value": "below",
      "label": "下破"
    }
  ],
  "ALERT_CHANGE_DIRECTION_OPTIONS": [
    {
      "value": "up",
      "label": "上漲達到"
    },
    {
      "value": "down",
      "label": "下跌達到"
    }
  ],
  "ALERT_THRESHOLD_DIRECTION_OPTIONS": [
    {
      "value": "above",
      "label": "上穿"
    },
    {
      "value": "below",
      "label": "下穿"
    }
  ],
  "ALERT_CROSS_DIRECTION_OPTIONS": [
    {
      "value": "bullish_cross",
      "label": "黃金交叉"
    },
    {
      "value": "bearish_cross",
      "label": "死亡交叉"
    }
  ],
  "ALERT_STOP_LOSS_MODE_OPTIONS": [
    {
      "value": "near",
      "label": "接近停損"
    },
    {
      "value": "breach",
      "label": "已觸發停損"
    }
  ],
  "ALERT_MARKET_REGION_OPTIONS": [
    {
      "value": "cn",
      "label": "A 股（cn）"
    },
    {
      "value": "hk",
      "label": "港股（hk）"
    },
    {
      "value": "us",
      "label": "美股（us）"
    }
  ],
  "ALERT_MARKET_LIGHT_STATUS_OPTIONS": [
    {
      "value": "red",
      "label": "紅燈"
    },
    {
      "value": "yellow",
      "label": "黃燈"
    }
  ],
  "PORTFOLIO_TEXT": {
    "title": "持股管理",
    "description": "組合快照、手工錄入、CSV 匯入與風險分析（支援全組合 / 單帳戶切換）",
    "accountView": "帳戶檢視",
    "allAccounts": "全部帳戶",
    "costMethod": "成本口徑",
    "fifo": "先進先出（FIFO）",
    "avg": "均價成本（AVG）",
    "collapseCreate": "收起新建",
    "createAccount": "新建帳戶",
    "deleteAccount": "刪除帳戶",
    "deletingAccount": "刪除中...",
    "deleteAccountTitle": "刪除持股帳戶",
    "deleteAccountConfirm": "確認刪除",
    "deleteAccountMessage": "確認刪除帳戶 {name}（#{id}）嗎？刪除後該帳戶會從預設列表、快照、風險和錄入入口隱藏；歷史流水不會物理刪除。",
    "refreshing": "重新整理中...",
    "refreshData": "重新整理資料",
    "noAccounts": "還沒有可用帳戶，請先建立帳戶後再錄入交易或匯入 CSV。",
    "riskDegraded": "風險模組降級",
    "operationHint": "操作提示",
    "analysisTask": "分析任務",
    "snapshotPartialTitle": "組合估值限制",
    "totalEquity": "總權益",
    "totalMarketValue": "總市值",
    "totalCash": "總現金",
    "fxStatus": "匯率狀態",
    "refreshFx": "重新整理匯率",
    "stale": "過期",
    "latest": "最新",
    "fxRefreshResult": "匯率重新整理結果",
    "positionsTitle": "持股明細",
    "countItems": "共 {count} 項",
    "noPositionsTitle": "目前無持股資料",
    "noPositionsDescription": "錄入交易或匯入 CSV 後，這裡會展示按帳戶彙總的持股明細。",
    "account": "帳戶",
    "code": "代碼",
    "quantity": "數量",
    "avgCost": "均價",
    "lastPrice": "現價",
    "marketValue": "市值",
    "unrealizedPnl": "未實現盈虧",
    "returnPct": "收益率",
    "action": "操作",
    "submitting": "提交中",
    "analyze": "分析",
    "sectorConcentration": "行業集中度分佈",
    "positionConcentrationFallback": "行業資料暫不可用，目前展示個股集中度",
    "noConcentrationTitle": "暫無集中度資料",
    "noConcentrationDescription": "風險模組完成計算後，這裡會展示行業或個股維度的集中度分佈。",
    "displayScope": "展示口徑",
    "sectorDimension": "行業維度",
    "positionDimensionFallback": "個股維度（降級顯示）",
    "sectorAlert": "板塊集中度告警",
    "topWeight": "Top1 權重",
    "yes": "是",
    "no": "否",
    "writeBlocked": "目前處於「全部帳戶」檢視。為避免誤寫，請先選擇一個具體帳戶後再進行手工錄入或 CSV 提交。",
    "drawdownMonitor": "回撤監控",
    "maxDrawdown": "最大回撤",
    "currentDrawdown": "目前回撤",
    "alert": "告警",
    "stopLossWarning": "停損接近預警",
    "triggeredCount": "觸發數",
    "nearCount": "接近數",
    "scope": "口徑",
    "accountCount": "帳戶數",
    "currency": "計價幣種",
    "costMethodShort": "成本法",
    "aiRiskSignals": "AI 風險訊號",
    "aiRiskUnavailable": "訊號風險暫不可用",
    "aiRiskTotal": "風險訊號",
    "sellSignals": "賣出",
    "reduceSignals": "減碼",
    "alertSignals": "預警",
    "noAiRiskSignals": "暫無防禦型訊號",
    "riskDetailsTitle": "風險明細"
  },
  "PORTFOLIO_RISK_DASHBOARD_TEXT": {
    "title": "風險與暴露看板",
    "riskFlags": "風險旗標",
    "marketExposure": "市場暴露",
    "currencyExposure": "幣種暴露",
    "noExposure": "暫無暴露資料",
    "exposureUnavailable": "暴露不可用",
    "concentration": "個股集中",
    "sector": "行業集中",
    "drawdown": "回撤",
    "stopLoss": "停損",
    "aiSignal": "AI 訊號",
    "priceQuality": "價格品質",
    "active": "需處理",
    "stable": "正常",
    "unavailable": "不可用",
    "maxDrawdown": "最大回撤",
    "topPosition": "Top1",
    "topSector": "Top1",
    "triggered": "觸發",
    "near": "接近",
    "missingPrice": "缺價",
    "stalePrice": "過期價",
    "positions": "持股",
    "snapshotUnavailable": "持股快照不可用",
    "snapshotUnavailableDescription": "無法確認持股數量或估值，請重新整理重試。",
    "statusWatch": "注意",
    "statusAlert": "警示"
  },
  "PORTFOLIO_LIMITATION_LABELS": {
    "realtime_quote_best_effort": "即時行情為盡力取得",
    "fx_and_cost_basis_partial": "匯率與成本基礎為部分口徑",
    "sector_and_risk_metrics_limited": "行業與風險指標覆蓋有限"
  },
  "PORTFOLIO_SIDE_LABELS": {
    "buy": "買入",
    "sell": "賣出"
  },
  "PORTFOLIO_CASH_DIRECTION_LABELS": {
    "in": "流入",
    "out": "流出"
  },
  "PORTFOLIO_CORPORATE_ACTION_LABELS": {
    "cash_dividend": "現金分紅",
    "split_adjustment": "拆並股調整"
  }
};
