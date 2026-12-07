import type React from 'react';
import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  CircleAlert,
  Clock3,
  Play,
  SlidersHorizontal,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  screeningApi,
  type ScreeningCandidate,
  type ScreeningCurrencyThreshold,
  type ScreeningExplanationItem,
  type ScreeningRunSummary,
  type ScreeningScreenResponse,
  type ScreeningScreenTaskStatus,
  type ScreeningStrategy,
} from '../api/screening';
import { createParsedApiError, getParsedApiError, toApiErrorMessage, type ApiErrorCategory, type ParsedApiError } from '../api/error';
import { useUiLanguage } from '../contexts/UiLanguageContext';
import { UI_TEXT, formatUiText, type UiLanguage, type UiTextKey, type UiTextParams } from '../i18n/uiText';
import { SCREENING_TEXT, screeningText, type ScreeningTextKey } from '../locales/screening';
import { screeningExplanationQualityLabel, screeningExplanationSourceLabel, screeningStrategyLabel } from '../locales/featureText';
import { ApiErrorAlert, AppPage, Badge, Button, EmptyState, InlineAlert, Select, Tooltip } from '../components/common';
import { DeskPanel, TemplateFigures } from '../components/report/DeskPanel';
import { useShellSlot } from '../components/layout/ShellSlotContext';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { cn } from '../utils/cn';
import { MISSING_FIGURE, formatSignedNumber, signedToneClass } from '../utils/signedNumber';
import { getUiIntlLocale } from '../utils/uiLanguage';
import { MissingValue, Subline } from '../components/common/TableText';
import { formatCompactMoney, formatEquivalent, fxStatusLabel, needsEquivalent } from '../utils/currencyFormat';

const uiText = (language: UiLanguage, key: UiTextKey, params?: UiTextParams) => formatUiText(UI_TEXT[language][key], params);

const MARKET_IDS = ['us'];
const DEFAULT_MARKET = 'us';
const normalizeMarket = (value: string | null | undefined) =>
  value && MARKET_IDS.includes(value) ? value : DEFAULT_MARKET;
const SCREEN_TASK_STORAGE_KEY = 'dsa.screening.activeScreenTask.v1';
const SCREEN_TASK_POLL_INTERVAL_MS = 2000;
const CUSTOM_STRATEGY_OPTION_VALUE = '__custom_strategy__';
const STRATEGY_CATEGORY_LABELS: Record<string, ScreeningTextKey> = {
  framework: 'framework',
  income: 'income',
  momentum: 'momentum',
  quality: 'quality',
  reversal: 'reversal',
  trend: 'trend',
  value: 'value',
};

const formatStrategyCategory = (language: UiLanguage, value?: string) => {
  const normalized = value?.trim();
  if (!normalized) {
    return SCREENING_TEXT[language].custom;
  }
  return SCREENING_TEXT[language][STRATEGY_CATEGORY_LABELS[normalized.toLowerCase()]] || normalized;
};

type PersistedScreenTask = {
  taskId: string;
  runId?: string;
  market: string;
  strategy: string;
  maxResults: number;
};

const formatRunCreatedAt = (language: UiLanguage, value: string | null | undefined) => {
  if (!value) {
    return SCREENING_TEXT[language].unknownTime;
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return value;
  }
  return parsed.toLocaleString(getUiIntlLocale(language), {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
};

// Built-in strategies are labelled by id in the interface language; unknown ids keep the backend name/description.
const strategyLabel = (language: UiLanguage, item: ScreeningStrategy) =>
  screeningStrategyLabel(language, item.id, item.name || item.title, item.description);

// Retain the stored strategy ID when a strategy is no longer in the catalog.
const formatHistoryStrategyName = (language: UiLanguage, strategyId: string, strategies: ScreeningStrategy[]): string => {
  const matched = strategies.find((item) => item.id === strategyId);
  return (matched ? strategyLabel(language, matched).name : '') || strategyId || SCREENING_TEXT[language].unknownStrategy;
};

// Stored runs may carry the retired mainland market `cn`; it stays readable with a retired label.
const formatHistoryMarketLabel = (language: UiLanguage, marketId: string | null | undefined): string => {
  if (marketId === 'us') return SCREENING_TEXT[language].marketUs;
  if (marketId === 'cn') return SCREENING_TEXT[language].marketCnRetired;
  return marketId || SCREENING_TEXT[language].marketUs;
};

const readPersistedScreenTask = (): PersistedScreenTask | null => {
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    const raw = window.sessionStorage.getItem(SCREEN_TASK_STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw) as Partial<PersistedScreenTask>;
    if (typeof parsed.taskId !== 'string' || !parsed.taskId.trim()) {
      return null;
    }
    const restoredMaxResults = Number(parsed.maxResults);
    return {
      taskId: parsed.taskId,
      runId: typeof parsed.runId === 'string' && parsed.runId.trim() ? parsed.runId : undefined,
      market: normalizeMarket(typeof parsed.market === 'string' ? parsed.market.trim() : ''),
      strategy: typeof parsed.strategy === 'string' && parsed.strategy.trim() ? parsed.strategy : 'dual_low',
      maxResults: Number.isFinite(restoredMaxResults) ? Math.min(100, Math.max(1, restoredMaxResults)) : 3,
    };
  } catch {
    return null;
  }
};

const persistScreenTask = (task: PersistedScreenTask) => {
  try {
    window.sessionStorage.setItem(SCREEN_TASK_STORAGE_KEY, JSON.stringify(task));
  } catch {
    // Session storage is best-effort; polling still works while the page stays mounted.
  }
};

const clearPersistedScreenTask = () => {
  try {
    window.sessionStorage.removeItem(SCREEN_TASK_STORAGE_KEY);
  } catch {
    // Ignore storage cleanup failures.
  }
};

const isUnrecoverableScreenTaskError = (error: ParsedApiError) =>
  error.code === 'screening_screen_task_not_found';

const formatRecoverableScreenTaskPollingError = (language: UiLanguage, error: ParsedApiError) => {
  if (error.category === 'upstream_timeout') {
    return SCREENING_TEXT[language].pollTimeout;
  }
  if (error.category === 'upstream_network' || error.category === 'local_connection_failed') {
    return SCREENING_TEXT[language].pollNetwork;
  }
  return formatScreeningApiError(language, error, SCREENING_TEXT[language].pollRetry);
};

const formatAmount = (language: UiLanguage, value: unknown) => {
  if (value == null || value === '' || Number.isNaN(Number(value))) {
    return MISSING_FIGURE;
  }
  const amount = Number(value);
  if (language === 'en') {
    for (const [divisor, suffix] of [[1e9, 'B'], [1e6, 'M'], [1e3, 'K']] as const) {
      if (Math.abs(amount) >= divisor) return `${(amount / divisor).toFixed(2)} ${suffix}`;
    }
    return amount.toFixed(2);
  }
  if (Math.abs(amount) >= 100_000_000) {
    // en 已於上方分支返回；此處僅中文介面（zh / zh-TW）。
    return screeningText(language, 'amountHundredMillion', { value: (amount / 100_000_000).toFixed(2) });
  }
  if (Math.abs(amount) >= 10_000) {
    return screeningText(language, 'amountTenThousand', { value: (amount / 10_000).toFixed(2) });
  }
  return amount.toFixed(2);
};

const THRESHOLD_LABEL_KEYS = {
  amount_min: 'thresholdAmountMin',
  market_cap_min: 'thresholdMarketCapMin',
  market_cap_max: 'thresholdMarketCapMax',
} as const;

/** A strategy amount threshold: base currency first (`$1.4M`), the YAML native amount second (`¥1,000 萬`). */
const ThresholdFigure: React.FC<{ threshold: ScreeningCurrencyThreshold; language: UiLanguage }> = ({ threshold, language }) => {
  const labelKey = THRESHOLD_LABEL_KEYS[threshold.key as keyof typeof THRESHOLD_LABEL_KEYS];
  if (!labelKey) return null;
  const native = formatCompactMoney(threshold.value, threshold.currency, language);
  const sameCurrency = !needsEquivalent(threshold.currency, threshold.baseCurrency);
  const hasBase = !sameCurrency && threshold.fxStatus !== 'missing' && threshold.baseValue != null;
  const primary = hasBase ? formatCompactMoney(threshold.baseValue, threshold.baseCurrency, language) : native;
  return (
    <span data-threshold={threshold.key}>
      <span className="font-mono text-foreground" data-figure="">{screeningText(language, labelKey, { value: primary })}</span>
      {hasBase && threshold.fxStatus === 'stale' ? (
        <span className="ml-1 text-warning">{fxStatusLabel('stale', language)}</span>
      ) : null}
      {hasBase ? (
        <span className="ml-1.5 font-mono text-muted-text" data-native="" data-figure="">{native}</span>
      ) : null}
      {!sameCurrency && !hasBase ? (
        <span className="ml-1.5 text-warning">{fxStatusLabel('missing', language)}</span>
      ) : null}
    </span>
  );
};

const formatPercent = (value: unknown) => {
  if (value == null || value === '' || Number.isNaN(Number(value))) {
    return MISSING_FIGURE;
  }
  return `${(Number(value) * 100).toFixed(0)}%`;
};

/** A finite number, or null for a missing or non-finite value (rendered as a muted —). */
const toFiniteNumber = (value: unknown): number | null => {
  if (value == null || value === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

/** Fixed-decimal figure, or a muted — when the value is missing. */
const Figure: React.FC<{ value: unknown; digits?: number }> = ({ value, digits = 2 }) => {
  const parsed = toFiniteNumber(value);
  return parsed == null ? <MissingValue /> : <>{parsed.toFixed(digits)}</>;
};

/** Signed percent change: +1.23% in --market-up, −0.50% in --market-down, 0.00% and — in --muted-text. */
const SignedPercent: React.FC<{ value: unknown }> = ({ value }) => {
  const parsed = toFiniteNumber(value);
  if (parsed == null) return <MissingValue />;
  return <span className={signedToneClass(parsed, 2)}>{formatSignedNumber(parsed, 2)}%</span>;
};

const TABLE_HEAD = 'px-4 py-2 text-xs font-medium text-muted-text';
const TABLE_CELL = 'px-4 py-2.5';
const TABLE_FIGURE = 'whitespace-nowrap text-right font-mono';
/** ≥1180px fixed-layout table: tighter gutters and one-line cells so short labels never stack. */
const WIDE_HEAD = 'overflow-hidden text-ellipsis whitespace-nowrap px-3 py-2 text-xs font-medium text-muted-text';
const WIDE_CELL = 'overflow-hidden text-ellipsis whitespace-nowrap px-3 py-2.5';

/** One-line text truncated with an ellipsis; the full value is offered in a hover Tooltip (screen readers read the full text). */
const TruncatedText: React.FC<{ text: string; className?: string }> = ({ text, className }) => (
  <Tooltip content={text} className="flex min-w-0 max-w-full">
    <span className={cn('block min-w-0 truncate', className)}>{text}</span>
  </Tooltip>
);

const FACTOR_LABELS: Record<string, ScreeningTextKey> = {
  value: 'valuation',
  liquidity: 'liquidity',
  momentum: 'momentum',
  reversal: 'reversal',
  activity: 'activity',
  stability: 'stability',
  size: 'size',
  themeHeat: 'themeHeat',
  theme_heat: 'themeHeat',
  topicAlignment: 'topicAlignment',
  topic_alignment: 'topicAlignment',
};

const getCandidateReason = (language: UiLanguage, item: ScreeningCandidate) => {
  if (item.llmThesis || item.llmScore != null) {
    return item.reason || item.llmThesis || SCREENING_TEXT[language].llmDone;
  }
  if (item.reason) {
    return item.reason;
  }
  const summaries = item.postAnalysisSummaries || {};
  const summary = Object.values(summaries).find((value) => typeof value === 'string' && value.trim());
  if (typeof summary === 'string') {
    return summary;
  }
  return SCREENING_TEXT[language].noSummary;
};

const getSignal = (language: UiLanguage, item: ScreeningCandidate) => {
  const rawSignal = item.raw.action ?? item.raw.signal ?? item.raw.recommendation;
  return typeof rawSignal === 'string' && rawSignal.trim() ? rawSignal : SCREENING_TEXT[language].watch;
};

const getFactorEntries = (item: ScreeningCandidate) =>
  Object.entries(item.factorScores || {})
    .filter(([, value]) => typeof value === 'number')
    .sort((a, b) => Number(b[1]) - Number(a[1]))
    .slice(0, 6);

const getSelectionExplanations = (language: UiLanguage, item: ScreeningCandidate): ScreeningExplanationItem[] => {
  if (item.whySelected?.length) return item.whySelected;
  // Legacy runs lack provenance. Retain every stored summary as unknown rather
  // than re-scoring historical factors or asserting it was observed.
  const summaries = Array.from(new Set(
    [item.reason, item.llmThesis, ...Object.values(item.postAnalysisSummaries || {})]
      .filter((value): value is string => typeof value === 'string' && Boolean(value.trim()))
      .map((value) => value.trim()),
  ));
  return summaries.map((summary) => ({
    code: 'legacy_summary',
    text: screeningText(language, 'legacySummary', { summary }),
    source: 'legacy_result',
    quality: 'unknown',
  }));
};

const ExplanationItems = ({ items, emptyText }: { items?: ScreeningExplanationItem[]; emptyText: string }) => {
  const { language } = useUiLanguage();
  if (!items?.length) return <p className="mt-1 text-sm leading-6 text-foreground">{emptyText}</p>;
  return (
    <ul className="mt-1">
      {items.map((item, index) => (
        <li key={`${item.code}-${item.source}-${index}`} className="border-t border-border py-2 first:border-t-0">
          <p className="text-sm leading-6 text-foreground">{item.text}</p>
          <p className="mt-1 text-xs text-secondary-text">
            {SCREENING_TEXT[language].sourceLabel}{screeningExplanationSourceLabel(language, item.source)} {SCREENING_TEXT[language].qualityLabel}{screeningExplanationQualityLabel(language, item.quality)}
          </p>
        </li>
      ))}
    </ul>
  );
};

const toMessageList = (values: string[] | undefined) =>
  Array.isArray(values) ? values.map((value) => String(value).trim()).filter(Boolean) : [];

const KNOWN_SNAPSHOT_SOURCES = new Set(['yfinance']);
const MAX_MESSAGE_DETAIL_LENGTH = 96;

const truncateMessageDetail = (value: string, maxLength = MAX_MESSAGE_DETAIL_LENGTH) => {
  const text = value.replace(/\s+/g, ' ').trim();
  if (text.length <= maxLength) {
    return text;
  }
  return `${text.slice(0, maxLength - 1)}…`;
};

const summarizeScreeningDiagnostic = (language: UiLanguage, detail: string) => {
  if (/no_json_found|invalid_response|coverage below threshold/i.test(detail)) {
    return SCREENING_TEXT[language].invalidRanking;
  }
  if (/call_failed/i.test(detail)) {
    return SCREENING_TEXT[language].modelFailed;
  }
  if (/trade_cal returned no open trading days/i.test(detail)) {
    return SCREENING_TEXT[language].calendarEmpty;
  }
  if (/too many requests|rate limit|http\s*429/i.test(detail)) {
    return SCREENING_TEXT[language].rateLimited;
  }
  if (/403 forbidden|forbidden|access denied/i.test(detail)) {
    return SCREENING_TEXT[language].accessDenied;
  }
  if (/timeout|timed out/i.test(detail)) {
    return SCREENING_TEXT[language].timeout;
  }
  if (/RemoteDisconnected|Connection aborted|ProtocolError|ConnectionPool|Max retries exceeded|ProxyError|NameResolutionError/i.test(detail)) {
    return SCREENING_TEXT[language].networkInterrupted;
  }
  if (/missing .*api key|GEMINI_API_KEY|GOOGLE_API_KEY|gemini_api_key/i.test(detail)) {
    return SCREENING_TEXT[language].missingLlmKey;
  }
  if (/returned no data|empty/i.test(detail)) {
    return SCREENING_TEXT[language].noData;
  }

  const withoutUrl = detail
    .replace(/https?:\/\/\S+/gi, 'URL')
    .replace(/\bwith url:\s*\S+/gi, 'with url: URL')
    .replace(/\burl:\s*\S+/gi, 'url: URL');
  return truncateMessageDetail(withoutUrl);
};

const parseSourceDiagnostic = (value: string) => {
  const match = value.match(/^([a-zA-Z0-9_-]+)\s*[:：]\s*(.+)$/);
  if (!match) {
    return null;
  }
  return {
    source: match[1],
    detail: match[2],
  };
};

const normalizeScreenMessageKey = (language: UiLanguage, value: string) => {
  const formatted = formatScreenMessage(language, value);
  return formatted ? formatted.trim().toLowerCase() : value.trim().toLowerCase();
};

const formatEnrichmentSummary = (language: UiLanguage, value: string) =>
  value
    .replace(/DSA行情\s*[:：]\s*/gi, SCREENING_TEXT[language].quotePrefix)
    .replace(/DSA新闻\s*[:：]\s*/gi, SCREENING_TEXT[language].newsPrefix)
    .replace(/DSA事件\s*[:：]\s*/gi, SCREENING_TEXT[language].eventPrefix);

const formatScreenMessage = (language: UiLanguage, value: string) => {
  if (/^DSA provider context applied \d+ of \d+ candidates/i.test(value)) {
    return '';
  }
  if (/^LLM ranking skipped:\s*no LLM config/i.test(value)) {
    return SCREENING_TEXT[language].llmNotConfigured;
  }
  if (/^LLM ranking failed/i.test(value)) {
    return screeningText(language, 'rankingFailed', { detail: summarizeScreeningDiagnostic(language, value) });
  }
  if (/no_json_found|invalid_response|coverage below threshold|call_failed/i.test(value)) {
    return screeningText(language, 'rankingFailed', { detail: summarizeScreeningDiagnostic(language, value) });
  }
  if (/^(?:LLM ranking prompt|LLM context) truncated:/i.test(value)) {
    return '';
  }
  if (/^(?:Remote post-analysis cap|Risk veto excluded|Snapshot hard-filter waterfall|Daily hard-filter waterfall|Daily hard-filter rejections|Candidate context collected rows=)/i.test(value)) {
    return '';
  }
  if (/^Daily K-line (?:enrichment attempted|sources|quality flags|source ordering|source health):?/i.test(value)) {
    return '';
  }
  if (/^Daily K-line enrichment row errors:/i.test(value)) {
    return SCREENING_TEXT[language].dailyPartial;
  }
  if (/^Daily K-line enrichment skipped:/i.test(value)) {
    return SCREENING_TEXT[language].dailySkipped;
  }
  if (/^Candidate context row errors:/i.test(value)) {
    return SCREENING_TEXT[language].contextPartial;
  }
  if (/^Industry\/concepts enrichment:/i.test(value)) {
    return SCREENING_TEXT[language].industryPartial;
  }
  if (/^DSA deep analysis failed for /i.test(value)) {
    return SCREENING_TEXT[language].analysisPartial;
  }

  const snapshotFallback = value.match(/^Snapshot source fallback:\s*(.+)$/i);
  if (snapshotFallback) {
    const parsed = parseSourceDiagnostic(snapshotFallback[1]);
    if (parsed) {
      return screeningText(language, 'sourceFallback', { source: parsed.source, detail: summarizeScreeningDiagnostic(language, parsed.detail) });
    }
    return screeningText(language, 'sourceFallbackDetail', { detail: summarizeScreeningDiagnostic(language, snapshotFallback[1]) });
  }

  const parsed = parseSourceDiagnostic(value);
  if (parsed && KNOWN_SNAPSHOT_SOURCES.has(parsed.source.toLowerCase())) {
    return screeningText(language, 'sourceFallback', { source: parsed.source, detail: summarizeScreeningDiagnostic(language, parsed.detail) });
  }
  return truncateMessageDetail(value);
};

const getScreenMessages = (language: UiLanguage, meta: ScreeningScreenResponse | null) => {
  if (!meta) {
    return [];
  }
  const messages: string[] = [];
  const seen = new Set<string>();
  [...toMessageList(meta.warnings), ...toMessageList(meta.sourceErrors), ...toMessageList(meta.llmParseErrors)].forEach(
    (value) => {
      const key = normalizeScreenMessageKey(language, value);
      if (seen.has(key)) {
        return;
      }
      const message = formatScreenMessage(language, value);
      if (!message) {
        return;
      }
      seen.add(key);
      messages.push(message);
    },
  );
  return messages;
};

const isRunningScreenTask = (status: string | undefined | null) => status === 'pending' || status === 'processing';

const formatScreenTaskFailure = (language: UiLanguage, value: string | null | undefined) => {
  const text = String(value || '').trim();
  if (!text) {
    return SCREENING_TEXT[language].taskFailed;
  }
  return screeningText(language, 'taskFailureDetail', { detail: summarizeScreeningDiagnostic(language, text) });
};

const ScreenAlertMessage: React.FC<{ messages: string[] }> = ({ messages }) => {
  if (messages.length <= 1) {
    return <span>{messages[0]}</span>;
  }
  return (
    <ul className="list-disc space-y-1 pl-4">
      {messages.map((message) => (
        <li key={message}>{message}</li>
      ))}
    </ul>
  );
};

const hasLlmInsight = (item: ScreeningCandidate) =>
  Boolean(
    item.llmThesis ||
      item.llmSector ||
      item.llmTheme ||
      item.llmConfidence != null ||
      item.llmWatchItems?.length ||
      item.llmCatalysts?.length,
  );

const getRiskBadgeVariant = (riskLevel: string | undefined): 'danger' | 'warning' | 'success' | 'default' => {
  if (riskLevel === 'high') return 'danger';
  if (riskLevel === 'medium') return 'warning';
  if (riskLevel === 'low') return 'success';
  return 'default';
};

const getRiskLabel = (language: UiLanguage, riskLevel: string | undefined) => {
  if (riskLevel === 'high') return SCREENING_TEXT[language].highRisk;
  if (riskLevel === 'medium') return SCREENING_TEXT[language].mediumRisk;
  if (riskLevel === 'low') return SCREENING_TEXT[language].lowRisk;
  return SCREENING_TEXT[language].riskUnknown;
};

/**
 * Risk level badge. The opaque --card fill keeps the semantic text ≥4.5:1 in the day theme even on a
 * --hover (hovered or expanded) row, where the default translucent tint drops 低 to 4.2:1.
 */
const RiskBadge: React.FC<{ language: UiLanguage; riskLevel: string | undefined }> = ({ language, riskLevel }) => (
  <Badge variant={getRiskBadgeVariant(riskLevel)} className="whitespace-nowrap bg-card" data-risk-level={riskLevel || 'unknown'}>
    {getRiskLabel(language, riskLevel)}
  </Badge>
);

// Store message renderers rather than translated strings. Async callbacks remain
// independent of UI language, so toggling it never restarts requests or polling.
type ScreeningMessage = (language: UiLanguage) => string;
const useScreeningMessage = (language: UiLanguage, initial?: ScreeningMessage) => {
  const [message, setMessage] = useState<{ render: ScreeningMessage } | null>(() => initial ? { render: initial } : null);
  const update = useCallback((next: ScreeningMessage | null) => {
    setMessage(next ? { render: next } : null);
  }, []);
  return [message?.render(language) || '', update] as const;
};

const formatScreeningApiError = (language: UiLanguage, error: unknown, fallback: string): string => {
  // 中文介面（zh / zh-TW）沿用 toApiErrorMessage；fallback 由呼叫端依語言提供（zh-TW 為繁體）。
  if (language !== 'en') return toApiErrorMessage(error, fallback, language);
  const parsed = getParsedApiError(error);
  if (parsed.code === 'screening_screen_task_not_found') return SCREENING_TEXT[language].taskMissing;
  if (parsed.code === 'screening_unavailable') return SCREENING_TEXT[language].screeningNotReady;
  if (parsed.code === 'screening_screen_failed') return SCREENING_TEXT[language].screeningRequestFailed;
  if (parsed.category === 'upstream_timeout') return SCREENING_TEXT[language].requestTimeout;
  if (parsed.category === 'upstream_network' || parsed.category === 'local_connection_failed') {
    return SCREENING_TEXT[language].requestNetwork;
  }
  // Unknown server details are data, not translation keys. Preserve them.
  return parsed.rawMessage ? `${fallback}: ${parsed.rawMessage}` : fallback;
};

// Built-in task progress strings have no language field in the API. Match only
// known (Simplified Chinese) messages; provider-written messages remain untouched.
// zh-match: built-in screening task progress messages
const SCREEN_TASK_PROGRESS_KEYS: Record<string, ScreeningTextKey> = {
  '选股任务已提交': 'taskProgressSubmitted',
  '任务执行中': 'taskProgressRunning',
  '正在执行选股，外部数据源较慢时会持续后台运行': 'taskProgressBackground',
  '正在补充入选股票的新闻与事件': 'taskProgressNews',
  '任务执行完成': 'taskProgressCompleted',
  '正在读取全市场快照': 'taskProgressSnapshot',
  '正在补充候选行情与基本面': 'taskProgressEnriching',
  '正在执行 LLM 候选重排': 'taskProgressReranking',
  '正在执行最终评分与风险校验': 'taskProgressFinalScoring',
  '选股核心流程完成': 'taskProgressCoreCompleted',
};

const formatScreenTaskMessage = (language: UiLanguage, message: string | null | undefined, status: string) => {
  if (language === 'zh') return message || '';
  if (message && Object.hasOwn(SCREEN_TASK_PROGRESS_KEYS, message)) {
    return screeningText(language, SCREEN_TASK_PROGRESS_KEYS[message]);
  }
  const filtered = message?.match(/^快照筛选完成，保留 (\d+) 条候选$/);
  if (filtered) return screeningText(language, 'taskProgressSnapshotFiltered', { count: filtered[1] });
  const preparing = message?.match(/^选股已完成，正在整理 (\d+) 条候选$/);
  if (preparing) return screeningText(language, 'taskProgressPreparing', { count: preparing[1] });
  if (message) return message;
  // 中文介面（zh / zh-TW）與 zh 相同：沒有訊息時回傳空字串，由呼叫端決定預設文案。
  if (language !== 'en') return '';
  return screeningText(language, status === 'pending' ? 'taskPending' : status === 'processing' ? 'taskProcessing' : 'completed');
};

const StockScreeningPage: React.FC = () => {
  const { language, t } = useUiLanguage();
  const navigate = useNavigate();
  const pageTitle = t('layout.route.screening.title');

  useEffect(() => {
    document.title = `${pageTitle} - DSA`;
  }, [pageTitle]);
  const [restoredTask] = useState<PersistedScreenTask | null>(() => readPersistedScreenTask());
  const [statusState, setStatusState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [statusError, setStatusError] = useScreeningMessage(language);
  const [statusAttempt, setStatusAttempt] = useState(0);
  const [enabled, setEnabled] = useState(false);
  const [available, setAvailable] = useState(false);
  const [market, setMarket] = useState(normalizeMarket(restoredTask?.market));
  const [strategy, setStrategy] = useState(restoredTask?.strategy || 'dual_low');
  const [strategies, setStrategies] = useState<ScreeningStrategy[]>([]);
  const [maxResults, setMaxResults] = useState(restoredTask?.maxResults || 3);
  const [candidates, setCandidates] = useState<ScreeningCandidate[]>([]);
  const historyRunRequestIdRef = useRef(0);
  const [screenMeta, setScreenMeta] = useState<ScreeningScreenResponse | null>(null);
  const [expandedCode, setExpandedCode] = useState<string | null>(null);
  const [loading, setLoading] = useState(Boolean(restoredTask?.taskId));
  const [enabling, setEnabling] = useState(false);
  const [historyRuns, setHistoryRuns] = useState<ScreeningRunSummary[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useScreeningMessage(language);
  const [restoreResolved, setRestoreResolved] = useState(() => !restoredTask?.runId);
  // 标记当前 strategy 是否来自历史 run（刷新自动恢复或手动历史选择）的上下文同步。
  // 为 true 时 loadStrategies 跳过“不在列表则回退第一项”的归一化，
  // 防止迟到的 /strategies 响应把历史上下文改写回默认策略。
  const historyContextStrategyRef = useRef(false);
  const [loadingStrategies, setLoadingStrategies] = useState(false);
  const [error, setError] = useScreeningMessage(language);
  // A failed screening run is reported in place with the next step for its category and a 重试 that re-runs it.
  const [runFailure, setRunFailure] = useScreeningMessage(language);
  const [runFailureCategory, setRunFailureCategory] = useState<ApiErrorCategory>('unknown');
  const [strategyLoadError, setStrategyLoadError] = useScreeningMessage(language);
  const [activeTaskId, setActiveTaskId] = useState<string | null>(restoredTask?.taskId ?? null);
  const [taskProgress, setTaskProgress] = useState(restoredTask?.taskId ? 10 : 0);
  const [taskMessage, setTaskMessage] = useScreeningMessage(language, (language) => restoredTask?.taskId ? SCREENING_TEXT[language].restoringTask : '');

  const copy = SCREENING_TEXT[language];
  const selectedStrategy = useMemo(() => strategies.find((item) => item.id === strategy), [strategies, strategy]);
  const selectedStrategyLabel = selectedStrategy ? strategyLabel(language, selectedStrategy) : null;
  const selectedStrategyTitle = selectedStrategyLabel?.name || copy.customStrategy;
  const selectedStrategyTag = formatStrategyCategory(language,
    selectedStrategy?.category || selectedStrategy?.tag || selectedStrategy?.tags?.[0],
  );
  const displayedStrategy = selectedStrategy ? selectedStrategyTitle : screeningText(language, 'customStrategyValue', { strategy });
  const screenMessages = useMemo(() => getScreenMessages(language, screenMeta), [language, screenMeta]);
  const factorRanking = Boolean(screenMeta && (screenMeta.rankingMode === 'factor' || screenMeta.llmRanked === false));
  const llmFailed = Boolean(factorRanking && screenMeta?.llmFailureReason);
  const alertMessages = llmFailed
    ? screenMessages.length > 0
      ? screenMessages
      : [copy.factorFallback]
    : screenMessages;
  const isScreeningEnabled = statusState === 'ready' && enabled && available;
  const statusText = statusState === 'loading'
    ? copy.checkingStatus
    : statusState === 'error'
      ? copy.unknownStatus
      : !enabled
        ? copy.disabled
        : available ? copy.enabled : copy.screeningUnavailable;

  const applyScreenResult = useCallback((result: ScreeningScreenResponse) => {
    const nextCandidates = result.candidates || [];
    setScreenMeta(result);
    setCandidates(nextCandidates);
    setExpandedCode(nextCandidates[0]?.code ?? null);
  }, []);

  const loadHistory = useCallback(async () => {
    setHistoryLoading(true);
    setHistoryError(null);
    try {
      const result = await screeningApi.getHistory({ limit: 10 });
      setHistoryRuns(result.runs || []);
    } catch (err) {
      setHistoryError((language) => formatScreeningApiError(language, err, SCREENING_TEXT[language].historyLoadFailed));
    } finally {
      setHistoryLoading(false);
    }
  }, [setHistoryError]);

  const handleHistoryRunSelect = useCallback(async (runId: string) => {
    // 竞态防护：快速切换历史条目时，只应用最新一次请求的响应
    const requestId = historyRunRequestIdRef.current + 1;
    historyRunRequestIdRef.current = requestId;
    const isCurrentRequest = () => historyRunRequestIdRef.current === requestId;
    // 与运行中的选股任务互斥：手动选择历史记录后，暂停/取消后台任务轮询，
    // 避免任务完成后把当前任务的候选结果回写到历史上下文中。
    setActiveTaskId(null);
    setHistoryError(null);
    setLoading(true);
    try {
      const detail = await screeningApi.getRun(runId);
      if (!isCurrentRequest()) {
        return;
      }
      if (detail?.result) {
        applyScreenResult(detail.result);
        historyContextStrategyRef.current = true;
        // 同步持久化恢复指针：刷新后应恢复用户刚选中的历史 run，
        // 而不是停留在更早的 task/run。历史详情不携带 taskId，以 runId
        // 作为占位——正常路径刷新走 getRun(runId) 恢复、不会触发轮询；
        // 若该 run 恢复失败，占位轮询会命中不可恢复错误并清理过期指针。
        persistScreenTask({
          taskId: runId,
          runId,
          market: detail.market || market,
          strategy: detail.strategy || strategy,
          maxResults,
        });
        // 同步历史 run 的策略与市场上下文，确保结果区文案和后续深度分析
        // 使用该历史 run 对应的 strategy/market，而不是当前表单的选择
        if (detail.strategy) {
          setStrategy(detail.strategy);
        }
        if (detail.market) {
          setMarket(normalizeMarket(detail.market));
        }
        setError(null);
        setTaskProgress(100);
        setTaskMessage((language) => SCREENING_TEXT[language].historyLoaded);
      } else {
        setError((language) => SCREENING_TEXT[language].historyMissing);
      }
    } catch (err) {
      if (!isCurrentRequest()) {
        return;
      }
      setError((language) => formatScreeningApiError(language, err, SCREENING_TEXT[language].historyResultFailed));
    } finally {
      if (isCurrentRequest()) {
        setLoading(false);
      }
    }
  }, [setError, setHistoryError, setTaskMessage, applyScreenResult, market, maxResults, strategy]);

  const clearScreeningResults = () => {
    setCandidates([]);
    setScreenMeta(null);
    setExpandedCode(null);
  };

  const loadStrategies = useCallback(async () => {
    setLoadingStrategies(true);
    try {
      setStrategyLoadError(null);
      const result = await screeningApi.getStrategies();
      const loadedStrategies = result.strategies || [];
      setStrategies(loadedStrategies);
      // 历史 run 的自定义/下线策略不在当前列表属预期行为，不做“回退第一项”的归一化，
      // 否则迟到的策略列表会把刚恢复好的上下文改写回默认策略。
      if (loadedStrategies.length > 0 && !historyContextStrategyRef.current) {
        setStrategy((currentStrategy) =>
          loadedStrategies.some((item) => item.id === currentStrategy) ? currentStrategy : loadedStrategies[0].id,
        );
      }
    } catch (err) {
      setStrategies([]);
      setStrategyLoadError((language) => language !== 'en' && err instanceof Error ? err.message : formatScreeningApiError(language, err, SCREENING_TEXT[language].strategiesFailed));
    } finally {
      setLoadingStrategies(false);
    }
  }, [setStrategyLoadError]);

  const handleAnalyzeCandidate = useCallback((candidate: ScreeningCandidate) => {
    const stockCode = String(candidate.code || '').trim();
    if (!stockCode) {
      return;
    }
    const stockName = String(candidate.name || stockCode).trim();
    const analysisSkills = (selectedStrategy?.analysisSkills || []).filter(Boolean);
    navigate('/', {
      state: {
        stockCode,
        stockName,
        autoAnalyze: true,
        selectionSource: 'screening_result',
        ...(analysisSkills.length > 0 ? { skills: analysisSkills } : {}),
      },
    });
  }, [navigate, selectedStrategy]);

  useEffect(() => {
    let active = true;
    screeningApi
      .getStatus()
      .then((status) => {
        if (!active) {
          return;
        }
        setEnabled(status.enabled);
        setAvailable(status.available);
        setStatusState('ready');
        if (status.enabled && status.available) {
          void loadStrategies();
          void loadHistory();
        }
      })
      .catch((err) => {
        if (active) {
          setStatusError((language) => formatScreeningApiError(language, err, SCREENING_TEXT[language].statusFailed));
          setStatusState('error');
        }
      });
    return () => {
      active = false;
    };
  }, [loadHistory, loadStrategies, setStatusError, statusAttempt]);

  // 刷新后优先从 history API 按 run_id 恢复结果；恢复失败再回退到 task 轮询
  useEffect(() => {
    const runId = restoredTask?.runId;
    if (!runId) {
      setRestoreResolved(true);
      return undefined;
    }
    let active = true;
    setLoading(true);
    // 记录自动恢复的请求基准：若在自动恢复返回前用户手动点开了历史记录
    // （historyRunRequestIdRef 被 handleHistoryRunSelect 递增），则放弃本次自动恢复响应，
    // 避免较晚返回的自动恢复把页面切回旧 run，覆盖用户最新一次的历史选择。
    const restoreRequestBase = historyRunRequestIdRef.current;
    screeningApi
      .getRun(runId)
      .then((detail) => {
        if (!active || historyRunRequestIdRef.current !== restoreRequestBase) {
          return;
        }
        if (detail?.result) {
          applyScreenResult(detail.result);
          historyContextStrategyRef.current = true;
          // 同步恢复该历史 run 的策略与市场上下文，避免结果区展示和
          // 深度分析沿用当前表单策略（与 handleHistoryRunSelect 一致）
          if (detail.strategy) {
            setStrategy(detail.strategy);
          }
          if (detail.market) {
            setMarket(detail.market);
          }
          setError(null);
          setTaskProgress(100);
          setTaskMessage((language) => SCREENING_TEXT[language].historyRestored);
          setActiveTaskId(null);
        }
      })
      .catch(() => {
        // 历史记录恢复失败（run 不存在或服务重启），回退到 task 轮询；
        // 若用户已手动选择了历史记录，则不再回退，保持用户的选择。
        if (active && historyRunRequestIdRef.current === restoreRequestBase) {
          setActiveTaskId(restoredTask?.taskId ?? null);
        }
      })
      .finally(() => {
        // 无论结果是否过期都要解除自动恢复门闩，否则新任务的轮询会被阻塞到旧请求超时。
        if (active) {
          setRestoreResolved(true);
        }
        // 过期的自动恢复不得触碰共享 loading：用户手动选择的历史详情请求可能仍在飞行，
        // 提前清掉会重新放开“运行选股”入口，随后迟到的历史响应会覆盖新任务状态。
        if (active && historyRunRequestIdRef.current === restoreRequestBase) {
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [applyScreenResult, restoredTask, setError, setTaskMessage]);

  useEffect(() => {
    if (!activeTaskId || !restoreResolved) {
      return undefined;
    }

    const pollingTaskId = activeTaskId;
    let active = true;
    let timer: ReturnType<typeof window.setTimeout> | undefined;

    function finishTask() {
      setActiveTaskId(null);
      setLoading(false);
    }

    function applyTaskStatus(task: ScreeningScreenTaskStatus) {
      const nextProgress = Number(task.progress ?? 0);
      setTaskProgress(Number.isFinite(nextProgress) ? nextProgress : 0);
      setTaskMessage((language) => formatScreenTaskMessage(language, task.message, task.status));

      if (task.status === 'completed') {
        if (task.result) {
          applyScreenResult(task.result);
          setError(null);
          // 持久化 runId：刷新后优先从 history API 恢复结果，而非依赖内存 task
          const completedRunId = task.result.runId || screenMeta?.runId;
          if (completedRunId) {
            persistScreenTask({
              taskId: pollingTaskId,
              runId: completedRunId,
              market,
              strategy,
              maxResults,
            });
          }
        } else {
          setError((language) => SCREENING_TEXT[language].completedWithoutResult);
          setCandidates([]);
          setScreenMeta(null);
        }
        finishTask();
        return;
      }

      if (task.status === 'failed') {
        setCandidates([]);
        setScreenMeta(null);
        setExpandedCode(null);
        setRunFailureCategory('unknown');
        setRunFailure((language) => formatScreenTaskFailure(language, task.error || task.message));
        clearPersistedScreenTask();
        finishTask();
        return;
      }

      if (isRunningScreenTask(task.status)) {
        setLoading(true);
        timer = window.setTimeout(pollTask, SCREEN_TASK_POLL_INTERVAL_MS);
        return;
      }

      setError((language) => screeningText(language, 'unknownTaskStatus', { status: task.status || 'unknown' }));
      clearPersistedScreenTask();
      finishTask();
    }

    async function pollTask() {
      try {
        const task = await screeningApi.getScreenTask(pollingTaskId);
        if (!active) {
          return;
        }
        applyTaskStatus(task);
      } catch (err) {
        if (!active) {
          return;
        }
        const parsedError = getParsedApiError(err);
        if (isUnrecoverableScreenTaskError(parsedError)) {
          setError((language) => formatScreeningApiError(language, parsedError, SCREENING_TEXT[language].resubmitTask));
          setCandidates([]);
          setScreenMeta(null);
          clearPersistedScreenTask();
          finishTask();
          return;
        }
        setError((language) => formatRecoverableScreenTaskPollingError(language, parsedError));
        setLoading(true);
        timer = window.setTimeout(pollTask, SCREEN_TASK_POLL_INTERVAL_MS);
      }
    }

    void pollTask();

    return () => {
      active = false;
      if (timer) {
        window.clearTimeout(timer);
      }
    };
  }, [activeTaskId, applyScreenResult, restoreResolved, market, strategy, maxResults, screenMeta?.runId, setError, setRunFailure, setTaskMessage]);

  const handleEnable = async () => {
    setEnabling(true);
    setError(null);
    try {
      await screeningApi.enable(language);
      setEnabled(true);
      setAvailable(true);
      await loadStrategies();
    } catch (err) {
      try {
        const status = await screeningApi.getStatus();
        setEnabled(status.enabled);
        setAvailable(status.available);
        setStatusState('ready');
      } catch (statusErr) {
        setStatusError((language) => formatScreeningApiError(language, statusErr, SCREENING_TEXT[language].statusFailed));
        setStatusState('error');
      }
      setError((language) => language !== 'en' && err instanceof Error ? err.message : formatScreeningApiError(language, err, SCREENING_TEXT[language].enableFailed));
    } finally {
      setEnabling(false);
    }
  };

  const handleStrategyChange = (nextStrategy: string) => {
    if (nextStrategy !== strategy) {
      clearScreeningResults();
    }
    setStrategy(nextStrategy);
  };

  const handleMarketChange = (nextMarket: string) => {
    if (nextMarket !== market) {
      clearScreeningResults();
    }
    setMarket(nextMarket);
  };

  const handleMaxResultsChange = (nextMaxResults: number) => {
    if (nextMaxResults !== maxResults) {
      clearScreeningResults();
    }
    setMaxResults(nextMaxResults);
  };

  const handleSubmit = async () => {
    // 新任务提交即代表用户放弃当前历史/恢复上下文：
    // 递增请求代号作废飞行中的历史详情与自动恢复响应；
    // 解除自动恢复门闩，保证刚提交的任务轮询立即可启动。
    historyRunRequestIdRef.current += 1;
    setRestoreResolved(true);
    setLoading(true);
    setError(null);
    setRunFailure(null);
    setScreenMeta(null);
    setTaskProgress(0);
    setTaskMessage((language) => SCREENING_TEXT[language].submitting);
    try {
      const task = await screeningApi.startScreen({ market, strategy, maxResults });
      persistScreenTask({
        taskId: task.taskId,
        market,
        strategy,
        maxResults,
      });
      setActiveTaskId(task.taskId);
      setTaskProgress(0);
      setTaskMessage((language) => formatScreenTaskMessage(language, task.message, 'pending') || SCREENING_TEXT[language].submitted);
    } catch (err) {
      setCandidates([]);
      setLoading(false);
      setRunFailureCategory(getParsedApiError(err).category);
      setRunFailure((language) => formatScreeningApiError(language, err, SCREENING_TEXT[language].submitFailed));
    }
  };

  const isWide = useMediaQuery('(min-width: 1180px)');
  const isPhone = useMediaQuery('(max-width: 767px)');

  const renderRankingBasis = (item: ScreeningCandidate) => (
    factorRanking ? <span>{copy.factorRanking}</span> : <span className="font-mono" data-figure=""><Figure value={item.llmScore} /></span>
  );

  /** Fields that leave the columns below 1180px (rank, industry, ranking basis; plus price, change and risk on phones). */
  const renderCandidateSubline = (item: ScreeningCandidate, phone: boolean): React.ReactNode[] => [
    <span key="rank">#<span className="font-mono" data-figure="">{item.rank}</span></span>,
    <span key="industry">{item.industry || <MissingValue />}</span>,
    ...(phone
      ? [
        <span key="price">{copy.price} <span className="font-mono" data-figure=""><Figure value={item.price} /></span></span>,
        <span key="change">{copy.change} <span className="font-mono" data-figure="" data-change-cell=""><SignedPercent value={item.changePct} /></span></span>,
      ]
      : []),
    <span key="basis">{copy.rankingBasis} {renderRankingBasis(item)}</span>,
    ...(phone ? [<span key="risk">{copy.risk} {getRiskLabel(language, item.riskLevel)}</span>] : []),
  ];

  const renderExpandButton = (item: ScreeningCandidate, expanded: boolean, detailsId: string, className: string) => (
    <button
      className={cn('inline-flex items-center text-sm font-medium text-primary-text underline-offset-2 transition-colors hover:underline active:bg-pressed', className)}
      type="button"
      aria-expanded={expanded}
      aria-controls={expanded ? detailsId : undefined}
      onClick={() => setExpandedCode(expanded ? null : item.code)}
    >
      {expanded ? copy.collapse : copy.expand}
    </button>
  );

  const renderCandidateDetails = (item: ScreeningCandidate) => {
    const currencyContext = screenMeta?.currencyContext ?? null;
    const factors = getFactorEntries(item);
    const selectionExplanations = getSelectionExplanations(language, item);
    const selectionQuality = item.whySelected?.length
      ? item.explanationQuality?.whySelected || 'unknown'
      : 'unknown';
    const llmInsightAvailable = hasLlmInsight(item);
    const dsaWarnings = item.dsaContext?.warnings || [];
    const dsaNews = item.dsaNews || [];
    const dsaEvents = item.dsaEvents || [];
    return (
      <div className={cn('grid gap-4', isWide && 'grid-cols-[1.1fr_1fr]')}>
        <div className="min-w-0 space-y-3">
          <div className={cn('grid gap-3', !isPhone && 'grid-cols-2')}>
            <DeskPanel title={copy.whySelected}>
              <div className="px-4 pb-3">
                <ExplanationItems items={selectionExplanations} emptyText={copy.noSelectionEvidence} />
                {selectionExplanations.length > 0 ? (
                  <p className="border-t border-border pt-2 text-xs text-secondary-text">{copy.overallQuality}{screeningExplanationQualityLabel(language, selectionQuality)}</p>
                ) : null}
              </div>
            </DeskPanel>
            <DeskPanel title={copy.whyNow}>
              <div className="px-4 pb-3">
                <ExplanationItems items={item.whyNow} emptyText={copy.noTimingEvidence} />
                {item.whyNow?.length ? (
                  <p className="border-t border-border pt-2 text-xs text-secondary-text">{copy.overallQuality}{screeningExplanationQualityLabel(language, item.explanationQuality?.whyNow)}</p>
                ) : null}
              </div>
            </DeskPanel>
          </div>
          <div>
            <p className="text-xs font-semibold text-secondary-text">{copy.summary}</p>
            <p className="mt-1 text-sm leading-6 text-foreground">{getCandidateReason(language, item)}</p>
          </div>
          <div>
            <p className="text-xs font-semibold text-secondary-text">{copy.signal}</p>
            <p className="mt-1 text-sm text-foreground">{getSignal(language, item)}</p>
            <button
              className="mt-2 inline-flex min-h-9 items-center rounded-[var(--radius)] border border-border px-3 text-xs font-semibold text-foreground transition-colors hover:bg-hover"
              type="button"
              onClick={() => handleAnalyzeCandidate(item)}
            >
              {copy.deepAnalysis}
            </button>
          </div>
          {item.dsaAnalysisSummary ? (
            <div>
              <p className="text-xs font-semibold text-secondary-text">{copy.enrichedSummary}</p>
              <p className="mt-1 text-sm leading-6 text-foreground">
                {formatEnrichmentSummary(language, item.dsaAnalysisSummary)}
              </p>
            </div>
          ) : null}
          {llmInsightAvailable ? (
            <div>
              <p className="text-xs font-semibold text-secondary-text">{copy.llmInsights}</p>
              <p className="mt-1 text-sm leading-6 text-foreground">{item.llmThesis || item.reason}</p>
              <p className="mt-1 text-xs text-secondary-text">
                {copy.sector} {item.llmSector || <MissingValue />} {copy.themeLabel} {item.llmTheme || <MissingValue />} {copy.confidenceLabel} {formatPercent(item.llmConfidence)}
              </p>
            </div>
          ) : null}
          <div>
            <p className="text-xs font-semibold text-secondary-text">{copy.riskFlags}</p>
            <p className="mt-1 text-sm text-foreground">
              {[...(item.riskFlags || []), ...(item.llmRisks || [])].length
                ? [...(item.riskFlags || []), ...(item.llmRisks || [])].join(uiText(language, 'common.listSeparator'))
                : copy.none}
            </p>
          </div>
          {item.riskSummary ? (
            <div>
              <p className="text-xs font-semibold text-secondary-text">{copy.riskSummary}</p>
              <p className="mt-1 text-sm text-foreground">{item.riskSummary}</p>
            </div>
          ) : null}
        </div>
        <div className="min-w-0 space-y-3">
          <DeskPanel title={copy.factors}>
            {factors.length > 0 ? (
              <dl className="border-t border-border">
                {factors.map(([key, value]) => (
                  <div key={key} className="flex items-baseline justify-between gap-3 border-b border-border px-4 py-2 last:border-b-0">
                    <dt className="min-w-0 text-xs text-secondary-text">{copy[FACTOR_LABELS[key]] || key}</dt>
                    <dd className="whitespace-nowrap text-right font-mono text-sm text-foreground" data-figure=""><Figure value={value} /></dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p className="px-4 pb-3 text-sm text-secondary-text">{copy.noFactors}</p>
            )}
          </DeskPanel>
          <div>
            <p className="text-xs font-semibold text-secondary-text">{copy.amount}</p>
            {currencyContext ? (
              <p className="mt-1 text-sm text-foreground">
                <span className="font-mono" data-figure="">{formatCompactMoney(item.amount, currencyContext.nativeCurrency, language)}</span>
                {needsEquivalent(currencyContext.nativeCurrency, currencyContext.baseCurrency) && item.amount != null ? (
                  <span className="ml-2 font-mono text-xs text-secondary-text" data-equivalent="" data-figure="">
                    {formatEquivalent({
                      nativeAmount: item.amount,
                      rate: currencyContext.rate,
                      fxStatus: currencyContext.fxStatus,
                      baseCurrency: currencyContext.baseCurrency,
                      language,
                      compact: true,
                    })}
                  </span>
                ) : null}
              </p>
            ) : (
              <p className="mt-1 text-sm text-foreground">{formatAmount(language, item.amount)}</p>
            )}
          </div>
          {item.llmWatchItems?.length ? (
            <div>
              <p className="text-xs font-semibold text-secondary-text">{copy.watchItems}</p>
              <p className="mt-1 text-sm text-foreground">{item.llmWatchItems.join(uiText(language, 'common.listSeparator'))}</p>
            </div>
          ) : null}
          {item.llmCatalysts?.length ? (
            <div>
              <p className="text-xs font-semibold text-secondary-text">{copy.catalysts}</p>
              <p className="mt-1 text-sm text-foreground">{item.llmCatalysts.join(uiText(language, 'common.listSeparator'))}</p>
            </div>
          ) : null}
          <div>
            <p className="text-xs font-semibold text-secondary-text">{copy.relatedNews}</p>
            {dsaNews.length > 0 ? (
              <ul className="mt-1 space-y-1 text-sm text-foreground">
                {dsaNews.slice(0, 3).map((newsItem, newsIndex) => (
                  <li key={`${item.code}-dsa-news-${newsIndex}`}>
                    {newsItem.title || newsItem.snippet || <MissingValue />}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-1 text-sm text-secondary-text">{copy.none}</p>
            )}
          </div>
          <div>
            <p className="text-xs font-semibold text-secondary-text">{copy.events}</p>
            {dsaEvents.length > 0 ? (
              <ul className="mt-1 space-y-1 text-sm text-foreground">
                {dsaEvents.slice(0, 3).map((eventItem, eventIndex) => (
                  <li key={`${item.code}-dsa-event-${eventIndex}`}>
                    {eventItem.title || eventItem.snippet || <MissingValue />}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-1 text-sm text-secondary-text">{copy.none}</p>
            )}
          </div>
          {dsaWarnings.length > 0 ? (
            <div>
              <p className="text-xs font-semibold text-secondary-text">{copy.enrichmentNotices}</p>
              <p className="mt-1 text-sm text-secondary-text">{dsaWarnings.join(uiText(language, 'common.listSeparator'))}</p>
            </div>
          ) : null}
        </div>
      </div>
    );
  };

  // The screening status (a 6px dot and the status text) lives in the shell top bar slot; it is a
  // status, not a button. 开始选股 stays in the filter panel.
  const { setSlot } = useShellSlot();
  useEffect(() => {
    setSlot(
      <span role="status" data-screening-status="" className="inline-flex items-center gap-2 text-sm text-secondary-text">
        <span aria-hidden="true" className={cn('h-1.5 w-1.5 shrink-0 rounded-full', isScreeningEnabled ? 'bg-success' : 'bg-warning')} />
        {statusText}
      </span>,
    );
  }, [isScreeningEnabled, setSlot, statusText]);
  useEffect(() => () => setSlot(null), [setSlot]);

  return (
    <AppPage className="min-w-0 max-w-6xl space-y-6 pb-12 pt-6">
      <h1 className="sr-only">{copy.title}</h1>

      {statusState === 'loading' ? (
        <InlineAlert variant="info" message={copy.loadingConfig} />
      ) : null}

      {statusState === 'error' ? (
        <InlineAlert
          variant="warning"
          title={copy.statusLoadFailed}
          message={statusError}
          action={
            <Button size="sm" onClick={() => {
              setStatusState('loading');
              setStatusError(null);
              setStatusAttempt((attempt) => attempt + 1);
            }}>
              {copy.retry}
            </Button>
          }
        />
      ) : null}

      {statusState === 'ready' && !enabled ? (
        <InlineAlert
          variant="info"
          title={copy.disabled}
          message={copy.enableHint}
          action={
            <Button size="sm" isLoading={enabling} loadingText={copy.enabling} onClick={() => void handleEnable()}>
              {copy.enable}
            </Button>
          }
        />
      ) : null}

      {statusState === 'ready' && enabled && !available ? (
        <InlineAlert
          variant="warning"
          title={copy.screeningUnavailable}
          message={copy.unavailableHint}
        />
      ) : null}

      {error ? <InlineAlert variant="danger" title={copy.requestFailed} message={error} /> : null}

      <section className="rounded-[var(--radius)] border border-border bg-card p-4" data-testid="screening-run-card">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <SlidersHorizontal className="h-4 w-4 text-secondary-text" />
            {copy.run}
          </div>
          <span className="rounded-full border border-border bg-hover px-3 py-1 text-xs font-semibold text-secondary-text">
            {selectedStrategyTag}
          </span>
        </div>

        <div className="grid gap-4 lg:grid-cols-[1fr_1.2fr_180px_auto] lg:items-end">
          <label className="space-y-2 text-xs font-medium text-secondary-text">
            {copy.market}<select
              className="h-11 w-full rounded-[var(--radius)] border border-input bg-transparent px-3 text-sm text-foreground transition-colors hover:border-secondary-text"
              value={market}
              disabled={loading}
              onChange={(event) => handleMarketChange(event.target.value)}
            >
              {MARKET_IDS.map((id) => (
                <option key={id} value={id}>
                  {formatHistoryMarketLabel(language, id)}
                </option>
              ))}
            </select>
          </label>

          <div className="space-y-2 text-xs font-medium text-secondary-text">
            <label htmlFor="screening-strategy">{copy.strategy}</label>
            <Select
              id="screening-strategy"
              value={selectedStrategy ? strategy : CUSTOM_STRATEGY_OPTION_VALUE}
              disabled={loading || loadingStrategies}
              placeholder=""
              options={[
                ...strategies.map((item) => ({
                  value: item.id,
                  label: strategyLabel(language, item).name,
                })),
                { value: CUSTOM_STRATEGY_OPTION_VALUE, label: copy.customStrategyOption },
              ]}
              onChange={(value) =>
                handleStrategyChange(
                  value === CUSTOM_STRATEGY_OPTION_VALUE ? '' : value,
                )
              }
            />
          </div>

          {!selectedStrategy && !loadingStrategies ? (
            <label className="space-y-2 text-xs font-medium text-secondary-text lg:col-start-2">
              {copy.customStrategyId}<input
                aria-label={copy.customStrategyId}
                className="h-11 w-full rounded-[var(--radius)] border border-input bg-transparent px-3 text-sm text-foreground transition-colors hover:border-secondary-text"
                value={strategy}
                disabled={loading}
                placeholder={copy.strategyPlaceholder}
                onChange={(event) => handleStrategyChange(event.target.value)}
              />
            </label>
          ) : null}

          <label className="space-y-2 text-xs font-medium text-secondary-text">
            {copy.resultLimit}<input
              className="h-11 w-full rounded-[var(--radius)] border border-input bg-transparent px-3 text-sm text-foreground transition-colors hover:border-secondary-text"
              type="number"
              min={1}
              max={100}
              value={maxResults}
              disabled={loading}
              onChange={(event) => handleMaxResultsChange(Number(event.target.value))}
            />
          </label>

          <Button
            className="h-11 min-w-40"
            isLoading={loading}
            loadingText={copy.screening}
            disabled={!isScreeningEnabled || loading || !strategy.trim()}
            onClick={() => void handleSubmit()}
          >
            <Play className="h-4 w-4" />
            {copy.run}
          </Button>
        </div>

        <div className="mt-3 rounded-[var(--radius)] border border-border px-3 py-2 text-xs leading-5 text-secondary-text">
          {strategyLoadError
            ? strategyLoadError
            : selectedStrategyLabel?.description || copy.strategyHint}
        </div>
        {!strategyLoadError && selectedStrategy?.currencyThresholds?.length ? (
          <div className="mt-2 flex flex-wrap items-baseline gap-x-4 gap-y-1 text-xs text-secondary-text" data-testid="screening-thresholds">
            <span className="text-muted-text">{screeningText(language, 'thresholdsTitle')}</span>
            {selectedStrategy.currencyThresholds.map((threshold) => (
              <ThresholdFigure key={threshold.key} threshold={threshold} language={language} />
            ))}
          </div>
        ) : null}
        {/* A failed run is reported inside the 執行選股 card, next to the button that retries it. */}
        {runFailure ? (
          <ApiErrorAlert
            className="mt-3"
            error={createParsedApiError({ title: copy.requestFailed, message: runFailure, category: runFailureCategory })}
            actionLabel={uiText(language, 'common.retry')}
            onAction={() => void handleSubmit()}
          />
        ) : null}
      </section>

      {loading || screenMeta ? (
        <section className="rounded-[var(--radius)] border border-border bg-card p-4">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-3">
              <span className={`grid h-7 w-7 place-items-center rounded-full ${loading ? 'text-primary' : 'text-success'}`}>
                {loading ? <CircleAlert className="h-5 w-5" /> : <CheckCircle2 className="h-5 w-5" />}
              </span>
              <div>
                <h2 className="text-sm font-semibold text-foreground">{loading ? copy.running : copy.completed}</h2>
                <p className="mt-1 text-xs text-secondary-text">
                  {loading
                    ? `${taskMessage || copy.executing} · ${taskProgress}%`
                    : `${displayedStrategy} · ${formatHistoryMarketLabel(language, market)}`}
                </p>
              </div>
            </div>
          </div>

          <details className="mt-3 border-t border-border/70 pt-3 text-xs text-secondary-text">
            <summary className="w-fit cursor-pointer font-medium text-secondary-text">{copy.runDetails}</summary>
            <div className="mt-2 grid gap-1">
              <span>{copy.taskLabel}{activeTaskId ? activeTaskId.slice(0, 12) : <MissingValue />}</span>
              <span>{uiText(language, 'common.labelPrefix', { label: 'Run ID' })}{screenMeta?.runId || <MissingValue />}</span>
              <span>
                {copy.snapshot} {screenMeta?.snapshotCount ?? <MissingValue />} {copy.filteredLabel} {screenMeta?.afterFilterCount ?? <MissingValue />} {copy.candidatesLabel} {screenMeta?.candidateCount ?? candidates.length}
              </span>
              <span>
                {copy.rankingLabel}{screenMeta?.llmRanked ? copy.reranking : screenMeta ? copy.deterministicFactors : <MissingValue />}
                {screenMeta?.llmModelUsed ? ` · ${screenMeta.llmModelUsed}` : ''}
                {screenMeta?.llmCoverage != null ? screeningText(language, 'coverage', { percent: formatPercent(screenMeta.llmCoverage) }) : ''}
              </span>
              {screenMeta?.resultVariantPoolSize ? (
                <span>
                  {copy.variantPool} {screenMeta.resultVariantPoolSize} ·{' '}
                  {screenMeta.resultVariantApplied
                    ? screeningText(language, 'rotatedSlots', { count: screenMeta.resultVariantRotatedSlots ?? 0 })
                    : copy.baselineRetained}
                </span>
              ) : null}
              <span>
                {copy.enrichmentLabel}{screenMeta?.dsaEnrichment?.enrichedCount ?? <MissingValue />} / {screenMeta?.dsaEnrichment?.requestedCount ?? <MissingValue />}
              </span>
            </div>
          </details>
        </section>
      ) : null}

      {screenMeta && alertMessages.length > 0 ? (
        <InlineAlert
          variant={llmFailed ? 'warning' : 'info'}
          title={llmFailed ? copy.usingFactors : copy.screeningNotice}
          message={<ScreenAlertMessage messages={alertMessages} />}
        />
      ) : null}

      {screenMeta ? (
        <DeskPanel title={copy.results} data-testid="screening-results">
          <p className="px-4 pb-3 text-xs text-muted-text">
            <TemplateFigures template={copy.candidateCount} params={{ count: candidates.length }} />
          </p>
          {candidates.length === 0 ? (
            <div className="px-4 pb-4">
              <EmptyState title={copy.emptyCandidates} data-testid="screening-results-empty" />
            </div>
          ) : isPhone ? (
            <ul className="border-t border-border" aria-label={copy.results}>
              {candidates.map((item) => {
                const expanded = expandedCode === item.code;
                const detailsId = `screening-candidate-${item.rank}-${item.code}`;
                return (
                  <li
                    key={`${item.rank}-${item.code}`}
                    data-candidate-row=""
                    className={cn('border-b border-border px-4 py-2.5 last:border-b-0', expanded && 'bg-hover shadow-[inset_1px_0_0_hsl(var(--primary))]')}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-foreground">{item.name || item.code}</span>
                        <span className="block font-mono text-xs text-muted-text" data-figure="">{item.code}</span>
                      </span>
                      <span className="shrink-0 whitespace-nowrap text-right font-mono text-base text-foreground" data-figure="">
                        <Figure value={item.score} />
                      </span>
                      {renderExpandButton(item, expanded, detailsId, 'min-h-11 shrink-0 px-1')}
                    </div>
                    <Subline as="p" nowrapItems className="mt-1 text-[13px] text-muted-text" parts={renderCandidateSubline(item, true)} />
                    {expanded ? <div id={detailsId} className="mt-3">{renderCandidateDetails(item)}</div> : null}
                  </li>
                );
              })}
            </ul>
          ) : (
            <table className={cn('w-full border-collapse text-sm', isWide && 'table-fixed')}>
              {isWide ? (
                // Fixed widths for the short columns; the name takes what is left (≈240px at 1180, ≈300px at 1440).
                <colgroup>
                  <col className="w-11" />
                  <col className="w-[84px]" />
                  <col />
                  <col className="w-28" />
                  <col className="w-[88px]" />
                  <col className="w-[92px]" />
                  <col className="w-[72px]" />
                  <col className="w-[120px]" />
                  <col className="w-[88px]" />
                  <col className="w-[88px]" />
                </colgroup>
              ) : null}
              <thead className="border-y border-border text-left">
                <tr>
                  {isWide ? <th scope="col" className={cn(WIDE_HEAD, 'text-right')}>#</th> : null}
                  {isWide ? <th scope="col" className={WIDE_HEAD}>{copy.code}</th> : null}
                  <th scope="col" className={isWide ? WIDE_HEAD : TABLE_HEAD}>{copy.name}</th>
                  {isWide ? <th scope="col" className={WIDE_HEAD}>{copy.industry}</th> : null}
                  <th scope="col" className={cn(isWide ? WIDE_HEAD : TABLE_HEAD, 'whitespace-nowrap text-right')}>{copy.price}</th>
                  <th scope="col" className={cn(isWide ? WIDE_HEAD : TABLE_HEAD, 'whitespace-nowrap text-right')}>{copy.change}</th>
                  <th scope="col" className={cn(isWide ? WIDE_HEAD : TABLE_HEAD, 'whitespace-nowrap text-right')}>{copy.score}</th>
                  {isWide ? <th scope="col" className={WIDE_HEAD}>{copy.rankingBasis}</th> : null}
                  <th scope="col" className={cn(isWide ? WIDE_HEAD : TABLE_HEAD, 'whitespace-nowrap')}>{copy.risk}</th>
                  {isWide ? <th scope="col" className={WIDE_HEAD}>{copy.details}</th> : null}
                </tr>
              </thead>
              <tbody>
                {candidates.map((item) => {
                  const expanded = expandedCode === item.code;
                  const detailsId = `screening-candidate-${item.rank}-${item.code}`;
                  const edge = expanded ? 'shadow-[inset_1px_0_0_hsl(var(--primary))]' : undefined;
                  return (
                    <Fragment key={`${item.rank}-${item.code}`}>
                      <tr
                        data-candidate-row=""
                        className={cn('border-b border-border align-top transition-colors', expanded ? 'bg-hover' : 'hover:bg-hover')}
                      >
                        {isWide ? (
                          <td className={cn(WIDE_CELL, 'text-right font-mono text-muted-text', edge)} data-figure="">{item.rank}</td>
                        ) : null}
                        {isWide ? (
                          <td className={cn(WIDE_CELL, 'font-mono text-foreground')} data-figure="">{item.code}</td>
                        ) : null}
                        {isWide ? (
                          <td className={cn(TABLE_CELL, 'min-w-0 px-3')}>
                            <TruncatedText text={item.name || item.code} className="font-medium text-foreground" />
                          </td>
                        ) : (
                          <td className={cn(TABLE_CELL, 'w-full max-w-0 py-1.5 pr-2', edge)}>
                            {/* 768–1179px: the expand toggle lives in the identity cell so the table keeps five columns. */}
                            <div className="flex min-w-0 items-center gap-2">
                              <div className="min-w-0 flex-1">
                                <span className="block truncate font-medium text-foreground">{item.name || item.code}</span>
                                <Subline
                                  as="span"
                                  nowrapItems
                                  className="mt-0.5 font-mono text-xs text-muted-text"
                                  parts={[<span key="code" data-figure="">{item.code}</span>, ...renderCandidateSubline(item, false)]}
                                />
                              </div>
                              {renderExpandButton(item, expanded, detailsId, 'min-h-10 min-w-10 shrink-0 justify-center whitespace-nowrap px-2')}
                            </div>
                          </td>
                        )}
                        {isWide ? (
                          <td className={cn(TABLE_CELL, 'min-w-0 px-3 text-secondary-text')}>
                            {item.industry ? <TruncatedText text={item.industry} /> : <MissingValue />}
                          </td>
                        ) : null}
                        <td className={cn(isWide ? WIDE_CELL : TABLE_CELL, TABLE_FIGURE, 'text-secondary-text')} data-figure=""><Figure value={item.price} /></td>
                        <td className={cn(isWide ? WIDE_CELL : TABLE_CELL, TABLE_FIGURE)} data-figure="" data-change-cell=""><SignedPercent value={item.changePct} /></td>
                        <td className={cn(isWide ? WIDE_CELL : TABLE_CELL, TABLE_FIGURE, 'font-semibold text-foreground')} data-figure=""><Figure value={item.score} /></td>
                        {isWide ? (
                          <td className={cn(WIDE_CELL, 'text-secondary-text')}>{renderRankingBasis(item)}</td>
                        ) : null}
                        <td className={cn(isWide ? WIDE_CELL : TABLE_CELL, 'whitespace-nowrap')}>
                          <RiskBadge language={language} riskLevel={item.riskLevel} />
                        </td>
                        {isWide ? (
                          <td className={WIDE_CELL}>
                            {renderExpandButton(item, expanded, detailsId, 'min-h-8')}
                          </td>
                        ) : null}
                      </tr>
                      {expanded ? (
                        <tr className="border-b border-border">
                          <td id={detailsId} colSpan={isWide ? 10 : 5} className={cn('px-4 py-4', edge)}>
                            {renderCandidateDetails(item)}
                          </td>
                        </tr>
                      ) : null}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          )}
        </DeskPanel>
      ) : null}

      <section className="rounded-[var(--radius)] border border-border bg-card p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <Clock3 className="h-4 w-4 text-secondary-text" />
            {copy.history}
          </div>
          <button
            type="button"
            className="inline-flex min-h-11 items-center text-xs font-medium text-primary-text underline-offset-2 transition-colors hover:underline active:bg-pressed disabled:cursor-not-allowed disabled:opacity-50 md:min-h-0"
            onClick={() => void loadHistory()}
            disabled={historyLoading}
          >
            {historyLoading ? copy.loading : copy.refresh}
          </button>
        </div>
        {historyError ? (
          <p className="mb-3 text-xs text-danger">{historyError}</p>
        ) : null}
        {historyRuns.length === 0 ? (
          <p className="py-3 text-center text-xs text-secondary-text">
            {historyLoading ? copy.loadingHistory : copy.emptyHistory}
          </p>
        ) : (
          <div className="divide-y divide-border/70">
            {historyRuns.map((run) => (
              <button
                key={run.runId}
                type="button"
                className="flex w-full items-center justify-between gap-3 py-2.5 text-left transition-colors hover:bg-hover/50"
                onClick={() => void handleHistoryRunSelect(run.runId)}
              >
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold text-foreground">
                    {formatHistoryStrategyName(language, run.strategy, strategies)}
                    <span className="ml-2 text-xs font-normal text-secondary-text">
                      {formatHistoryMarketLabel(language, run.market)}
                    </span>
                  </span>
                  <span className="mt-0.5 block text-xs text-secondary-text">
                    {screeningText(language, 'returnedCount', { count: run.candidateCount ?? 0 })}{run.snapshotCount != null ? screeningText(language, 'snapshotCount', { count: run.snapshotCount }) : ''}
                    {run.llmRanked ? copy.rerankingSuffix : ''}
                  </span>
                </span>
                <span className="shrink-0 text-xs text-secondary-text">
                  {formatRunCreatedAt(language, run.createdAt)}
                </span>
              </button>
            ))}
          </div>
        )}
      </section>
    </AppPage>
  );
};

export default StockScreeningPage;
