/**
 * 報告區元件（components/report）自帶的簡體（zh）文案來源。
 *
 * en / ko 文案仍留在各元件內；zh 抽到此處，讓 scripts/generate-zh-tw.mjs 讀取
 * REPORT_COMPONENT_TEXT_ZH_SOURCE 並產生 reportComponents.zhTW.generated.ts（台灣繁體）。
 * 此模組不得在求值時讀取生成檔的巢狀欄位（產生腳本以空物件替代生成檔）。
 */

export const MARKET_STRUCTURE_TEXT_ZH = {
  eyebrow: '市场位置',
  title: '题材主线与个股位置',
  marketLayer: '大盘题材层',
  stockLayer: '个股位置层',
  activeThemes: '活跃题材',
  leadingConcepts: '领涨概念',
  leadingIndustries: '领涨行业',
  primaryTheme: '主关联题材',
  themePhase: '题材阶段',
  stockRole: '个股位置',
  riskTags: '风险标签',
  dataQuality: '数据质量',
  missingFields: '缺失证据',
  empty: '暂无',
  status: {
    ok: '可用',
    partial: '部分可用',
    unknown: '未知',
    not_supported: '不支持',
  },
  phase: {
    warming: '升温',
    accelerating: '加速',
    cooling: '降温',
    unknown: '未知',
  },
  role: {
    leader: '龙头',
    follower: '跟随',
    edge: '边缘关联',
    unknown: '未知',
  },
} as const;

export const MARKET_STRUCTURE_RISK_TAG_TEXT_ZH = {
  theme_data_partial: '题材主线数据不完整',
  stock_theme_evidence_partial: '个股板块未匹配到市场题材榜单，个股位置按降级证据处理',
  board_membership_missing: '缺少个股所属板块证据，无法判断题材位置',
} as const;

export const ANALYSIS_CONTEXT_BLOCK_LABELS_ZH = {
  quote: '行情',
  daily_bars: '日线',
  technical: '技术',
  news: '新闻',
  fundamentals: '基本面',
  chip: '筹码',
} as const;

export const ANALYSIS_CONTEXT_TEXT_ZH = {
  eyebrow: '数据上下文',
  title: '输入数据块',
  counts: '状态计数',
  source: '来源',
  sourceUnavailable: '未记录输入来源',
  warnings: '告警',
  missingReasons: '说明',
  diagnosticCode: '诊断码',
  inputScope: '本次分析输入',
  evidenceScope: '仅代表进入本次 LLM 的输入，不等同于数据源运行成功',
  qualityScore: '质量分',
  limitations: '数据限制',
  newsResultCount: '新闻结果数',
  triggerSource: '触发来源',
  qualityLevel: {
    good: '良好',
    usable: '可用',
    limited: '受限',
    poor: '较差',
  },
  status: {
    available: '可用',
    missing: '缺失',
    not_supported: '不支持',
    fallback: '降级',
    stale: '过期',
    estimated: '估算',
    partial: '部分可用',
    fetch_failed: '抓取失败',
  },
  summaryRegionLabel: '本次分析资料状态',
  summaryPrefix: '分析资料：',
  summaryOk: '{count} 项正常',
  summaryLimited: '{count} 项有限制',
  summaryUnavailable: '{count} 项未取得',
  summaryNotApplicable: '{count} 项不适用',
  summaryAllOk: '{count} 项全部正常',
  summarySeparator: '・',
  qualityShort: '品质 {score}/100',
  scopeNote: '仅列出进入本次 AI 分析的资料，不代表资料源运行状态',
  advancedTitle: '进阶：来源与诊断码',
  warningCodes: '告警代码',
  reasonCodes: '原因代码',
  blockScore: '分数',
  statusLabel: {
    available: '正常',
    fallback: '使用备用来源',
    stale: '资料可能过时',
    estimated: '估算值',
    partial: '部分取得',
    missing: '未取得',
    fetch_failed: '取得失败',
    not_supported: '不适用',
    unknown: '状态不明',
  },
} as const;

export const ANALYSIS_CONTEXT_MISSING_REASON_LABELS_ZH = {
  daily_bars_missing: '日线数据未进入本次分析，技术指标可能不完整；请检查日线数据源、网络或限流后重新分析',
  news_context_missing: '新闻未进入本次 LLM 分析，结论未使用新闻上下文；报告页相关资讯由独立接口补充，显示与否不代表已进入本次分析。请检查搜索配置、网络或限流后重新分析',
  realtime_quote_missing: '实时行情未进入本次分析，当前价格相关结论可能受限；请检查行情数据源、网络或限流后重新分析',
  trend_result_missing: '技术分析结果未进入本次分析，技术面判断可能不完整；请检查日线完整性后重新分析',
  fundamental_context_missing: '基本面未进入本次分析，结论未使用基本面数据；请检查基本面数据源、网络或限流后重新分析',
  fundamental_pipeline_failed: '基本面抓取失败，本次分析未使用基本面数据；请检查数据源配置、网络或限流后重新分析',
  fundamentals_not_supported: '当前市场或标的不支持基本面数据，本次分析未使用该数据；请结合其他指标判断',
  fundamental_coverage_missing: '基本面覆盖数据未进入本次分析，结论可能缺少部分财务信息；请检查数据源覆盖范围后重新分析',
  fundamental_source_chain_missing: '未记录基本面来源链元数据；基本面是否进入本次分析以当前状态为准，请结合来源和告警复核数据出处',
  chip_distribution_missing: '筹码数据未进入本次分析，结论未使用筹码分布；请确认当前市场或标的数据支持情况',
  chip_not_supported: '当前市场或标的不支持筹码数据，本次分析未使用该指标；请结合其他指标判断',
  today_missing: '今日数据未进入本次分析，盘中判断可能受限；请结合实时行情复核后重新分析',
  yesterday_missing: '昨日数据未进入本次分析，日线对比可能不完整；请等待数据源更新后重新分析',
} as const;

export const ANALYSIS_CONTEXT_STATUS_FALLBACK_GUIDANCE_ZH = {
  missing: '数据未进入本次分析，相关结论可能不完整；请检查数据源、配置或网络后重新分析',
  fetch_failed: '数据抓取失败，本次分析未使用该数据；请检查数据源、网络或限流后重新分析',
  not_supported: '当前市场或标的不支持该数据，本次分析未使用该数据；请结合其他指标判断',
  fallback: '本次分析使用了备用数据路径；请结合来源和告警复核结果',
  stale: '本次分析使用的不是最新数据；请检查更新时间并按需重新分析',
  estimated: '本次分析使用了估算数据；请结合原始数据复核结果',
  partial: '仅部分数据进入本次分析，相关结论可能不完整；请检查告警和数据源后重新分析',
} as const;

export const REPORT_DIAGNOSTICS_TEXT_ZH = {
  eyebrow: '运行诊断',
  title: '运行状态',
  loading: '诊断加载中...',
  unavailable: '运行诊断暂不可用',
  noComponents: '暂无组件诊断',
  components: '关键链路',
  advanced: '高级字段',
  copy: '复制排障信息',
  copied: '已复制',
  scope: '抓取 / LLM / 保存 / 通知链路',
  trace: 'Trace',
  task: 'Task',
  query: 'Query',
  trigger: '触发来源',
  overall: {
    normal: '正常',
    degraded: '部分降级',
    failed: '失败',
    unknown: '未知',
  },
  component: {
    ok: '正常',
    degraded: '最近失败后已降级',
    failed: '失败',
    unknown: '未知',
    not_configured: '未配置',
    skipped: '已跳过',
  },
} as const;

export const MARKET_REVIEW_TEXT_ZH = {
  reviewSummary: '复盘摘要',
  reviewConclusion: '复盘结论',
  noReviewSummary: '暂无摘要',
  noSentimentScore: '暂无评分',
  rotationAndFunds: '轮动与资金',
  noRotationView: '暂无轮动观点',
  riskAndWatch: '风险与观察',
  noRiskWatch: '暂无观察重点',
  structuredMarketData: '结构化大盘数据',
  noBreadthData: '暂无数据',
  advancers: '上涨家数',
  decliners: '下跌家数',
  limitUpDown: '涨停/跌停',
  turnover: '成交额',
  index: '指数',
  last: '最新',
  change: '涨跌幅',
  highLow: '高/低',
  industryBoards: '行业板块',
  conceptBoards: '概念板块',
  leading: '领涨',
  lagging: '领跌',
  reportKicker: '大盘复盘报告',
  overview: '概览',
  sectionFallback: '复盘',
  titleFallback: '大盘复盘',
} as const;

export const REPORT_NEWS_SOURCE_TEXT_ZH = {
  sourceLabel: '相关资讯/后续检索',
  sourceHint: '来源：报告页补充资讯；是否用于分析以输入数据块为准。',
} as const;

export const ANALYSIS_CONTEXT_UNKNOWN_REASON_DETAILS_ZH = '未记录明确原因；请结合状态、来源和告警排查';

/** 評分條情緒標籤（resolveSentimentLabel）：key 為 getSentimentLabel 回傳的簡體原文，value 由產生腳本轉為繁體。 */
export const SENTIMENT_LABEL_ZH = {
  极度悲观: '极度悲观',
  悲观: '悲观',
  中性: '中性',
  乐观: '乐观',
  极度乐观: '极度乐观',
} as const;

export const REPORT_COMPONENT_TEXT_ZH_SOURCE = {
  marketStructure: {
    text: MARKET_STRUCTURE_TEXT_ZH,
    riskTags: MARKET_STRUCTURE_RISK_TAG_TEXT_ZH,
  },
  analysisContext: {
    blockLabels: ANALYSIS_CONTEXT_BLOCK_LABELS_ZH,
    text: ANALYSIS_CONTEXT_TEXT_ZH,
    missingReasons: ANALYSIS_CONTEXT_MISSING_REASON_LABELS_ZH,
    unknownReasonDetails: ANALYSIS_CONTEXT_UNKNOWN_REASON_DETAILS_ZH,
    statusFallbackGuidance: ANALYSIS_CONTEXT_STATUS_FALLBACK_GUIDANCE_ZH,
  },
  reportDiagnostics: {
    text: REPORT_DIAGNOSTICS_TEXT_ZH,
  },
  marketReview: {
    text: MARKET_REVIEW_TEXT_ZH,
  },
  reportNews: {
    sourceText: REPORT_NEWS_SOURCE_TEXT_ZH,
  },
  sentimentLabels: SENTIMENT_LABEL_ZH,
} as const;

type WidenText<T> = T extends string ? string : { readonly [K in keyof T]: WidenText<T[K]> };

/** zh-TW 生成檔的型別：與 zh 來源同結構，字面值放寬為 string。 */
export type ReportComponentTextZhTw = WidenText<typeof REPORT_COMPONENT_TEXT_ZH_SOURCE>;
