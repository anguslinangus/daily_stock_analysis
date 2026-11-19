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
    "running": "回測中…",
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
    "unable": "無法評估",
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
    "title": "警示規則",
    "subtitle": "{total} 條規則",
    "enabledFilter": "啟停狀態",
    "alertTypeFilter": "規則類型",
    "loadingRules": "正在載入規則",
    "emptyTitle": "暫無警示規則",
    "emptyDescription": "已建立的警示規則會列在這裡，可按啟停狀態與類型篩選；用「建立警示規則」表單新增第一條。",
    "rule": "規則",
    "target": "目標",
    "type": "類型",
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
    "testing": "測試中…",
    "disabling": "停用中…",
    "enabling": "啟用中…",
    "disable": "停用",
    "enable": "啟用",
    "delete": "刪除",
    "cancel": "取消",
    "scoreDropAtLeast": "Score 下降 >= {value}",
    "deleteAria": "刪除 {name}",
    "deleteTitle": "刪除警示規則",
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
      "label": "全部類型"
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
    "cardTitle": "建立警示規則",
    "cardSubtitle": "Web 警示中心",
    "ruleName": "規則名稱",
    "ruleNamePlaceholder": "可選，例如 茅台價格突破",
    "targetScope": "目標範圍",
    "targetCode": "標的代碼",
    "target": "目標",
    "marketRegion": "市場區域",
    "account": "帳戶",
    "ruleType": "規則類型",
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
    "creating": "建立中…",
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
    "description": "組合快照、手動輸入、CSV 匯入與風險分析（支援全組合 / 單帳戶切換）",
    "accountView": "帳戶檢視",
    "allAccounts": "全部帳戶",
    "costMethod": "成本口徑",
    "fifo": "先進先出（FIFO）",
    "avg": "均價成本（AVG）",
    "collapseCreate": "收起新建",
    "createAccount": "新增帳戶",
    "deleteAccount": "刪除帳戶",
    "deletingAccount": "刪除中…",
    "deleteAccountTitle": "刪除持股帳戶",
    "deleteAccountConfirm": "確認刪除",
    "deleteAccountMessage": "確認刪除帳戶 {name}（#{id}）嗎？刪除後該帳戶會從預設列表、快照、風險和輸入入口隱藏；歷史流水不會物理刪除。",
    "refreshing": "重新整理中…",
    "refreshData": "重新整理資料",
    "noAccounts": "還沒有可用帳戶，請先建立帳戶後再輸入交易或匯入 CSV。",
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
    "fxMissing": "匯率缺失",
    "fxUnconverted": "含未換算金額（匯率缺失）",
    "fxRefreshResult": "匯率重新整理結果",
    "positionsTitle": "持股明細",
    "countItems": "共 {count} 項",
    "noPositionsTitle": "目前無持股資料",
    "noPositionsDescription": "輸入交易或匯入 CSV 後，這裡會展示按帳戶彙總的持股明細。",
    "account": "帳戶",
    "code": "代碼",
    "quantity": "數量",
    "avgCost": "均價",
    "lastPrice": "現價",
    "marketValue": "市值",
    "unrealizedPnl": "未實現盈虧",
    "returnPct": "收益率",
    "action": "操作",
    "submitting": "提交中…",
    "analyze": "分析",
    "sectorConcentration": "行業集中度分佈",
    "positionConcentrationFallback": "行業資料暫不可用，目前展示個股集中度",
    "noConcentrationTitle": "暫無集中度資料",
    "noConcentrationDescription": "風險模組完成計算後，這裡會展示行業或個股維度的集中度分佈。",
    "displayScope": "展示口徑",
    "sectorDimension": "行業維度",
    "positionDimensionFallback": "個股維度（降級顯示）",
    "sectorAlert": "板塊集中度警示",
    "topWeight": "Top1 權重",
    "yes": "是",
    "no": "否",
    "writeBlocked": "目前處於「全部帳戶」檢視。為避免誤寫，請先選擇一個具體帳戶後再進行手動輸入或 CSV 提交。",
    "drawdownMonitor": "回撤監控",
    "maxDrawdown": "最大回撤",
    "currentDrawdown": "目前回撤",
    "alert": "警示",
    "stopLossWarning": "停損接近警示",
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
    "alertSignals": "警示",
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
  },
  "PORTFOLIO_BROKER_NAMES": {
    "huatai": "華泰",
    "citic": "中信",
    "cmb": "招商"
  },
  "PORTFOLIO_ENTRY_TEXT": {
    "brokerListEmpty": "券商列表介面回傳為空，已回退為內建券商列表（華泰/中信/招商）。",
    "brokerListUnavailable": "券商列表介面不可用，已回退為內建券商列表（華泰/中信/招商）。",
    "brokerLabel": "{broker}（{name}）",
    "riskFallback": "風險資料取得失敗，已降級為僅展示快照資料。",
    "analysisSubmitted": "已提交 {symbol} 分析任務：{taskId}",
    "selectAccountForWrite": "請先在右上角選擇具體帳戶，再進行輸入或匯入提交。",
    "selectAccountForEventDelete": "請先在右上角選擇具體帳戶，再進行刪除修正。",
    "selectAccountForAccountDelete": "請先選擇具體帳戶，再刪除持股帳戶。",
    "accountNameRequired": "帳戶名稱不能為空。",
    "accountCreated": "帳戶建立成功，已自動切換到該帳戶。",
    "accountCreateFailedRetry": "建立帳戶失敗，請稍後重試。",
    "collapse": "收起",
    "autoSwitchHint": "建立後自動切換到該帳戶",
    "accountCreateFailedTitle": "建立帳戶失敗",
    "accountCreateSuccessTitle": "建立帳戶成功",
    "accountNamePlaceholder": "帳戶名稱（必填）",
    "brokerPlaceholder": "券商（可選，如 Demo/華泰）",
    "baseCurrencyPlaceholder": "基準幣",
    "marketCn": "市場：A 股（cn）",
    "marketHk": "市場：港股（hk）",
    "marketUs": "市場：美股（us）",
    "marketJp": "市場：日股（jp）",
    "marketKr": "市場：韓股（kr）",
    "marketTw": "市場：台股（tw）",
    "creatingAccount": "建立中…",
    "submitCreateAccount": "建立帳戶",
    "tradeEntryTitle": "手動輸入：交易",
    "symbolExamplePlaceholder": "股票代碼（例如 600519）",
    "quantityRequired": "數量（必填）",
    "priceRequired": "成交價（必填）",
    "feeOptional": "手續費（可選）",
    "taxOptional": "稅費（可選）",
    "feeHint": "手續費和稅費可留空，系統將按 0 處理。",
    "submitTrade": "提交交易",
    "cashEntryTitle": "手動輸入：資金流水",
    "amount": "金額",
    "currencyPlaceholder": "幣種（可選，預設 {currency}）",
    "accountBaseCurrency": "帳戶基準幣",
    "submitCash": "提交資金流水",
    "corporateEntryTitle": "手動輸入：公司行動",
    "symbol": "股票代碼",
    "dividendPerShare": "每股分紅",
    "splitRatio": "拆並股比例",
    "submitCorporate": "提交公司行動",
    "csvImportTitle": "券商 CSV 匯入",
    "chooseCsv": "選擇 CSV",
    "dryRunOnly": "僅預演（不寫入）",
    "parsing": "解析中…",
    "parseFile": "解析檔案",
    "committing": "提交中…",
    "commitImport": "提交匯入",
    "csvParseTitle": "CSV 解析結果",
    "csvParseSummary": "有效 {valid} 條，跳過 {skipped} 條，錯誤 {errors} 條。",
    "csvDryRunTitle": "CSV 預演結果",
    "csvCommitTitle": "CSV 提交結果",
    "csvCommitSummary": "{mode}：寫入 {inserted} 條，重複 {duplicate} 條，失敗 {failed} 條。",
    "dryRunCheck": "預演檢查",
    "actualWrite": "實際寫入",
    "eventsTitle": "事件記錄",
    "tradeEvents": "交易流水",
    "cashEvents": "資金流水",
    "corporateEvents": "公司行動",
    "loading": "載入中…",
    "refreshEvents": "重新整理流水",
    "filterBySymbol": "按股票代碼篩選",
    "allSides": "全部買賣方向",
    "allCashDirections": "全部資金方向",
    "allCorporateActions": "全部公司行動",
    "deleteBlockedHint": "刪除修正僅在單帳戶檢視可用。請先選擇具體帳戶後再刪除錯誤流水。",
    "deleteHint": "如有錯誤流水，可直接刪除後重新輸入。",
    "tradeEventRow": "{date} {side} {symbol} 數量={quantity} 價格={price}",
    "confirmDeleteTrade": "確認刪除 {date} 的{side}流水 {symbol}（數量 {quantity}，價格 {price}）嗎？",
    "confirmDeleteCash": "確認刪除 {date} 的資金流水（{direction} {amount} {currency}）嗎？",
    "confirmDeleteCorporate": "確認刪除 {date} 的公司行動 {action}（{symbol}）嗎？",
    "noEventsTitle": "暫無流水",
    "noEventsDescription": "調整篩選條件或先輸入一筆交易、資金流水或公司行動。",
    "pageIndicator": "第 {page} / {total} 頁",
    "previousPage": "上一頁",
    "nextPage": "下一頁",
    "deleteEventTitle": "刪除錯誤流水",
    "deleteEventDefault": "確認刪除這條流水嗎？",
    "deletingEvent": "刪除中…",
    "confirmDelete": "確認刪除",
    "priceMissing": "缺價",
    "realtimePrice": "即時價",
    "realtimePriceWithProvider": "即時價 · {provider}",
    "closePrice": "收盤價",
    "closePriceWithDate": "收盤價 · {date}",
    "unknownPriceSource": "未知來源",
    "fxRefreshDisabled": "匯率線上重新整理已被停用。",
    "fxNoPairs": "目前範圍無可重新整理的匯率對。",
    "fxRefreshed": "匯率已重新整理，共更新 {count} 對。",
    "fxSummary": "更新 {updated} 對，仍過期 {stale} 對，失敗 {failed} 對。",
    "fxPartiallyStale": "已嘗試重新整理，但仍有部分貨幣對使用 stale/fallback 匯率。{summary}",
    "fxIncomplete": "線上重新整理未完全成功。{summary}"
  },
  "MARKET_REVIEW_ROW_LABELS": {
    "stockName": "大盤復盤",
    "operationAdvice": "查看復盤",
    "trendPrediction": "大盤復盤"
  },
  "DATA_CENTER_STATUS_LABELS": {
    "ok": "正常",
    "partial": "部分可用",
    "degraded": "降級",
    "stale": "已過期",
    "unknown": "未知",
    "unavailable": "不可用",
    "unconfigured": "未設定"
  },
  "DATA_CENTER_WARNING_LABELS": {
    "runtime_probe_not_performed": "尚未探測執行狀態",
    "provider_not_initialized": "資料來源未初始化",
    "provider_marked_unavailable": "資料來源已標記為不可用",
    "priority_empty": "資料來源優先順序為空",
    "realtime_quote_disabled": "即時行情已關閉",
    "fundamental_pipeline_disabled": "基本面管線已關閉",
    "agent_event_monitor_disabled": "Agent 事件監控已關閉",
    "agent_event_monitor_not_running": "Agent 事件監控未執行",
    "tickflow_configured_but_not_in_realtime_priority": "TickFlow 已設定但未加入即時行情優先順序",
    "source_status": "{source} 狀態：{status}"
  },
  "CHAT_QUICK_QUESTION_TEXT": {
    "chanMoutai": {
      "label": "用纏論分析茅台",
      "stockName": "貴州茅台"
    },
    "waveCatl": {
      "label": "波浪理論看寧德時代",
      "stockName": "寧德時代"
    },
    "trendByd": {
      "label": "分析比亞迪趨勢",
      "stockName": "比亞迪"
    },
    "boxSmic": {
      "label": "用箱體震盪分析 A 股中芯國際 688981",
      "stockName": "中芯國際"
    },
    "trendTencent": {
      "label": "分析騰訊 hk00700",
      "stockName": "騰訊控股"
    },
    "emotionEastmoney": {
      "label": "用情緒週期分析東方財富",
      "stockName": "東方財富"
    }
  },
  "AGENT_SKILL_LABELS": {
    "bottom_volume": {
      "name": "底部放量",
      "description": "檢測長期下跌後底部放量訊號，潛在趨勢反轉訊號。"
    },
    "box_oscillation": {
      "name": "箱體震盪",
      "description": "識別價格箱體區間，在箱底買入、箱頂減碼，適用於橫盤震盪行情。"
    },
    "bull_trend": {
      "name": "預設多頭趨勢",
      "description": "預設個股分析優先策略，識別多頭排列、趨勢延續與回踩低吸機會。"
    },
    "chan_theory": {
      "name": "纏論",
      "description": "基於纏論筆、線段、中樞結構，判斷趨勢級別、買賣點與背馳訊號。"
    },
    "dragon_head": {
      "name": "龍頭策略",
      "description": "板塊輪動中識別龍頭股。適用於板塊啟動或行業催化劑出現時。"
    },
    "emotion_cycle": {
      "name": "情緒週期",
      "description": "基於市場情緒、週轉率與量價結構，識別情緒低點（恐慌底）與情緒高點（狂熱頂），逆情緒佈局。"
    },
    "event_driven": {
      "name": "事件驅動",
      "description": "圍繞業績、政策、併購、訂單、產品發表等事件，評估催化強度、兌現機率和風險邊界。"
    },
    "expectation_repricing": {
      "name": "預期重估",
      "description": "分析業績預期、政策預期和估值預期的變化，尋找預期差修復或預期過熱後的回落風險。"
    },
    "growth_quality": {
      "name": "成長品質",
      "description": "結合收入利潤增長、ROE、現金流和行業空間，識別高品質成長股與成長失速風險。"
    },
    "hot_theme": {
      "name": "熱點題材",
      "description": "追蹤政策、產業和市場熱點，判斷題材強度、板塊擴散和個股相對強弱。"
    },
    "ma_golden_cross": {
      "name": "均線黃金交叉",
      "description": "檢測均線黃金交叉配合量能確認訊號，經典的趨勢反轉/延續訊號。"
    },
    "one_yang_three_yin": {
      "name": "一陽夾三陰",
      "description": "檢測一陽夾三陰K線整理形態，趨勢延續入場訊號。"
    },
    "shrink_pullback": {
      "name": "縮量回踩",
      "description": "檢測縮量回踩均線支撐訊號，趨勢延續的理想入場點。"
    },
    "volume_breakout": {
      "name": "放量突破",
      "description": "檢測放量突破阻力位訊號。適用於股價接近已知阻力位時。"
    },
    "wave_theory": {
      "name": "波浪理論",
      "description": "基於艾略特波浪理論的推動浪與調整浪結構，判斷目前所處浪型與潛在目標價。"
    }
  },
  "SCREENING_STRATEGY_LABELS": {
    "balanced_alpha": {
      "name": "均衡多因子",
      "description": "綜合估值、資金、動量、穩定性的通用候選發現策略"
    },
    "blue_chip_income": {
      "name": "藍籌收益品質",
      "description": "面向高流動性大盤藍籌的收益品質候選，強調合理估值、穩定成交和防守型持有體驗"
    },
    "capital_heat": {
      "name": "資金熱度",
      "description": "資金活躍、量價同步但未極端過熱的短線候選"
    },
    "dual_low": {
      "name": "雙低選股",
      "description": "偏穩健的低估值篩選策略，疊加當日活躍度與形態確認，避免長期只命中靜態低估值票"
    },
    "low_volatility_quality": {
      "name": "低波品質",
      "description": "偏防守的品質型候選，優先選擇波動較低、回撤淺、估值不過熱且資料品質可靠的股票"
    },
    "momentum_quality": {
      "name": "趨勢品質",
      "description": "兼顧趨勢確認和基本面品質的中線候選發現"
    },
    "oversold_reversal": {
      "name": "超跌反轉",
      "description": "跌幅可控、流動性仍在、具備修復觀察價值的反轉候選"
    },
    "quality_value": {
      "name": "穩健價值",
      "description": "估值合理、流動性充足、波動不過熱，並要求有溫和活躍度確認的穩健候選"
    },
    "shrink_pullback": {
      "name": "縮量回踩",
      "description": "上升趨勢中縮量回踩均線支撐，趨勢延續的入場機會"
    },
    "volume_breakout": {
      "name": "放量突破",
      "description": "成交量放大突破關鍵阻力位，趨勢啟動訊號"
    }
  },
  "SCREENING_EXPLANATION_SOURCE_LABELS": {
    "screening": "選股規則",
    "llm": "模型",
    "realtime_quote": "即時行情",
    "legacy_result": "歷史結果",
    "post_analyzer": "後分析：{name}",
    "unknown": "未知"
  },
  "SCREENING_EXPLANATION_QUALITY_LABELS": {
    "observed": "已觀測",
    "inferred": "推斷",
    "unknown": "未知",
    "ok": "完整",
    "partial": "部分"
  },
  "STOCK_SUGGESTION_MARKET_LABELS": {
    "CN": "A股",
    "HK": "港股",
    "US": "美股",
    "JP": "日股",
    "KR": "韓股",
    "INDEX": "指數",
    "ETF": "ETF",
    "BSE": "北交所"
  },
  "STOCK_SUGGESTION_MATCH_LABELS": {
    "exact": "精確",
    "prefix": "前綴",
    "contains": "包含",
    "fuzzy": "模糊"
  },
  "REPORT_TYPE_LABELS": {
    "simple": "普通",
    "detailed": "標準",
    "full": "完整",
    "brief": "簡版",
    "market_review": "大盤"
  },
  "SETTINGS_DOC_LINK_LABELS": {
    "AnalysisContextPack P6 文档、迁移与回滚": "AnalysisContextPack P6 文件、遷移與回滾",
    "LLM 服务商配置速查": "LLM 服務商設定速查",
    "LLM 配置指南": "LLM 設定指南",
    "LLM 配置指南：YAML 模式": "LLM 設定指南：YAML 模式",
    "LLM 配置指南：渠道模式": "LLM 設定指南：通道模式",
    "LLM 配置指南：问股可见对话上下文压缩": "LLM 設定指南：問股可見對話上下文壓縮",
    "LiteLLM OpenAI-compatible（官方）": "LiteLLM OpenAI-compatible（官方）",
    "LiteLLM Providers（官方）": "LiteLLM Providers（官方）",
    "LiteLLM config（官方）": "LiteLLM config（官方）",
    "LiteLLM model_list（官方）": "LiteLLM model_list（官方）",
    "LiteLLM proxy config（官方）": "LiteLLM proxy config（官方）",
    "OpenAI 请求与鉴权（官方）": "OpenAI 請求與驗證（官方）",
    "Tushare 股票列表指南": "Tushare 股票列表指南",
    "云服务器访问 WebUI": "雲伺服器存取 WebUI",
    "告警中心文档": "警示中心文件",
    "完整指南：AI 模型配置": "完整指南：AI 模型設定",
    "完整指南：Agent 配置": "完整指南：Agent 設定",
    "完整指南：Discord": "完整指南：Discord",
    "完整指南：Telegram": "完整指南：Telegram",
    "完整指南：WebUI 与 API": "完整指南：WebUI 與 API",
    "完整指南：其他配置": "完整指南：其他設定",
    "完整指南：回测配置": "完整指南：回測設定",
    "完整指南：搜索服务配置": "完整指南：搜尋服務設定",
    "完整指南：数据源配置": "完整指南：資料來源設定",
    "完整指南：环境变量完整列表": "完整指南：環境變數完整列表",
    "完整指南：自定义 Webhook": "完整指南：自訂 Webhook",
    "完整指南：通知渠道配置": "完整指南：通知通道設定",
    "完整指南：邮件": "完整指南：郵件",
    "完整指南：飞书通知配置": "完整指南：飛書通知設定",
    "数据源配置指南": "資料來源設定指南",
    "选股说明": "選股說明",
    "通知渠道与路由": "通知通道與路由",
    "飞书机器人配置专题": "飛書機器人設定專題",
    "Full guide: configuration": "完整指南：其他設定",
    "TickPlus (Recommended) — Register": "TickPlus（推薦）— 註冊"
  },
  "CURRENCY_FORMAT_TEXT": {
    "yi": "億",
    "wan": "萬",
    "fxStale": "匯率過期",
    "fxMissing": "無匯率",
    "equivalentWrap": "{native}（{equivalent}）"
  }
};
