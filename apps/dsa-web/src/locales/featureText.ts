import type { BacktestPhaseFilter } from '../types/backtest';
import type { AlertTargetScope, AlertType, MarketLightStatus, MarketRegion, PortfolioStopLossMode, StoredMarketRegion } from '../types/alerts';
import type { PortfolioCashDirection, PortfolioCorporateActionType, PortfolioSide } from '../types/portfolio';
import { formatUiText, type UiLanguage } from '../i18n/uiText';

import { FEATURE_TEXT_ZH_TW } from './featureText.zhTW.generated';

type Option<T extends string = string> = { value: T; label: string };

/**
 * 為 { zh, en } 文案補上 'zh-TW'：取自 featureText.zhTW.generated.ts（由 zh 經腳本轉換），
 * 生成檔缺少該項時回退 zh。
 */
function withZhTw<V extends { zh: unknown }>(name: string, value: V): V & { 'zh-TW': V['zh'] } {
  const generated = FEATURE_TEXT_ZH_TW[name] as V['zh'] | undefined;
  return { ...value, 'zh-TW': generated ?? value.zh };
}
const alertTypes: AlertType[] = ['price_cross', 'price_change_percent', 'volume_spike', 'ma_price_cross', 'rsi_threshold', 'macd_cross', 'kdj_cross', 'cci_threshold', 'portfolio_stop_loss', 'portfolio_concentration', 'portfolio_drawdown', 'portfolio_price_stale', 'market_light_status', 'market_light_score_drop'];
const symbolAlertTypes = alertTypes.slice(0, 8);
const portfolioAlertTypes = alertTypes.slice(8, 12);
const marketAlertTypes = alertTypes.slice(12);

export const BACKTEST_TEXT = withZhTw('BACKTEST_TEXT', {
  zh: { codePlaceholder: '按股票代码筛选（留空表示全部）', filter: '筛选', evalWindow: '评估窗口', phase: '阶段', startDate: '开始日期', startDateAria: '分析开始日期', endDate: '结束日期', endDateAria: '分析结束日期', oneDayValidation: '1 日验证', forceRerun: '强制重跑', running: '回测中…', runBacktest: '运行回测', oneDayModeDescription: '1 日验证模式会用下一个交易日收盘表现校验 AI 预测。', windowModeDescription: '将评估窗口设为 1，可查看 AI 预测与下一个交易日收盘表现的匹配情况。', overallPerformance: '整体表现', noMetricsTitle: '暂无指标', noMetricsDescription: '运行回测后会生成组合级表现指标。', loadingResults: '正在加载结果...', noResultsTitle: '暂无结果', noResultsDescription: '运行回测后可评估历史分析准确性。', noResultsNextStep: '选择股票与日期后按「运行回测」。', parameters: '回测参数', nextDayValidation: '次日验证', resultSet: '结果集', allStocks: '全部股票', filteredStock: '筛选 {code}', dayWindow: '{days} 日窗口', fromDate: '自 {date}', toDate: '至 {date}', stock: '股票', analysisDate: '分析日期', aiPrediction: 'AI 预测', actualPerformance: '实际表现', windowReturn: '窗口收益', accuracy: '准确性', directionMatch: '方向匹配', result: '结果', status: '状态', totalPage: '共 {total} 条结果 · 第 {page} / {pages} 页', directionAccuracy: '方向准确率', winRate: '胜率', avgSimulatedReturn: '平均模拟收益', avgStockReturn: '平均个股收益', stopLossTriggerRate: '止损触发率', takeProfitTriggerRate: '止盈触发率', avgDaysToFirstHit: '平均命中天数', evaluationCount: '评估数', outcomeSummary: '盈 / 亏 / 中', phaseDistribution: '阶段分布：{text}', processed: '已处理:', saved: '已保存:', completed: '已完成:', insufficient: '数据不足:', errors: '错误:', yes: '是', no: '否', unknown: '未知' },
  en: { codePlaceholder: 'Stock code (optional)', filter: 'Filter', evalWindow: 'Evaluation window', phase: 'Phase', startDate: 'Start date', startDateAria: 'Analysis start date', endDate: 'End date', endDateAria: 'Analysis end date', oneDayValidation: '1D validation', forceRerun: 'Force rerun', running: 'Backtesting…', runBacktest: 'Run backtest', oneDayModeDescription: '1D validation checks AI predictions against the next trading day close.', windowModeDescription: 'Set the evaluation window to 1 to compare AI predictions with the next trading day close.', overallPerformance: 'Overall performance', noMetricsTitle: 'No metrics', noMetricsDescription: 'Portfolio-level performance metrics appear after a backtest runs.', loadingResults: 'Loading results...', noResultsTitle: 'No results', noResultsDescription: 'Run a backtest to evaluate historical analysis accuracy.', noResultsNextStep: 'Pick a stock and dates, then run the backtest.', parameters: 'Backtest parameters', nextDayValidation: 'Next-day validation', resultSet: 'Result set', allStocks: 'All stocks', filteredStock: 'Filtered {code}', dayWindow: '{days}-day window', fromDate: 'from {date}', toDate: 'to {date}', stock: 'Stock', analysisDate: 'Analysis date', aiPrediction: 'AI prediction', actualPerformance: 'Actual performance', windowReturn: 'Window return', accuracy: 'Accuracy', directionMatch: 'Direction match', result: 'Result', status: 'Status', totalPage: '{total} results · Page {page} / {pages}', directionAccuracy: 'Direction accuracy', winRate: 'Win rate', avgSimulatedReturn: 'Avg simulated return', avgStockReturn: 'Avg stock return', stopLossTriggerRate: 'Stop-loss trigger rate', takeProfitTriggerRate: 'Take-profit trigger rate', avgDaysToFirstHit: 'Avg days to first hit', evaluationCount: 'Evaluations', outcomeSummary: 'Win / Loss / Neutral', phaseDistribution: 'Phase breakdown: {text}', processed: 'Processed:', saved: 'Saved:', completed: 'Completed:', insufficient: 'Insufficient:', errors: 'Errors:', yes: 'Yes', no: 'No', unknown: 'Unknown' },
} as const);

export const BACKTEST_PHASE_FILTER_OPTIONS: Record<UiLanguage, Array<Option<BacktestPhaseFilter>>> = withZhTw('BACKTEST_PHASE_FILTER_OPTIONS', {
  zh: [{ value: 'all', label: '全部阶段' }, { value: 'premarket', label: '盘前' }, { value: 'intraday', label: '盘中' }, { value: 'postmarket', label: '盘后' }, { value: 'unknown', label: '未知' }],
  en: [{ value: 'all', label: 'All phases' }, { value: 'premarket', label: 'Pre-market' }, { value: 'intraday', label: 'Intraday' }, { value: 'postmarket', label: 'Post-market' }, { value: 'unknown', label: 'Unknown' }],
});
export const BACKTEST_PHASE_LABELS: Record<UiLanguage, Record<string, string>> = withZhTw('BACKTEST_PHASE_LABELS', { zh: { premarket: '盘前', intraday: '盘中', postmarket: '盘后', unknown: '未知' }, en: { premarket: 'Pre-market', intraday: 'Intraday', postmarket: 'Post-market', unknown: 'Unknown' } });
export const BACKTEST_OUTCOME_LABELS: Record<UiLanguage, Record<string, string>> = withZhTw('BACKTEST_OUTCOME_LABELS', { zh: { win: '盈利', loss: '亏损', neutral: '中性' }, en: { win: 'Win', loss: 'Loss', neutral: 'Neutral' } });
export const BACKTEST_STATUS_LABELS: Record<UiLanguage, Record<string, string>> = withZhTw('BACKTEST_STATUS_LABELS', { zh: { completed: '已完成', insufficient: '数据不足', insufficient_data: '数据不足', unable: '无法评估', error: '错误' }, en: { completed: 'Completed', insufficient: 'Insufficient data', insufficient_data: 'Insufficient data', unable: 'Unable to evaluate', error: 'Error' } });
export const BACKTEST_MOVEMENT_LABELS: Record<UiLanguage, Record<string, string>> = withZhTw('BACKTEST_MOVEMENT_LABELS', { zh: { up: '上涨', down: '下跌', flat: '持平' }, en: { up: 'Up', down: 'Down', flat: 'Flat' } });
export const BACKTEST_DIRECTION_EXPECTED_LABELS: Record<UiLanguage, Record<string, string>> = withZhTw('BACKTEST_DIRECTION_EXPECTED_LABELS', { zh: { long: '做多', cash: '空仓', up: '看涨', down: '看跌', not_down: '不看跌', flat: '持平' }, en: { long: 'Long', cash: 'Cash', up: 'Bullish', down: 'Bearish', not_down: 'Not bearish', flat: 'Flat' } });

export const ALERT_TYPE_LABELS: Record<UiLanguage, Record<AlertType, string>> = withZhTw('ALERT_TYPE_LABELS', {
  zh: { price_cross: '价格突破', price_change_percent: '涨跌幅', volume_spike: '成交量放大', ma_price_cross: '价格均线穿越', rsi_threshold: 'RSI 阈值', macd_cross: 'MACD 金叉/死叉', kdj_cross: 'KDJ 金叉/死叉', cci_threshold: 'CCI 阈值', portfolio_stop_loss: '组合止损', portfolio_concentration: '组合集中度', portfolio_drawdown: '组合回撤', portfolio_price_stale: '组合价格状态', market_light_status: '大盘红绿灯状态', market_light_score_drop: '大盘红绿灯分数下降' },
  en: { price_cross: 'Price crossing', price_change_percent: 'Price change', volume_spike: 'Volume spike', ma_price_cross: 'Price/MA crossing', rsi_threshold: 'RSI threshold', macd_cross: 'MACD cross', kdj_cross: 'KDJ cross', cci_threshold: 'CCI threshold', portfolio_stop_loss: 'Portfolio stop loss', portfolio_concentration: 'Portfolio concentration', portfolio_drawdown: 'Portfolio drawdown', portfolio_price_stale: 'Portfolio price status', market_light_status: 'Market traffic light status', market_light_score_drop: 'Market traffic light score drop' },
});
export const ALERT_SEVERITY_LABELS: Record<UiLanguage, Record<string, string>> = withZhTw('ALERT_SEVERITY_LABELS', { zh: { info: '提示', warning: '警告', critical: '严重' }, en: { info: 'Info', warning: 'Warning', critical: 'Critical' } });
export const ALERT_SCOPE_LABELS: Record<UiLanguage, Record<AlertTargetScope, string>> = withZhTw('ALERT_SCOPE_LABELS', { zh: { single_symbol: '单标的', watchlist: '自选股', portfolio_holdings: '持仓标的', portfolio_account: '持仓账户', market: '大盘市场' }, en: { single_symbol: 'Single symbol', watchlist: 'Watchlist', portfolio_holdings: 'Portfolio holdings', portfolio_account: 'Portfolio account', market: 'Market' } });
/** 含既有規則的 cn（只讀顯示為已停用）；可選選項見 ALERT_MARKET_REGION_OPTIONS。 */
export const ALERT_MARKET_REGION_LABELS: Record<UiLanguage, Record<StoredMarketRegion, string>> = withZhTw('ALERT_MARKET_REGION_LABELS', { zh: { cn: '陆股（已停用）', hk: '港股', us: '美股' }, en: { cn: 'CN (retired)', hk: 'Hong Kong', us: 'US' } });
export const ALERT_MARKET_LIGHT_STATUS_LABELS: Record<UiLanguage, Record<MarketLightStatus, string>> = withZhTw('ALERT_MARKET_LIGHT_STATUS_LABELS', { zh: { yellow: '黄灯', red: '红灯' }, en: { yellow: 'Yellow', red: 'Red' } });
export const ALERT_DIRECTION_LABELS = withZhTw('ALERT_DIRECTION_LABELS', {
  zh: { abovePrice: '上破', belowPrice: '下破', upChange: '上涨', downChange: '下跌', aboveThreshold: '上穿', belowThreshold: '下穿', bullishCross: '金叉', bearishCross: '死叉', stopLossNear: '接近止损', stopLossBreach: '已触发止损' },
  en: { abovePrice: 'above', belowPrice: 'below', upChange: 'up', downChange: 'down', aboveThreshold: 'above', belowThreshold: 'below', bullishCross: 'bullish cross', bearishCross: 'bearish cross', stopLossNear: 'Near stop loss', stopLossBreach: 'Stop loss breached' },
} as const);
export const ALERT_LIST_TEXT = withZhTw('ALERT_LIST_TEXT', {
  zh: { title: '告警规则', subtitle: '{total} 条规则', enabledFilter: '启停状态', alertTypeFilter: '规则类型', loadingRules: '正在加载规则', emptyTitle: '暂无告警规则', emptyDescription: '已创建的告警规则会列在这里，可按启停状态与类型筛选；用「创建告警规则」表单新增第一条。', rule: '规则', target: '目标', type: '类型', parameters: '参数', status: '状态', cooldown: '冷却', updatedAt: '更新时间', action: '操作', source: '来源：{source}', allAccounts: '全部账户', accountTarget: '账户 {target}', enabled: '已启用', disabled: '已停用', coolingDown: '冷却中', notCoolingDown: '未冷却', childTargetCooldown: '子目标见触发历史', test: '测试', testing: '测试中…', disabling: '停用中…', enabling: '启用中…', disable: '停用', enable: '启用', delete: '删除', cancel: '取消', scoreDropAtLeast: 'Score 下降 >= {value}', deleteAria: '删除 {name}', deleteTitle: '删除告警规则', deleteMessage: '确认删除「{name}」吗？该操作不会删除已有触发历史。' },
  en: { title: 'Alert rules', subtitle: '{total} rules', enabledFilter: 'Status', alertTypeFilter: 'Rule type', loadingRules: 'Loading rules', emptyTitle: 'No alert rules', emptyDescription: 'Rules you create are listed here and can be filtered by status and type. Use the Create alert rule form to add the first one.', rule: 'Rule', target: 'Target', type: 'Type', parameters: 'Parameters', status: 'Status', cooldown: 'Cooldown', updatedAt: 'Updated', action: 'Actions', source: 'Source: {source}', allAccounts: 'All accounts', accountTarget: 'Account {target}', enabled: 'Enabled', disabled: 'Disabled', coolingDown: 'Cooling down', notCoolingDown: 'Not cooling down', childTargetCooldown: 'Per-target cooldowns are in trigger history', test: 'Test', testing: 'Testing…', disabling: 'Disabling…', enabling: 'Enabling…', disable: 'Disable', enable: 'Enable', delete: 'Delete', cancel: 'Cancel', scoreDropAtLeast: 'Score drop >= {value}', deleteAria: 'Delete {name}', deleteTitle: 'Delete alert rule', deleteMessage: 'Delete "{name}"? Existing trigger history will be kept.' },
} as const);
export const ALERT_ENABLED_FILTER_OPTIONS: Record<UiLanguage, Array<Option<'all' | 'enabled' | 'disabled'>>> = withZhTw('ALERT_ENABLED_FILTER_OPTIONS', { zh: [{ value: 'all', label: '全部状态' }, { value: 'enabled', label: '已启用' }, { value: 'disabled', label: '已停用' }], en: [{ value: 'all', label: 'All statuses' }, { value: 'enabled', label: 'Enabled' }, { value: 'disabled', label: 'Disabled' }] });
export const ALERT_TYPE_FILTER_OPTIONS: Record<UiLanguage, Array<Option<'all' | AlertType>>> = withZhTw('ALERT_TYPE_FILTER_OPTIONS', { zh: [{ value: 'all', label: '全部类型' }, ...alertTypes.map((value) => ({ value, label: ALERT_TYPE_LABELS.zh[value] }))], en: [{ value: 'all', label: 'All types' }, ...alertTypes.map((value) => ({ value, label: ALERT_TYPE_LABELS.en[value] }))] });
export const ALERT_FORM_TEXT = withZhTw('ALERT_FORM_TEXT', {
  zh: { accountLoadFailed: '账户加载失败', allAccounts: '全部账户', cardTitle: '创建告警规则', cardSubtitle: 'Web 告警中心', ruleName: '规则名称', ruleNamePlaceholder: '可选，例如 苹果价格突破', targetScope: '目标范围', targetCode: '标的代码', target: '目标', marketRegion: '市场区域', account: '账户', ruleType: '规则类型', severity: '严重级别', direction: '方向', priceThreshold: '价格阈值', changePctThreshold: '涨跌幅阈值（%）', volumeMultiplier: '成交量放大倍数', crossDirection: '交叉方向', thresholdDirection: '阈值方向', maDirection: '穿越方向', maWindow: '均线周期', rsiPeriod: 'RSI 周期', rsiThreshold: 'RSI 阈值', fastPeriod: '快线周期', slowPeriod: '慢线周期', signalPeriod: '信号周期', kdjPeriod: 'KDJ 周期', kPeriod: 'K 平滑周期', dPeriod: 'D 平滑周期', cciPeriod: 'CCI 周期', cciThreshold: 'CCI 阈值', stopLossMode: '止损模式', triggerStatus: '触发状态', scoreDropThreshold: 'Score 下降阈值', enableAfterCreate: '创建后立即启用', creating: '创建中…', create: '创建规则', positiveNumber: '{label}必须是大于 0 的数字', integerRange: '{label}必须是 {min} 到 {max} 的整数', required: '{label}不能为空', finiteNumber: '{label}必须是有效数字', rsiRange: 'RSI 阈值必须在 0 到 100 之间', requiredBarsLimit: '{label} 周期组合需要 {requiredBars} 根日线，最多支持 {max} 根', fastLessThanSlow: '快线周期必须小于慢线周期', noMarketStatus: '至少选择一个红绿灯状态', invalidStockCode: '股票代码格式不正确' },
  en: { accountLoadFailed: 'Account loading failed', allAccounts: 'All accounts', cardTitle: 'Create alert rule', cardSubtitle: 'Web alert center', ruleName: 'Rule name', ruleNamePlaceholder: 'Optional, e.g. Apple price crossing', targetScope: 'Target scope', targetCode: 'Symbol', target: 'Target', marketRegion: 'Market region', account: 'Account', ruleType: 'Rule type', severity: 'Severity', direction: 'Direction', priceThreshold: 'Price threshold', changePctThreshold: 'Change threshold (%)', volumeMultiplier: 'Volume multiplier', crossDirection: 'Cross direction', thresholdDirection: 'Threshold direction', maDirection: 'Cross direction', maWindow: 'MA window', rsiPeriod: 'RSI period', rsiThreshold: 'RSI threshold', fastPeriod: 'Fast period', slowPeriod: 'Slow period', signalPeriod: 'Signal period', kdjPeriod: 'KDJ period', kPeriod: 'K smoothing period', dPeriod: 'D smoothing period', cciPeriod: 'CCI period', cciThreshold: 'CCI threshold', stopLossMode: 'Stop-loss mode', triggerStatus: 'Trigger status', scoreDropThreshold: 'Score drop threshold', enableAfterCreate: 'Enable immediately', creating: 'Creating…', create: 'Create rule', positiveNumber: '{label} must be a number greater than 0', integerRange: '{label} must be an integer from {min} to {max}', required: '{label} is required', finiteNumber: '{label} must be a valid number', rsiRange: 'RSI threshold must be between 0 and 100', requiredBarsLimit: '{label} requires {requiredBars} daily bars, up to {max} are supported', fastLessThanSlow: 'Fast period must be less than slow period', noMarketStatus: 'Select at least one traffic light status', invalidStockCode: 'Invalid stock code format' },
} as const);
export const ALERT_SYMBOL_TYPE_OPTIONS: Record<UiLanguage, Array<Option<AlertType>>> = withZhTw('ALERT_SYMBOL_TYPE_OPTIONS', { zh: symbolAlertTypes.map((value) => ({ value, label: ALERT_TYPE_LABELS.zh[value] })), en: symbolAlertTypes.map((value) => ({ value, label: ALERT_TYPE_LABELS.en[value] })) });
export const ALERT_PORTFOLIO_TYPE_OPTIONS: Record<UiLanguage, Array<Option<AlertType>>> = withZhTw('ALERT_PORTFOLIO_TYPE_OPTIONS', { zh: portfolioAlertTypes.map((value) => ({ value, label: ALERT_TYPE_LABELS.zh[value] })), en: portfolioAlertTypes.map((value) => ({ value, label: ALERT_TYPE_LABELS.en[value] })) });
export const ALERT_MARKET_TYPE_OPTIONS: Record<UiLanguage, Array<Option<AlertType>>> = withZhTw('ALERT_MARKET_TYPE_OPTIONS', { zh: marketAlertTypes.map((value) => ({ value, label: ALERT_TYPE_LABELS.zh[value] })), en: marketAlertTypes.map((value) => ({ value, label: ALERT_TYPE_LABELS.en[value] })) });
export const ALERT_TARGET_SCOPE_OPTIONS: Record<UiLanguage, Array<Option<AlertTargetScope>>> = withZhTw('ALERT_TARGET_SCOPE_OPTIONS', { zh: Object.entries(ALERT_SCOPE_LABELS.zh).map(([value, label]) => ({ value: value as AlertTargetScope, label })), en: Object.entries(ALERT_SCOPE_LABELS.en).map(([value, label]) => ({ value: value as AlertTargetScope, label })) });
export const ALERT_SEVERITY_OPTIONS: Record<UiLanguage, Array<Option<'info' | 'warning' | 'critical'>>> = withZhTw('ALERT_SEVERITY_OPTIONS', { zh: Object.entries(ALERT_SEVERITY_LABELS.zh).map(([value, label]) => ({ value: value as 'info' | 'warning' | 'critical', label })), en: Object.entries(ALERT_SEVERITY_LABELS.en).map(([value, label]) => ({ value: value as 'info' | 'warning' | 'critical', label })) });
export const ALERT_PRICE_DIRECTION_OPTIONS: Record<UiLanguage, Array<Option<'above' | 'below'>>> = withZhTw('ALERT_PRICE_DIRECTION_OPTIONS', { zh: [{ value: 'above', label: '上破' }, { value: 'below', label: '下破' }], en: [{ value: 'above', label: 'Crosses above' }, { value: 'below', label: 'Crosses below' }] });
export const ALERT_CHANGE_DIRECTION_OPTIONS: Record<UiLanguage, Array<Option<'up' | 'down'>>> = withZhTw('ALERT_CHANGE_DIRECTION_OPTIONS', { zh: [{ value: 'up', label: '上涨达到' }, { value: 'down', label: '下跌达到' }], en: [{ value: 'up', label: 'Rises by' }, { value: 'down', label: 'Falls by' }] });
export const ALERT_THRESHOLD_DIRECTION_OPTIONS: Record<UiLanguage, Array<Option<'above' | 'below'>>> = withZhTw('ALERT_THRESHOLD_DIRECTION_OPTIONS', { zh: [{ value: 'above', label: '上穿' }, { value: 'below', label: '下穿' }], en: [{ value: 'above', label: 'Crosses above' }, { value: 'below', label: 'Crosses below' }] });
export const ALERT_CROSS_DIRECTION_OPTIONS: Record<UiLanguage, Array<Option<'bullish_cross' | 'bearish_cross'>>> = withZhTw('ALERT_CROSS_DIRECTION_OPTIONS', { zh: [{ value: 'bullish_cross', label: '金叉' }, { value: 'bearish_cross', label: '死叉' }], en: [{ value: 'bullish_cross', label: 'Bullish cross' }, { value: 'bearish_cross', label: 'Bearish cross' }] });
export const ALERT_STOP_LOSS_MODE_OPTIONS: Record<UiLanguage, Array<Option<PortfolioStopLossMode>>> = withZhTw('ALERT_STOP_LOSS_MODE_OPTIONS', { zh: [{ value: 'near', label: '接近止损' }, { value: 'breach', label: '已触发止损' }], en: [{ value: 'near', label: 'Near stop loss' }, { value: 'breach', label: 'Stop loss breached' }] });
export const ALERT_MARKET_REGION_OPTIONS: Record<UiLanguage, Array<Option<MarketRegion>>> = withZhTw('ALERT_MARKET_REGION_OPTIONS', { zh: [{ value: 'us', label: '美股（us）' }, { value: 'hk', label: '港股（hk）' }], en: [{ value: 'us', label: 'US (us)' }, { value: 'hk', label: 'Hong Kong (hk)' }] });
export const ALERT_MARKET_LIGHT_STATUS_OPTIONS: Record<UiLanguage, Array<Option<MarketLightStatus>>> = withZhTw('ALERT_MARKET_LIGHT_STATUS_OPTIONS', { zh: [{ value: 'red', label: '红灯' }, { value: 'yellow', label: '黄灯' }], en: [{ value: 'red', label: 'Red' }, { value: 'yellow', label: 'Yellow' }] });

export const PORTFOLIO_TEXT = withZhTw('PORTFOLIO_TEXT', {
  zh: { title: '持仓管理', description: '组合快照、手工录入、CSV 导入与风险分析（支持全组合 / 单账户切换）', accountView: '账户视图', allAccounts: '全部账户', costMethod: '成本口径', fifo: '先进先出（FIFO）', avg: '均价成本（AVG）', collapseCreate: '收起新建', createAccount: '新建账户', deleteAccount: '删除账户', deletingAccount: '删除中…', deleteAccountTitle: '删除持仓账户', deleteAccountConfirm: '确认删除', deleteAccountMessage: '确认删除账户 {name}（#{id}）吗？删除后该账户会从默认列表、快照、风险和录入入口隐藏；历史流水不会物理删除。', refreshing: '刷新中…', refreshData: '刷新数据', noAccounts: '还没有可用账户，请先创建账户后再录入交易或导入 CSV。', riskDegraded: '风险模块降级', operationHint: '操作提示', analysisTask: '分析任务', snapshotPartialTitle: '组合估值限制', totalEquity: '总权益', totalMarketValue: '总市值', totalCash: '总现金', fxStatus: '汇率状态', refreshFx: '刷新汇率', stale: '过期', latest: '最新', fxMissing: '汇率缺失', fxUnconverted: '含未换算金额（汇率缺失）', fxRefreshResult: '汇率刷新结果', positionsTitle: '持仓明细', countItems: '共 {count} 项', noPositionsTitle: '当前无持仓数据', noPositionsDescription: '录入交易或导入 CSV 后，这里会展示按账户汇总的持仓明细。', account: '账户', code: '代码', quantity: '数量', avgCost: '均价', lastPrice: '现价', marketValue: '市值', unrealizedPnl: '未实现盈亏', returnPct: '收益率', action: '操作', submitting: '提交中…', analyze: '分析', sectorConcentration: '行业集中度分布', positionConcentrationFallback: '行业数据暂不可用，当前展示个股集中度', noConcentrationTitle: '暂无集中度数据', noConcentrationDescription: '风险模块完成计算后，这里会展示行业或个股维度的集中度分布。', displayScope: '展示口径', sectorDimension: '行业维度', positionDimensionFallback: '个股维度（降级显示）', sectorAlert: '板块集中度告警', topWeight: 'Top1 权重', yes: '是', no: '否', writeBlocked: '当前处于「全部账户」视图。为避免误写，请先选择一个具体账户后再进行手工录入或 CSV 提交。', drawdownMonitor: '回撤监控', maxDrawdown: '最大回撤', currentDrawdown: '当前回撤', alert: '告警', stopLossWarning: '止损接近预警', triggeredCount: '触发数', nearCount: '接近数', scope: '口径', accountCount: '账户数', currency: '计价币种', costMethodShort: '成本法', aiRiskSignals: 'AI 风险信号', aiRiskUnavailable: '信号风险暂不可用', aiRiskTotal: '风险信号', sellSignals: '卖出', reduceSignals: '减仓', alertSignals: '预警', noAiRiskSignals: '暂无防御型信号', riskDetailsTitle: '风险明细' },
  en: { title: 'Portfolio management', description: 'Portfolio snapshots, manual entries, CSV import, and risk analysis with full-portfolio or single-account views', accountView: 'Account view', allAccounts: 'All accounts', costMethod: 'Cost method', fifo: 'FIFO', avg: 'Average cost', collapseCreate: 'Collapse', createAccount: 'New account', deleteAccount: 'Delete account', deletingAccount: 'Deleting…', deleteAccountTitle: 'Delete portfolio account', deleteAccountConfirm: 'Delete account', deleteAccountMessage: 'Delete account {name} (#{id})? It will be hidden from default lists, snapshots, risk views, and entry forms; historical ledger rows are not physically deleted.', refreshing: 'Refreshing…', refreshData: 'Refresh data', noAccounts: 'No accounts are available. Create an account before entering trades or importing CSV files.', riskDegraded: 'Risk module degraded', operationHint: 'Operation hint', analysisTask: 'Analysis task', snapshotPartialTitle: 'Portfolio valuation limitations', totalEquity: 'Total equity', totalMarketValue: 'Total market value', totalCash: 'Total cash', fxStatus: 'FX status', refreshFx: 'Refresh FX', stale: 'Stale', latest: 'Current', fxMissing: 'FX missing', fxUnconverted: 'Includes unconverted amounts (FX missing)', fxRefreshResult: 'FX refresh result', positionsTitle: 'Positions', countItems: '{count} items', noPositionsTitle: 'No positions', noPositionsDescription: 'After you enter trades or import CSV data, account-level positions appear here.', account: 'Account', code: 'Code', quantity: 'Quantity', avgCost: 'Avg cost', lastPrice: 'Last price', marketValue: 'Market value', unrealizedPnl: 'Unrealized P/L', returnPct: 'Return', action: 'Action', submitting: 'Submitting…', analyze: 'Analyze', sectorConcentration: 'Sector concentration', positionConcentrationFallback: 'Sector data unavailable; showing position concentration', noConcentrationTitle: 'No concentration data', noConcentrationDescription: 'Sector or position concentration appears after the risk module finishes.', displayScope: 'Display scope', sectorDimension: 'Sector', positionDimensionFallback: 'Position fallback', sectorAlert: 'Sector concentration alert', topWeight: 'Top1 weight', yes: 'Yes', no: 'No', writeBlocked: 'You are viewing all accounts. Select a specific account before manual entry or CSV submission to avoid writing to the wrong scope.', drawdownMonitor: 'Drawdown monitor', maxDrawdown: 'Max drawdown', currentDrawdown: 'Current drawdown', alert: 'Alert', stopLossWarning: 'Stop-loss proximity warning', triggeredCount: 'Triggered', nearCount: 'Near', scope: 'Scope', accountCount: 'Accounts', currency: 'Quote currency', costMethodShort: 'Cost method', aiRiskSignals: 'AI risk signals', aiRiskUnavailable: 'Signal risk unavailable', aiRiskTotal: 'Risk signals', sellSignals: 'Sell', reduceSignals: 'Reduce', alertSignals: 'Alert', noAiRiskSignals: 'No defensive signals', riskDetailsTitle: 'Risk details' },
} as const);
export const PORTFOLIO_RISK_DASHBOARD_TEXT = withZhTw('PORTFOLIO_RISK_DASHBOARD_TEXT', {
  zh: {
    title: '风险与暴露看板',
    riskFlags: '风险旗标',
    marketExposure: '市场暴露',
    currencyExposure: '币种暴露',
    noExposure: '暂无暴露数据',
    exposureUnavailable: '暴露不可用',
    concentration: '个股集中',
    sector: '行业集中',
    drawdown: '回撤',
    stopLoss: '止损',
    aiSignal: 'AI 信号',
    priceQuality: '价格质量',
    active: '需处理',
    stable: '正常',
    unavailable: '不可用',
    maxDrawdown: '最大回撤',
    topPosition: 'Top1',
    topSector: 'Top1',
    triggered: '触发',
    near: '接近',
    missingPrice: '缺价',
    stalePrice: '过期价',
    positions: '持仓',
    snapshotUnavailable: '持仓快照不可用',
    snapshotUnavailableDescription: '无法确认持仓数量或估值，请刷新重试。',
    statusWatch: '注意',
    statusAlert: '警示',
  },
  en: {
    title: 'Risk and exposure dashboard',
    riskFlags: 'Risk flags',
    marketExposure: 'Market exposure',
    currencyExposure: 'Currency exposure',
    noExposure: 'No exposure data',
    exposureUnavailable: 'Exposure unavailable',
    concentration: 'Position concentration',
    sector: 'Sector concentration',
    drawdown: 'Drawdown',
    stopLoss: 'Stop loss',
    aiSignal: 'AI signals',
    priceQuality: 'Price quality',
    active: 'Needs action',
    stable: 'Normal',
    unavailable: 'Unavailable',
    maxDrawdown: 'Max drawdown',
    topPosition: 'Top1',
    topSector: 'Top1',
    triggered: 'Triggered',
    near: 'Near',
    missingPrice: 'Missing price',
    stalePrice: 'Stale price',
    positions: 'Positions',
    snapshotUnavailable: 'Portfolio snapshot unavailable',
    snapshotUnavailableDescription: 'Holdings and valuation are unknown. Refresh to try again.',
    statusWatch: 'Watch',
    statusAlert: 'Alert',
  },
} as const);
export const PORTFOLIO_LIMITATION_LABELS = withZhTw('PORTFOLIO_LIMITATION_LABELS', {
  zh: {
    realtime_quote_best_effort: '实时行情为尽力获取',
    fx_and_cost_basis_partial: '汇率与成本基础为部分口径',
    sector_and_risk_metrics_limited: '行业与风险指标覆盖有限',
  },
  en: {
    realtime_quote_best_effort: 'Realtime quotes are best-effort',
    fx_and_cost_basis_partial: 'FX and cost basis are partial',
    sector_and_risk_metrics_limited: 'Sector and risk metrics are limited',
  },
} as const);
export const PORTFOLIO_SIDE_LABELS: Record<UiLanguage, Record<PortfolioSide, string>> = withZhTw('PORTFOLIO_SIDE_LABELS', { zh: { buy: '买入', sell: '卖出' }, en: { buy: 'Buy', sell: 'Sell' } });
export const PORTFOLIO_CASH_DIRECTION_LABELS: Record<UiLanguage, Record<PortfolioCashDirection, string>> = withZhTw('PORTFOLIO_CASH_DIRECTION_LABELS', { zh: { in: '流入', out: '流出' }, en: { in: 'Inflow', out: 'Outflow' } });
export const PORTFOLIO_CORPORATE_ACTION_LABELS: Record<UiLanguage, Record<PortfolioCorporateActionType, string>> = withZhTw('PORTFOLIO_CORPORATE_ACTION_LABELS', { zh: { cash_dividend: '现金分红', split_adjustment: '拆并股调整' }, en: { cash_dividend: 'Cash dividend', split_adjustment: 'Stock split' } });
/** 內建券商代碼的顯示名稱（券商清單接口未提供 displayName 時使用）。 */
export const PORTFOLIO_BROKER_NAMES: Record<UiLanguage, Record<string, string>> = withZhTw('PORTFOLIO_BROKER_NAMES', { zh: { huatai: '华泰', citic: '中信', cmb: '招商' }, en: { huatai: 'Huatai', citic: 'CITIC', cmb: 'CMB' } });
/** 持倉頁：手工錄入、CSV 匯入、事件記錄、帳戶建立與 portfolioFormat 的文字。 */
export const PORTFOLIO_ENTRY_TEXT = withZhTw('PORTFOLIO_ENTRY_TEXT', {
  zh: {
    brokerListEmpty: '券商列表接口返回为空，已回退为内置券商列表（华泰/中信/招商）。',
    brokerListUnavailable: '券商列表接口不可用，已回退为内置券商列表（华泰/中信/招商）。',
    brokerLabel: '{broker}（{name}）',
    riskFallback: '风险数据获取失败，已降级为仅展示快照数据。',
    analysisSubmitted: '已提交 {symbol} 分析任务：{taskId}',
    selectAccountForWrite: '请先在右上角选择具体账户，再进行录入或导入提交。',
    selectAccountForEventDelete: '请先在右上角选择具体账户，再进行删除修正。',
    selectAccountForAccountDelete: '请先选择具体账户，再删除持仓账户。',
    accountNameRequired: '账户名称不能为空。',
    accountCreated: '账户创建成功，已自动切换到该账户。',
    accountCreateFailedRetry: '创建账户失败，请稍后重试。',
    collapse: '收起',
    autoSwitchHint: '创建后自动切换到该账户',
    accountCreateFailedTitle: '创建账户失败',
    accountCreateSuccessTitle: '创建账户成功',
    accountNamePlaceholder: '账户名称（必填）',
    brokerPlaceholder: '券商（可选，如 Demo/IBKR）',
    baseCurrencyPlaceholder: '基准币',
    marketCnRetired: '陆股（已停用）',
    legacyCnTradeDisabled: '陆股（已停用）账户只能查看与删除，不能新增交易',
    marketHk: '市场：港股（hk）',
    marketUs: '市场：美股（us）',
    marketJp: '市场：日股（jp）',
    marketKr: '市场：韩股（kr）',
    marketTw: '市场：台股（tw）',
    creatingAccount: '创建中…',
    submitCreateAccount: '创建账户',
    tradeEntryTitle: '手工录入：交易',
    symbolExamplePlaceholder: '股票代码（例如 AAPL、HK00700、2330.TW）',
    quantityRequired: '数量（必填）',
    priceRequired: '成交价（必填）',
    feeOptional: '手续费（可选）',
    taxOptional: '税费（可选）',
    feeHint: '手续费和税费可留空，系统将按 0 处理。',
    submitTrade: '提交交易',
    cashEntryTitle: '手工录入：资金流水',
    amount: '金额',
    currencyPlaceholder: '币种（可选，默认 {currency}）',
    accountBaseCurrency: '账户基准币',
    submitCash: '提交资金流水',
    corporateEntryTitle: '手工录入：公司行为',
    symbol: '股票代码',
    dividendPerShare: '每股分红',
    splitRatio: '拆并股比例',
    submitCorporate: '提交企业行为',
    csvImportTitle: '券商 CSV 导入',
    chooseCsv: '选择 CSV',
    dryRunOnly: '仅预演（不写入）',
    parsing: '解析中…',
    parseFile: '解析文件',
    committing: '提交中…',
    commitImport: '提交导入',
    csvParseTitle: 'CSV 解析结果',
    csvParseSummary: '有效 {valid} 条，跳过 {skipped} 条，错误 {errors} 条。',
    csvDryRunTitle: 'CSV 预演结果',
    csvCommitTitle: 'CSV 提交结果',
    csvCommitSummary: '{mode}：写入 {inserted} 条，重复 {duplicate} 条，失败 {failed} 条。',
    dryRunCheck: '预演检查',
    actualWrite: '实际写入',
    eventsTitle: '事件记录',
    tradeEvents: '交易流水',
    cashEvents: '资金流水',
    corporateEvents: '公司行为',
    loading: '加载中…',
    refreshEvents: '刷新流水',
    filterBySymbol: '按股票代码筛选',
    allSides: '全部买卖方向',
    allCashDirections: '全部资金方向',
    allCorporateActions: '全部公司行为',
    deleteBlockedHint: '删除修正仅在单账户视图可用。请先选择具体账户后再删除错误流水。',
    deleteHint: '如有错误流水，可直接删除后重新录入。',
    tradeEventRow: '{date} {side} {symbol} 数量={quantity} 价格={price}',
    confirmDeleteTrade: '确认删除 {date} 的{side}流水 {symbol}（数量 {quantity}，价格 {price}）吗？',
    confirmDeleteCash: '确认删除 {date} 的资金流水（{direction} {amount} {currency}）吗？',
    confirmDeleteCorporate: '确认删除 {date} 的公司行为 {action}（{symbol}）吗？',
    noEventsTitle: '暂无流水',
    noEventsDescription: '调整筛选条件或先录入一笔交易、资金流水或公司行为。',
    pageIndicator: '第 {page} / {total} 页',
    previousPage: '上一页',
    nextPage: '下一页',
    deleteEventTitle: '删除错误流水',
    deleteEventDefault: '确认删除这条流水吗？',
    deletingEvent: '删除中…',
    confirmDelete: '确认删除',
    priceMissing: '缺价',
    realtimePrice: '实时价',
    realtimePriceWithProvider: '实时价 · {provider}',
    closePrice: '收盘价',
    closePriceWithDate: '收盘价 · {date}',
    unknownPriceSource: '未知来源',
    fxRefreshDisabled: '汇率在线刷新已被禁用。',
    fxNoPairs: '当前范围无可刷新的汇率对。',
    fxRefreshed: '汇率已刷新，共更新 {count} 对。',
    fxSummary: '更新 {updated} 对，仍过期 {stale} 对，失败 {failed} 对。',
    fxPartiallyStale: '已尝试刷新，但仍有部分货币对使用 stale/fallback 汇率。{summary}',
    fxIncomplete: '在线刷新未完全成功。{summary}',
  },
  en: {
    brokerListEmpty: 'The broker list API returned no brokers; using the built-in list (Huatai/CITIC/CMB).',
    brokerListUnavailable: 'The broker list API is unavailable; using the built-in list (Huatai/CITIC/CMB).',
    brokerLabel: '{broker} ({name})',
    riskFallback: 'Failed to load risk data; showing snapshot data only.',
    analysisSubmitted: 'Analysis task submitted for {symbol}: {taskId}',
    selectAccountForWrite: 'Select a specific account in the top-right corner before entering or importing data.',
    selectAccountForEventDelete: 'Select a specific account in the top-right corner before deleting entries.',
    selectAccountForAccountDelete: 'Select a specific account before deleting a portfolio account.',
    accountNameRequired: 'Account name is required.',
    accountCreated: 'Account created and selected.',
    accountCreateFailedRetry: 'Failed to create the account. Please try again later.',
    collapse: 'Collapse',
    autoSwitchHint: 'The new account is selected automatically',
    accountCreateFailedTitle: 'Account creation failed',
    accountCreateSuccessTitle: 'Account created',
    accountNamePlaceholder: 'Account name (required)',
    brokerPlaceholder: 'Broker (optional)',
    baseCurrencyPlaceholder: 'Base currency',
    marketCnRetired: 'CN (retired)',
    legacyCnTradeDisabled: 'CN (retired) accounts are read-only and can only be deleted; new trades are disabled',
    marketHk: 'Market: Hong Kong (hk)',
    marketUs: 'Market: US (us)',
    marketJp: 'Market: Japan (jp)',
    marketKr: 'Market: Korea (kr)',
    marketTw: 'Market: Taiwan (tw)',
    creatingAccount: 'Creating…',
    submitCreateAccount: 'Create account',
    tradeEntryTitle: 'Manual entry: Trade',
    symbolExamplePlaceholder: 'Stock code (e.g. AAPL, HK00700, 2330.TW)',
    quantityRequired: 'Quantity *',
    priceRequired: 'Price *',
    feeOptional: 'Fee',
    taxOptional: 'Tax',
    feeHint: 'Fee and tax may be left blank; they are treated as 0.',
    submitTrade: 'Submit trade',
    cashEntryTitle: 'Manual entry: Cash ledger',
    amount: 'Amount',
    currencyPlaceholder: 'Currency ({currency})',
    accountBaseCurrency: 'account currency',
    submitCash: 'Submit cash entry',
    corporateEntryTitle: 'Manual entry: Corporate action',
    symbol: 'Stock code',
    dividendPerShare: 'Dividend per share',
    splitRatio: 'Split ratio',
    submitCorporate: 'Submit corporate action',
    csvImportTitle: 'Broker CSV import',
    chooseCsv: 'Choose CSV',
    dryRunOnly: 'Dry run only (no writes)',
    parsing: 'Parsing…',
    parseFile: 'Parse file',
    committing: 'Submitting…',
    commitImport: 'Submit import',
    csvParseTitle: 'CSV parse result',
    csvParseSummary: '{valid} valid, {skipped} skipped, {errors} errors.',
    csvDryRunTitle: 'CSV dry-run result',
    csvCommitTitle: 'CSV import result',
    csvCommitSummary: '{mode}: {inserted} written, {duplicate} duplicates, {failed} failed.',
    dryRunCheck: 'Dry-run check',
    actualWrite: 'Written',
    eventsTitle: 'Event log',
    tradeEvents: 'Trades',
    cashEvents: 'Cash ledger',
    corporateEvents: 'Corporate actions',
    loading: 'Loading…',
    refreshEvents: 'Refresh entries',
    filterBySymbol: 'Filter by stock code',
    allSides: 'All sides',
    allCashDirections: 'All directions',
    allCorporateActions: 'All corporate actions',
    deleteBlockedHint: 'Deleting entries is only available in single-account view. Select a specific account before deleting incorrect entries.',
    deleteHint: 'Incorrect entries can be deleted and entered again.',
    tradeEventRow: '{date} {side} {symbol} qty={quantity} price={price}',
    confirmDeleteTrade: 'Delete the {side} entry for {symbol} on {date} (quantity {quantity}, price {price})?',
    confirmDeleteCash: 'Delete the cash entry on {date} ({direction} {amount} {currency})?',
    confirmDeleteCorporate: 'Delete the corporate action {action} ({symbol}) on {date}?',
    noEventsTitle: 'No entries',
    noEventsDescription: 'Adjust the filters or enter a trade, cash entry, or corporate action first.',
    pageIndicator: 'Page {page} / {total}',
    previousPage: 'Previous',
    nextPage: 'Next',
    deleteEventTitle: 'Delete incorrect entry',
    deleteEventDefault: 'Delete this entry?',
    deletingEvent: 'Deleting…',
    confirmDelete: 'Delete',
    priceMissing: 'No price',
    realtimePrice: 'Real-time',
    realtimePriceWithProvider: 'Real-time · {provider}',
    closePrice: 'Close',
    closePriceWithDate: 'Close · {date}',
    unknownPriceSource: 'Unknown source',
    fxRefreshDisabled: 'Online FX refresh is disabled.',
    fxNoPairs: 'No FX pairs to refresh in the current scope.',
    fxRefreshed: 'FX rates refreshed; {count} pairs updated.',
    fxSummary: '{updated} updated, {stale} still stale, {failed} failed.',
    fxPartiallyStale: 'Refresh attempted, but some currency pairs still use stale/fallback rates. {summary}',
    fxIncomplete: 'Online refresh did not fully succeed. {summary}',
  },
} as const);

/** 首頁與歷史清單中代碼為 MARKET 的大盤復盤列：名稱、操作建議與趨勢（zh 與後端 src/core/market_review.py 寫入的值相同）。 */
export const MARKET_REVIEW_ROW_LABELS: Record<UiLanguage, { stockName: string; operationAdvice: string; trendPrediction: string }> = withZhTw('MARKET_REVIEW_ROW_LABELS', {
  zh: { stockName: '大盘复盘', operationAdvice: '查看复盘', trendPrediction: '大盘复盘' },
  en: { stockName: 'Market Review', operationAdvice: 'View review', trendPrediction: 'Market review' },
});

export const DATA_CENTER_STATUS_LABELS: Record<UiLanguage, Record<string, string>> = withZhTw('DATA_CENTER_STATUS_LABELS', {
  zh: { ok: '正常', partial: '部分可用', degraded: '降级', stale: '已过期', unknown: '未知', unavailable: '不可用', unconfigured: '未配置' },
  en: { ok: 'OK', partial: 'Partial', degraded: 'Degraded', stale: 'Stale', unknown: 'Unknown', unavailable: 'Unavailable', unconfigured: 'Not configured' },
});
export const DATA_CENTER_WARNING_LABELS: Record<UiLanguage, Record<string, string>> = withZhTw('DATA_CENTER_WARNING_LABELS', {
  zh: {
    runtime_probe_not_performed: '尚未探测运行状态',
    provider_not_initialized: '数据源未初始化',
    provider_marked_unavailable: '数据源已标记为不可用',
    priority_empty: '数据源优先级为空',
    realtime_quote_disabled: '实时行情已关闭',
    fundamental_pipeline_disabled: '基本面管线已关闭',
    agent_event_monitor_disabled: 'Agent 事件监控已关闭',
    agent_event_monitor_not_running: 'Agent 事件监控未运行',
    tickflow_configured_but_not_in_realtime_priority: 'TickFlow 已配置但未加入实时行情优先级',
    source_status: '{source} 状态：{status}',
  },
  en: {
    runtime_probe_not_performed: 'Runtime probe not performed',
    provider_not_initialized: 'Provider not initialized',
    provider_marked_unavailable: 'Provider marked unavailable',
    priority_empty: 'Source priority is empty',
    realtime_quote_disabled: 'Realtime quotes disabled',
    fundamental_pipeline_disabled: 'Fundamental pipeline disabled',
    agent_event_monitor_disabled: 'Agent event monitor disabled',
    agent_event_monitor_not_running: 'Agent event monitor not running',
    tickflow_configured_but_not_in_realtime_priority: 'TickFlow configured but not in realtime priority',
    source_status: '{source} status: {status}',
  },
});

/** Data center status label by backend status value; unknown values are shown as is. */
export function dataCenterStatusLabel(language: UiLanguage, status: string): string {
  return DATA_CENTER_STATUS_LABELS[language][status] ?? status;
}

/** Data center warning label by backend warning code (also `<market>:<code>`); unknown codes are shown as is. */
export function dataCenterWarningLabel(language: UiLanguage, warning: string): string {
  const labels = DATA_CENTER_WARNING_LABELS[language];
  const labelCode = (code: string): string | null => {
    if (labels[code] && code !== 'source_status') return labels[code];
    const sourceStatus = /^source_status:([^:]+):([^:]+)$/.exec(code);
    if (sourceStatus) {
      return formatUiText(labels.source_status, { source: sourceStatus[1], status: dataCenterStatusLabel(language, sourceStatus[2]) });
    }
    return null;
  };
  const direct = labelCode(warning);
  if (direct) return direct;
  const separator = warning.indexOf(':');
  if (separator > 0) {
    const scoped = labelCode(warning.slice(separator + 1));
    if (scoped) return `${warning.slice(0, separator)}: ${scoped}`;
  }
  return warning;
}

export type ChatQuickQuestionId = 'chanApple' | 'waveNvidia' | 'trendTesla' | 'boxMicrosoft' | 'trendTencent' | 'growthAmazon';
/** 問股空狀態的快捷問題：label 為按鈕文字（亦為送出的問題），stockName 為隨問題附帶的股票名稱提示。 */
export const CHAT_QUICK_QUESTION_TEXT: Record<UiLanguage, Record<ChatQuickQuestionId, { label: string; stockName: string }>> = withZhTw('CHAT_QUICK_QUESTION_TEXT', {
  zh: {
    chanApple: { label: '用缠论分析苹果 AAPL', stockName: '苹果' },
    waveNvidia: { label: '波浪理论看英伟达 NVDA', stockName: '英伟达' },
    trendTesla: { label: '分析特斯拉 TSLA 趋势', stockName: '特斯拉' },
    boxMicrosoft: { label: '用箱体震荡分析微软 MSFT', stockName: '微软' },
    trendTencent: { label: '分析腾讯 hk00700', stockName: '腾讯控股' },
    growthAmazon: { label: '用成长质量分析亚马逊 AMZN', stockName: '亚马逊' },
  },
  en: {
    chanApple: { label: 'Analyze Apple AAPL with Chan theory', stockName: 'Apple' },
    waveNvidia: { label: 'Wave theory view on NVIDIA NVDA', stockName: 'NVIDIA' },
    trendTesla: { label: 'Analyze the Tesla TSLA trend', stockName: 'Tesla' },
    boxMicrosoft: { label: 'Analyze Microsoft MSFT with box oscillation', stockName: 'Microsoft' },
    trendTencent: { label: 'Analyze Tencent hk00700', stockName: 'Tencent Holdings' },
    growthAmazon: { label: 'Analyze Amazon AMZN for growth quality', stockName: 'Amazon' },
  },
});

export type IdLabel = { name: string; description: string };
type IdLabelTable = Record<UiLanguage, Record<string, IdLabel>>;

/** 問股策略（repo 根目錄 strategies/*.yaml，依 id）：zh 名稱與說明同 yaml 的 display_name / description，en 名稱同 src/report_language.py。 */
export const AGENT_SKILL_LABELS: IdLabelTable = withZhTw('AGENT_SKILL_LABELS', {
  zh: {
    bottom_volume: { name: '底部放量', description: '检测长期下跌后底部放量信号，潜在趋势反转信号。' },
    box_oscillation: { name: '箱体震荡', description: '识别价格箱体区间，在箱底买入、箱顶减仓，适用于横盘震荡行情。' },
    bull_trend: { name: '默认多头趋势', description: '默认个股分析优先策略，识别多头排列、趋势延续与回踩低吸机会。' },
    chan_theory: { name: '缠论', description: '基于缠论笔、线段、中枢结构，判断趋势级别、买卖点与背驰信号。' },
    dragon_head: { name: '龙头策略', description: '板块轮动中识别龙头股。适用于板块启动或行业催化剂出现时。' },
    emotion_cycle: { name: '情绪周期', description: '基于市场情绪、换手率与量价结构，识别情绪低点（恐慌底）与情绪高点（狂热顶），逆情绪布局。' },
    event_driven: { name: '事件驱动', description: '围绕业绩、政策、并购、订单、产品发布等事件，评估催化强度、兑现概率和风险边界。' },
    expectation_repricing: { name: '预期重估', description: '分析业绩预期、政策预期和估值预期的变化，寻找预期差修复或预期过热后的回落风险。' },
    growth_quality: { name: '成长质量', description: '结合收入利润增长、ROE、现金流和行业空间，识别高质量成长股与成长失速风险。' },
    hot_theme: { name: '热点题材', description: '跟踪政策、产业和市场热点，判断题材强度、板块扩散和个股相对强弱。' },
    ma_golden_cross: { name: '均线金叉', description: '检测均线金叉配合量能确认信号，经典的趋势反转/延续信号。' },
    one_yang_three_yin: { name: '一阳夹三阴', description: '检测一阳夹三阴K线整理形态，趋势延续入场信号。' },
    shrink_pullback: { name: '缩量回踩', description: '检测缩量回踩均线支撑信号，趋势延续的理想入场点。' },
    volume_breakout: { name: '放量突破', description: '检测放量突破阻力位信号。适用于股价接近已知阻力位时。' },
    wave_theory: { name: '波浪理论', description: '基于艾略特波浪理论的推动浪与调整浪结构，判断当前所处浪型与潜在目标价。' },
  },
  en: {
    bottom_volume: { name: 'Bottom Volume', description: 'Detects a volume surge at the bottom after a long decline, a potential trend reversal signal.' },
    box_oscillation: { name: 'Box Oscillation', description: 'Identifies the price box range: buy near the bottom of the box and trim near the top. Suited to sideways markets.' },
    bull_trend: { name: 'Bull Trend', description: 'Default priority strategy for stock analysis; identifies bullish alignment, trend continuation and pullback buying opportunities.' },
    chan_theory: { name: 'Chan Theory', description: 'Uses Chan theory strokes, segments and pivots to judge the trend level, buy/sell points and divergence signals.' },
    dragon_head: { name: 'Dragon Head', description: 'Identifies sector leaders during rotation. Suited to a sector kick-off or when an industry catalyst appears.' },
    emotion_cycle: { name: 'Emotion Cycle', description: 'Uses market sentiment, turnover and price-volume structure to spot sentiment lows (panic bottoms) and highs (euphoric tops), positioning against the crowd.' },
    event_driven: { name: 'Event Driven', description: 'Assesses catalyst strength, odds of realization and risk boundaries around earnings, policy, M&A, orders, product launches and other events.' },
    expectation_repricing: { name: 'Expectation Repricing', description: 'Analyzes shifts in earnings, policy and valuation expectations to find closing expectation gaps or pullback risk after overheated expectations.' },
    growth_quality: { name: 'Growth Quality', description: 'Combines revenue and profit growth, ROE, cash flow and industry headroom to identify high-quality growth stocks and growth-stall risk.' },
    hot_theme: { name: 'Hot Theme', description: 'Tracks policy, industry and market hot spots to judge theme strength, sector spread and relative stock strength.' },
    ma_golden_cross: { name: 'MA Golden Cross', description: 'Detects moving-average golden crosses confirmed by volume, a classic trend reversal/continuation signal.' },
    one_yang_three_yin: { name: 'One Yang Three Yin', description: 'Detects the one-bullish-candle-around-three-bearish-candles consolidation pattern, a trend continuation entry signal.' },
    shrink_pullback: { name: 'Shrink Pullback', description: 'Detects low-volume pullbacks to moving-average support, an ideal trend continuation entry.' },
    volume_breakout: { name: 'Volume Breakout', description: 'Detects high-volume breakouts above resistance. Suited to when the price nears a known resistance level.' },
    wave_theory: { name: 'Wave Theory', description: 'Uses Elliott wave impulse and corrective structures to judge the current wave and potential price targets.' },
  },
});

/** 內建選股策略（src/services/screening/strategies/*.yaml，依 id）：zh 同 yaml 的 display_name / description。 */
export const SCREENING_STRATEGY_LABELS: IdLabelTable = withZhTw('SCREENING_STRATEGY_LABELS', {
  zh: {
    balanced_alpha: { name: '均衡多因子', description: '综合估值、资金、动量、稳定性的通用候选发现策略' },
    blue_chip_income: { name: '蓝筹收益质量', description: '面向高流动性大盘蓝筹的收益质量候选，强调合理估值、稳定成交和防守型持有体验' },
    capital_heat: { name: '资金热度', description: '资金活跃、量价同步但未极端过热的短线候选' },
    dual_low: { name: '双低选股', description: '偏稳健的低估值筛选策略，叠加当日活跃度与形态确认，避免长期只命中静态低估值票' },
    low_volatility_quality: { name: '低波质量', description: '偏防守的质量型候选，优先选择波动较低、回撤浅、估值不过热且数据质量可靠的股票' },
    momentum_quality: { name: '趋势质量', description: '兼顾趋势确认和基本面质量的中线候选发现' },
    oversold_reversal: { name: '超跌反转', description: '跌幅可控、流动性仍在、具备修复观察价值的反转候选' },
    quality_value: { name: '稳健价值', description: '估值合理、流动性充足、波动不过热，并要求有温和活跃度确认的稳健候选' },
    shrink_pullback: { name: '缩量回踩', description: '上升趋势中缩量回踩均线支撑，趋势延续的入场机会' },
    volume_breakout: { name: '放量突破', description: '成交量放大突破关键阻力位，趋势启动信号' },
  },
  en: {
    balanced_alpha: { name: 'Balanced Multi-Factor', description: 'General candidate discovery combining valuation, capital flow, momentum and stability' },
    blue_chip_income: { name: 'Blue-Chip Income Quality', description: 'Income-quality candidates among liquid large-cap blue chips, emphasizing reasonable valuation, steady turnover and a defensive holding experience' },
    capital_heat: { name: 'Capital Heat', description: 'Short-term candidates with active capital and price moving with volume, without extreme overheating' },
    dual_low: { name: 'Dual-Low Screen', description: 'A steady low-valuation screen layered with same-day activity and pattern confirmation, so it does not keep hitting only statically cheap stocks' },
    low_volatility_quality: { name: 'Low-Volatility Quality', description: 'Defensive quality candidates favoring low volatility, shallow drawdowns, valuations that are not overheated and reliable data quality' },
    momentum_quality: { name: 'Momentum Quality', description: 'Medium-term candidates balancing trend confirmation and fundamental quality' },
    oversold_reversal: { name: 'Oversold Reversal', description: 'Reversal candidates with contained declines, remaining liquidity and recovery worth watching' },
    quality_value: { name: 'Quality Value', description: 'Steady candidates with reasonable valuation, ample liquidity, volatility that is not overheated, and confirmed moderate activity' },
    shrink_pullback: { name: 'Shrink Pullback', description: 'A low-volume pullback to moving-average support in an uptrend, a trend continuation entry' },
    volume_breakout: { name: 'Volume Breakout', description: 'Volume expanding through key resistance, a trend start signal' },
  },
});

/**
 * Label a backend item that carries a stable id. zh shows the backend text as is (it is the zh source,
 * identical to the yaml); zh-TW and en look the id up and fall back to the backend text when the id is
 * unknown (custom strategies). A field missing from the backend falls back to the zh table entry.
 */
function lookupIdLabel(
  table: IdLabelTable,
  language: UiLanguage,
  id: string,
  fallbackName?: string | null,
  fallbackDescription?: string | null,
): IdLabel {
  const entry = language === 'zh' ? undefined : table[language][id];
  const zhEntry = table.zh[id];
  return {
    name: entry?.name || fallbackName || zhEntry?.name || id,
    description: entry?.description ?? (fallbackDescription || zhEntry?.description || ''),
  };
}

export function agentSkillLabel(language: UiLanguage, id: string, fallbackName?: string | null, fallbackDescription?: string | null): IdLabel {
  return lookupIdLabel(AGENT_SKILL_LABELS, language, id, fallbackName, fallbackDescription);
}

export function screeningStrategyLabel(language: UiLanguage, id: string, fallbackName?: string | null, fallbackDescription?: string | null): IdLabel {
  return lookupIdLabel(SCREENING_STRATEGY_LABELS, language, id, fallbackName, fallbackDescription);
}

/** Screening explanation provenance (`source`, `post_analyzer:<name>`) and quality labels; unknown values are shown as is. */
export const SCREENING_EXPLANATION_SOURCE_LABELS: Record<UiLanguage, Record<string, string>> = withZhTw('SCREENING_EXPLANATION_SOURCE_LABELS', {
  zh: { screening: '选股规则', llm: '模型', realtime_quote: '实时行情', legacy_result: '历史结果', post_analyzer: '后分析：{name}', unknown: '未知' },
  en: { screening: 'Screening rules', llm: 'Model', realtime_quote: 'Realtime quote', legacy_result: 'Historical result', post_analyzer: 'Post-analysis: {name}', unknown: 'Unknown' },
});
export const SCREENING_EXPLANATION_QUALITY_LABELS: Record<UiLanguage, Record<string, string>> = withZhTw('SCREENING_EXPLANATION_QUALITY_LABELS', {
  zh: { observed: '已观测', inferred: '推断', unknown: '未知', ok: '完整', partial: '部分' },
  en: { observed: 'Observed', inferred: 'Inferred', unknown: 'Unknown', ok: 'Complete', partial: 'Partial' },
});

export function screeningExplanationSourceLabel(language: UiLanguage, source: string | null | undefined): string {
  const value = (source || '').trim() || 'unknown';
  const labels = SCREENING_EXPLANATION_SOURCE_LABELS[language];
  const analyzer = /^post_analyzer:(.+)$/.exec(value);
  if (analyzer) return labels.post_analyzer.replace('{name}', analyzer[1]);
  return labels[value] ?? value;
}

export function screeningExplanationQualityLabel(language: UiLanguage, quality: string | null | undefined): string {
  const value = (quality || '').trim() || 'unknown';
  return SCREENING_EXPLANATION_QUALITY_LABELS[language][value] ?? value;
}

export type StockSuggestionMarket = 'HK' | 'US' | 'JP' | 'KR' | 'INDEX' | 'ETF';
export type StockSuggestionMatchType = 'exact' | 'prefix' | 'contains' | 'fuzzy';

export const STOCK_SUGGESTION_MARKET_LABELS: Record<UiLanguage, Record<StockSuggestionMarket, string>> = withZhTw('STOCK_SUGGESTION_MARKET_LABELS', {
  zh: { HK: '港股', US: '美股', JP: '日股', KR: '韩股', INDEX: '指数', ETF: 'ETF' },
  en: { HK: 'HK', US: 'US', JP: 'JP', KR: 'KR', INDEX: 'Index', ETF: 'ETF' },
});

export const STOCK_SUGGESTION_MATCH_LABELS: Record<UiLanguage, Record<StockSuggestionMatchType, string>> = withZhTw('STOCK_SUGGESTION_MATCH_LABELS', {
  zh: { exact: '精确', prefix: '前缀', contains: '包含', fuzzy: '模糊' },
  en: { exact: 'Exact', prefix: 'Prefix', contains: 'Contains', fuzzy: 'Fuzzy' },
});

export const REPORT_TYPE_LABELS: Record<UiLanguage, Record<'simple' | 'detailed' | 'full' | 'brief' | 'market_review', string>> = withZhTw('REPORT_TYPE_LABELS', {
  zh: { simple: '普通', detailed: '标准', full: '完整', brief: '简版', market_review: '大盘' },
  en: { simple: 'Simple', detailed: 'Standard', full: 'Full', brief: 'Brief', market_review: 'Market' },
});

/**
 * 設定說明的文件連結標籤（依後端 src/core/config_registry.py 的 docs[].label 原文對照）。
 * zh 的鍵與值皆為後端原文；查不到時（例如已在前端翻譯過的標籤）顯示傳入的 label。
 */
export const SETTINGS_DOC_LINK_LABELS: Record<UiLanguage, Record<string, string>> = withZhTw('SETTINGS_DOC_LINK_LABELS', {
  zh: {
    'AnalysisContextPack P6 文档、迁移与回滚': 'AnalysisContextPack P6 文档、迁移与回滚',
    'LLM 服务商配置速查': 'LLM 服务商配置速查',
    'LLM 配置指南': 'LLM 配置指南',
    'LLM 配置指南：YAML 模式': 'LLM 配置指南：YAML 模式',
    'LLM 配置指南：渠道模式': 'LLM 配置指南：渠道模式',
    'LLM 配置指南：问股可见对话上下文压缩': 'LLM 配置指南：问股可见对话上下文压缩',
    'LiteLLM OpenAI-compatible（官方）': 'LiteLLM OpenAI-compatible（官方）',
    'LiteLLM Providers（官方）': 'LiteLLM Providers（官方）',
    'LiteLLM config（官方）': 'LiteLLM config（官方）',
    'LiteLLM model_list（官方）': 'LiteLLM model_list（官方）',
    'LiteLLM proxy config（官方）': 'LiteLLM proxy config（官方）',
    'OpenAI 请求与鉴权（官方）': 'OpenAI 请求与鉴权（官方）',
    'Tushare 股票列表指南': 'Tushare 股票列表指南',
    '云服务器访问 WebUI': '云服务器访问 WebUI',
    '告警中心文档': '告警中心文档',
    '完整指南：AI 模型配置': '完整指南：AI 模型配置',
    '完整指南：Agent 配置': '完整指南：Agent 配置',
    '完整指南：Discord': '完整指南：Discord',
    '完整指南：Telegram': '完整指南：Telegram',
    '完整指南：WebUI 与 API': '完整指南：WebUI 与 API',
    '完整指南：其他配置': '完整指南：其他配置',
    '完整指南：回测配置': '完整指南：回测配置',
    '完整指南：搜索服务配置': '完整指南：搜索服务配置',
    '完整指南：数据源配置': '完整指南：数据源配置',
    '完整指南：环境变量完整列表': '完整指南：环境变量完整列表',
    '完整指南：自定义 Webhook': '完整指南：自定义 Webhook',
    '完整指南：通知渠道配置': '完整指南：通知渠道配置',
    '完整指南：邮件': '完整指南：邮件',
    '完整指南：飞书通知配置': '完整指南：飞书通知配置',
    '数据源配置指南': '数据源配置指南',
    '选股说明': '选股说明',
    '通知渠道与路由': '通知渠道与路由',
    '飞书机器人配置专题': '飞书机器人配置专题',
    'Full guide: configuration': '完整指南：其他配置',
    'TickPlus (Recommended) — Register': 'TickPlus（推荐）— 注册',
  },
  en: {
    'AnalysisContextPack P6 文档、迁移与回滚': 'AnalysisContextPack P6: docs, migration and rollback',
    'LLM 服务商配置速查': 'LLM provider quick reference',
    'LLM 配置指南': 'LLM configuration guide',
    'LLM 配置指南：YAML 模式': 'LLM configuration guide: YAML mode',
    'LLM 配置指南：渠道模式': 'LLM configuration guide: channel mode',
    'LLM 配置指南：问股可见对话上下文压缩': 'LLM configuration guide: Ask-Stock visible chat context compression',
    'LiteLLM OpenAI-compatible（官方）': 'LiteLLM OpenAI-compatible (official)',
    'LiteLLM Providers（官方）': 'LiteLLM Providers (official)',
    'LiteLLM config（官方）': 'LiteLLM config (official)',
    'LiteLLM model_list（官方）': 'LiteLLM model_list (official)',
    'LiteLLM proxy config（官方）': 'LiteLLM proxy config (official)',
    'OpenAI 请求与鉴权（官方）': 'OpenAI requests and authentication (official)',
    'Tushare 股票列表指南': 'Tushare stock list guide',
    '云服务器访问 WebUI': 'Accessing the WebUI on a cloud server',
    '告警中心文档': 'Alert center docs',
    '完整指南：AI 模型配置': 'Full guide: AI model configuration',
    '完整指南：Agent 配置': 'Full guide: Agent configuration',
    '完整指南：Discord': 'Full guide: Discord',
    '完整指南：Telegram': 'Full guide: Telegram',
    '完整指南：WebUI 与 API': 'Full guide: WebUI and API',
    '完整指南：其他配置': 'Full guide: other settings',
    '完整指南：回测配置': 'Full guide: backtest configuration',
    '完整指南：搜索服务配置': 'Full guide: search service configuration',
    '完整指南：数据源配置': 'Full guide: data source configuration',
    '完整指南：环境变量完整列表': 'Full guide: complete environment variable list',
    '完整指南：自定义 Webhook': 'Full guide: custom webhook',
    '完整指南：通知渠道配置': 'Full guide: notification channel configuration',
    '完整指南：邮件': 'Full guide: email',
    '完整指南：飞书通知配置': 'Full guide: Feishu notification configuration',
    '数据源配置指南': 'Data source configuration guide',
    '选股说明': 'Stock screening guide',
    '通知渠道与路由': 'Notification channels and routing',
    '飞书机器人配置专题': 'Feishu bot setup guide',
    'Full guide: configuration': 'Full guide: configuration',
    'TickPlus (Recommended) — Register': 'TickPlus (Recommended) — Register',
  },
});

/** 文件連結標籤：依後端原文查表，查不到時回傳原 label。 */
export function getSettingsDocLinkLabel(label: string, language: UiLanguage): string {
  const table = SETTINGS_DOC_LINK_LABELS[language];
  return Object.prototype.hasOwnProperty.call(table, label) ? table[label] : label;
}

export const CURRENCY_FORMAT_TEXT = withZhTw('CURRENCY_FORMAT_TEXT', {
  zh: { yi: '亿', wan: '万', fxStale: '汇率过期', fxMissing: '无汇率', equivalentWrap: '{native}（{equivalent}）' },
  en: { yi: '', wan: '', fxStale: 'stale FX', fxMissing: 'FX unavailable', equivalentWrap: '{native} ({equivalent})' },
});
