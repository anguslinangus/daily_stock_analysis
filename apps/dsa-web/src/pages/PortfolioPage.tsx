import type React from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, Layers3, ShieldCheck } from 'lucide-react';
import { decisionSignalsApi } from '../api/decisionSignals';
import { portfolioApi } from '../api/portfolio';
import type { ParsedApiError } from '../api/error';
import { getParsedApiError, localizeParsedApiError } from '../api/error';
import { AllocationBarList, ApiErrorAlert, Badge, Button, ConfirmDialog, EmptyState, InlineAlert, StatusDot } from '../components/common';
import { pushToast } from '../stores/toastStore';
import { buildAllocationRows } from '../utils/allocation';
import { PortfolioSignalSummary } from '../components/decision-signals/DecisionSignalDisplay';
import { DeskPanel, TemplateFigures } from '../components/report/DeskPanel';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { cn } from '../utils/cn';
import { formatSignedNumber, MISSING_FIGURE, signedToneClass } from '../utils/signedNumber';
import { useUiLanguage } from '../contexts/UiLanguageContext';
import { formatUiText, type UiLanguage } from '../i18n/uiText';
import { PORTFOLIO_ENTRY_TEXT, PORTFOLIO_LIMITATION_LABELS, PORTFOLIO_RISK_DASHBOARD_TEXT, PORTFOLIO_TEXT } from '../locales/featureText';
import type { FxRefreshFeedback } from '../utils/portfolioFormat';
import {
  buildFxRefreshFeedback,
  drawdownAsLoss,
  formatBrokerLabel,
  formatCashDirectionLabel,
  formatCorporateActionLabel,
  formatMoney,
  formatPct,
  formatPositionPrice,
  formatSignedPct,
  formatSideLabel,
  getCsvCommitVariant,
  getCsvParseVariant,
  getFxRefreshFeedbackVariant,
  getPositionPriceLabel,
  getTodayIso,
  hasPositionPrice,
} from '../utils/portfolioFormat';
import type {
  DecisionSignalItem,
  DecisionSignalMarket,
} from '../types/decisionSignals';
import type {
  PortfolioAccountItem,
  PortfolioCashDirection,
  PortfolioCashLedgerListItem,
  PortfolioCorporateActionListItem,
  PortfolioCorporateActionType,
  PortfolioCostMethod,
  PortfolioImportBrokerItem,
  PortfolioImportCommitResponse,
  PortfolioImportParseResponse,
  PortfolioPositionItem,
  PortfolioRiskResponse,
  PortfolioSide,
  PortfolioSnapshotResponse,
  PortfolioTradeListItem,
} from '../types/portfolio';
import { areStockCodesEquivalent, normalizeStockCode } from '../utils/stockCode';
import { parseDecisionSignalDate } from '../utils/decisionSignalTime';
import { buildDecisionActionLabelMap, getDecisionActionLabel } from '../utils/decisionAction';
import { MissingValue } from '../components/common/TableText';
import { SUPPORTED_CURRENCIES } from '../utils/currencyFormat';

const UNCLASSIFIED_SECTOR = 'UNCLASSIFIED';
const DEFAULT_PAGE_SIZE = 20;
const PORTFOLIO_SIGNAL_LOOKUP_CONCURRENCY = 6;
const FALLBACK_BROKERS: PortfolioImportBrokerItem[] = [
  { broker: 'huatai', aliases: [] },
  { broker: 'citic', aliases: ['zhongxin'] },
  { broker: 'cmb', aliases: ['cmbchina', 'zhaoshang'] },
];

type AccountOption = 'all' | number;
type EventType = 'trade' | 'cash' | 'corporate';

type FlatPosition = PortfolioPositionItem & {
  accountId: number;
  accountName: string;
};

type PortfolioSignalLookup = {
  stockCode: string;
  market?: DecisionSignalMarket;
};

type PortfolioSignalLookupResult = {
  items: DecisionSignalItem[];
  error: ParsedApiError | null;
};

type PendingDelete =
  | { eventType: 'trade'; id: number; message: string }
  | { eventType: 'cash'; id: number; message: string }
  | { eventType: 'corporate'; id: number; message: string };

type PendingAccountDelete = {
  accountId: number;
  accountName: string;
};

type FxRefreshContext = {
  viewKey: string;
  requestId: number;
};

type AccountFormField = 'name' | 'broker' | 'base_currency' | 'market';

const PORTFOLIO_INPUT_CLASS =
  'input-surface input-focus h-11 w-full rounded-[var(--radius)] border bg-transparent px-4 text-sm transition-all disabled:cursor-not-allowed disabled:opacity-60';
const PORTFOLIO_SELECT_CLASS = `${PORTFOLIO_INPUT_CLASS} appearance-none pr-10`;
const PORTFOLIO_FILE_PICKER_CLASS =
  'input-surface input-focus flex h-11 w-full cursor-pointer items-center justify-center rounded-[var(--radius)] border bg-transparent px-4 text-sm transition-all disabled:cursor-not-allowed disabled:opacity-60';

type RiskDashboardText = typeof PORTFOLIO_RISK_DASHBOARD_TEXT[UiLanguage];
type PortfolioRiskFlagTone = 'success' | 'warning' | 'danger' | 'neutral';

type PortfolioRiskFlag = {
  key: string;
  label: string;
  value: string;
  detail: string;
  tone: PortfolioRiskFlagTone;
  /** Text color of the value when it is a signed change (drawdown); other values stay --foreground. */
  valueClassName?: string;
};

type PortfolioRiskAvailability = {
  concentration: boolean;
  sectorConcentration: boolean;
  drawdown: boolean;
  stopLoss: boolean;
  decisionSignalRisk: boolean;
};

type PortfolioExposureRow = {
  key: string;
  label: string;
  value: number;
  weightPct: number;
  count: number;
};

function getSignalTime(item: DecisionSignalItem): number {
  return parseDecisionSignalDate(item.createdAt)?.getTime()
    ?? parseDecisionSignalDate(item.updatedAt)?.getTime()
    ?? 0;
}

function isNewerSignal(left: DecisionSignalItem | undefined, right: DecisionSignalItem): boolean {
  if (!left) return true;
  return getSignalTime(right) > getSignalTime(left);
}

function formatPortfolioLimitation(limitation: string, language: UiLanguage): string {
  const labels: Partial<Record<string, string>> = PORTFOLIO_LIMITATION_LABELS[language];
  return labels[limitation] ?? limitation;
}

function sumPositionMarketValue(positions: PortfolioPositionItem[]): number {
  return positions.reduce((sum, position) => sum + Number(position.marketValueBase || 0), 0);
}

function hasRiskBlockField(value: unknown, field: string): value is Record<string, unknown> {
  return value != null && typeof value === 'object' && field in value;
}

function hasBooleanField(value: unknown, field: string): value is Record<string, boolean> {
  if (!hasRiskBlockField(value, field)) return false;
  return typeof value[field] === 'boolean';
}

function hasNumberField(value: unknown, field: string): value is Record<string, number> {
  if (!hasRiskBlockField(value, field)) return false;
  return typeof value[field] === 'number' && Number.isFinite(value[field]);
}

function hasFreshFxEvidence(snapshot: PortfolioSnapshotResponse | null): boolean {
  return snapshot !== null
    && snapshot.fxStale === false
    && Array.isArray(snapshot.accounts)
    && snapshot.accounts.every((account) => account.fxStale === false);
}

function hasUsablePositionQuote(position: PortfolioPositionItem): boolean {
  return position.priceAvailable === true
    && hasPositionPrice(position)
    && Number.isFinite(position.lastPrice)
    && position.lastPrice > 0;
}

function hasCompletePositionPriceCoverage(snapshot: PortfolioSnapshotResponse | null): boolean {
  return snapshot !== null
    && Array.isArray(snapshot.accounts)
    && snapshot.accounts.every((account) => (
      Array.isArray(account.positions)
        && account.positions.every(hasUsablePositionQuote)
    ));
}

function getValidTopPositionRows(risk: PortfolioRiskResponse | null) {
  const concentration = risk?.concentration;
  const rows = concentration?.topPositions;
  if (!Array.isArray(rows) || rows.length === 0) return [];
  // Keep the summary, Top1 label and chart on the same complete evidence.
  // Filtering malformed rows could silently promote a different holding to Top1.
  const valid = rows.every((item, index) => (
    typeof item?.symbol === 'string'
      && item.symbol.trim().length > 0
      && typeof item.weightPct === 'number'
      && Number.isFinite(item.weightPct)
      && item.weightPct >= 0
      && item.weightPct <= 100
      && (index === 0 || item.weightPct <= rows[index - 1].weightPct)
  ));
  return valid && rows[0].weightPct > 0 && rows[0].weightPct === concentration?.topWeightPct ? rows : [];
}

function getClassifiedSectorRows(risk: PortfolioRiskResponse | null) {
  const rows = risk?.sectorConcentration?.topSectors;
  if (!Array.isArray(rows) || rows.length === 0) return [];
  // Sector flags, Top1 and pie charts must obey the same ordering/summary
  // contract as position concentration, without silently filtering bad rows.
  const valid = rows.every((item, index) => (
    typeof item?.sector === 'string'
      && item.sector.trim().length > 0
      && item.sector.trim().toUpperCase() !== UNCLASSIFIED_SECTOR
      && typeof item.weightPct === 'number'
      && Number.isFinite(item.weightPct)
      && item.weightPct >= 0
      && item.weightPct <= 100
      && (index === 0 || item.weightPct <= rows[index - 1].weightPct)
  ));
  return valid && rows[0].weightPct > 0 && rows[0].weightPct === risk?.sectorConcentration?.topWeightPct ? rows : [];
}

function hasCompleteSectorCoverage(risk: PortfolioRiskResponse | null) {
  const sectorConcentration = risk?.sectorConcentration;
  if (!sectorConcentration) return false;
  if (!Array.isArray(sectorConcentration.topSectors)) return false;
  if (!Array.isArray(sectorConcentration.errors)) return false;
  const coverage = sectorConcentration.coverage || {};
  if (
    !hasNumberField(coverage, 'classifiedCount')
    || !hasNumberField(coverage, 'unclassifiedCount')
    || !hasNumberField(coverage, 'failedCount')
  ) return false;
  const hasUnclassifiedRows = (sectorConcentration.topSectors || []).some((item) => (
    typeof item?.sector === 'string'
      && item.sector.trim().toUpperCase() === UNCLASSIFIED_SECTOR
      && Number.isFinite(Number(item.weightPct))
      && Number(item.weightPct) > 0
  ));
  const hasInvalidRows = (sectorConcentration.topSectors || []).some((item) => (
    typeof item?.sector !== 'string'
      || item.sector.trim().length === 0
      || typeof item.weightPct !== 'number'
      || !Number.isFinite(item.weightPct)
      || item.weightPct < 0
  ));
  return !hasUnclassifiedRows
    && !hasInvalidRows
    && coverage.classifiedCount > 0
    && coverage.unclassifiedCount === 0
    && coverage.failedCount === 0
    && sectorConcentration.errors.length === 0;
}

function getPortfolioRiskAvailability(
  risk: PortfolioRiskResponse | null,
  snapshot: PortfolioSnapshotResponse | null,
): PortfolioRiskAvailability {
  const concentration = risk?.concentration;
  const sectorConcentration = risk?.sectorConcentration;
  const drawdown = risk?.drawdown;
  const stopLoss = risk?.stopLoss;
  const decisionSignalRisk = risk?.decisionSignalRisk;

  const fxQualityAvailable = hasFreshFxEvidence(snapshot);
  const priceCoverageAvailable = hasCompletePositionPriceCoverage(snapshot);

  return {
    concentration: fxQualityAvailable
      && priceCoverageAvailable
      && hasNumberField(concentration, 'topWeightPct')
      && hasBooleanField(concentration, 'alert')
      && getValidTopPositionRows(risk).length > 0,
    sectorConcentration: fxQualityAvailable
      && priceCoverageAvailable
      && hasNumberField(sectorConcentration, 'topWeightPct')
      && hasBooleanField(sectorConcentration, 'alert')
      && hasCompleteSectorCoverage(risk)
      && getClassifiedSectorRows(risk).length > 0,
    drawdown: hasNumberField(drawdown, 'currentDrawdownPct')
      && hasNumberField(drawdown, 'maxDrawdownPct')
      && hasNumberField(drawdown, 'seriesPoints')
      && drawdown.seriesPoints > 1
      && hasBooleanField(drawdown, 'fxStale')
      && drawdown.fxStale === false
      && hasBooleanField(drawdown, 'alert'),
    stopLoss: priceCoverageAvailable
      && hasNumberField(stopLoss, 'triggeredCount')
      && hasNumberField(stopLoss, 'nearCount')
      && hasBooleanField(stopLoss, 'nearAlert'),
    decisionSignalRisk: hasBooleanField(decisionSignalRisk, 'available')
      && decisionSignalRisk.available === true
      && hasNumberField(decisionSignalRisk, 'total'),
  };
}

function buildExposureRows(
  snapshot: PortfolioSnapshotResponse | null,
  groupBy: 'market' | 'currency',
): PortfolioExposureRow[] {
  if (!snapshot) return [];
  if (!hasFreshFxEvidence(snapshot)) return [];
  if (!hasCompletePositionPriceCoverage(snapshot)) return [];
  const accounts = snapshot.accounts || [];
  const totalMarketValue = Number(snapshot.totalMarketValue || 0);
  if (!Number.isFinite(totalMarketValue) || totalMarketValue <= 0) return [];
  if (!snapshot.currency) return [];
  const snapshotCurrency = String(snapshot.currency).toUpperCase();
  const rawPortfolioValue = accounts.reduce(
    (sum, account) => sum + sumPositionMarketValue(account.positions || []),
    0,
  );
  const valuationCurrencies = new Set<string>();
  for (const account of accounts) {
    for (const position of account.positions || []) {
      const rawValue = position.marketValueBase;
      if (typeof rawValue !== 'number' || !Number.isFinite(rawValue) || rawValue < 0) return [];
      if (rawValue === 0) continue;
      const valuationCurrency = String(position.valuationCurrency || account.baseCurrency || snapshotCurrency).toUpperCase();
      valuationCurrencies.add(valuationCurrency);
    }
  }
  const mixedValuationCurrencies = valuationCurrencies.size > 1;
  const [valuationCurrency = snapshotCurrency] = Array.from(valuationCurrencies);
  const scale = valuationCurrency === snapshotCurrency
    ? 1
    : rawPortfolioValue > 0
      ? totalMarketValue / rawPortfolioValue
      : 0;
  if (!Number.isFinite(scale)) return [];

  const groups = new Map<string, { value: number; count: number }>();
  for (const account of accounts) {
    let accountScale = scale;
    if (mixedValuationCurrencies) {
      const baseCurrency = String(account.baseCurrency).toUpperCase();
      const rawValue = sumPositionMarketValue(account.positions || []);
      if (rawValue === 0 && account.positions.length === 0) continue;
      if (account.positions.some((position) => (
        String(position.valuationCurrency || baseCurrency).toUpperCase() !== baseCurrency
      ))) return [];
      const convertedValue = baseCurrency === snapshotCurrency
        ? rawValue
        : account.totalMarketValueAggregate;
      if (typeof convertedValue !== 'number' || !Number.isFinite(convertedValue)
        || convertedValue < 0) return [];
      if (rawValue === 0 && convertedValue !== 0) return [];
      accountScale = rawValue > 0 ? convertedValue / rawValue : 0;
    }
    for (const position of account.positions || []) {
      const key = String(groupBy === 'market' ? position.market : position.currency || position.valuationCurrency || 'unknown').toUpperCase();
      const current = groups.get(key) ?? { value: 0, count: 0 };
      current.value += Number(position.marketValueBase || 0) * accountScale;
      current.count += 1;
      groups.set(key, current);
    }
  }
  return Array.from(groups.entries())
    .map(([key, item]) => ({
      key,
      label: key,
      value: item.value,
      weightPct: totalMarketValue > 0 ? (item.value / totalMarketValue) * 100 : 0,
      count: item.count,
    }))
    .filter((item) => item.value > 0)
    .sort((a, b) => b.value - a.value);
}

function buildPortfolioRiskFlags(
  risk: PortfolioRiskResponse | null,
  positions: FlatPosition[],
  snapshot: PortfolioSnapshotResponse | null,
  text: RiskDashboardText,
): PortfolioRiskFlag[] {
  const missingPriceCount = positions.filter((position) => !hasUsablePositionQuote(position)).length;
  const stalePriceCount = positions.filter((position) => hasUsablePositionQuote(position) && position.priceStale).length;
  const priceIssueCount = missingPriceCount + stalePriceCount;
  const concentration = risk?.concentration;
  const topPosition = getValidTopPositionRows(risk)[0];
  const sectorConcentration = risk?.sectorConcentration;
  const topClassifiedSector = getClassifiedSectorRows(risk)[0];
  const drawdown = risk?.drawdown;
  const stopLoss = risk?.stopLoss;
  const decisionSignalRisk = risk?.decisionSignalRisk;
  const availability = getPortfolioRiskAvailability(risk, snapshot);
  const snapshotAvailable = snapshot !== null;
  const defensiveSignalCount = availability.decisionSignalRisk ? (decisionSignalRisk?.total ?? 0) : 0;

  return [
    {
      key: 'concentration',
      label: text.concentration,
      value: availability.concentration ? formatPct(concentration?.topWeightPct) : MISSING_FIGURE,
      detail: availability.concentration ? `${text.topPosition}: ${topPosition?.symbol}` : text.unavailable,
      tone: availability.concentration ? (concentration?.alert ? 'danger' : 'success') : 'neutral',
    },
    {
      key: 'sector',
      label: text.sector,
      value: availability.sectorConcentration ? formatPct(topClassifiedSector?.weightPct) : MISSING_FIGURE,
      detail: availability.sectorConcentration ? `${text.topSector}: ${topClassifiedSector?.sector ?? MISSING_FIGURE}` : text.unavailable,
      tone: availability.sectorConcentration ? (sectorConcentration?.alert ? 'danger' : 'success') : 'neutral',
    },
    {
      key: 'drawdown',
      label: text.drawdown,
      value: availability.drawdown ? formatSignedPct(drawdownAsLoss(drawdown?.currentDrawdownPct)) : MISSING_FIGURE,
      detail: availability.drawdown ? `${text.maxDrawdown}: ${formatSignedPct(drawdownAsLoss(drawdown?.maxDrawdownPct))}` : text.unavailable,
      tone: availability.drawdown ? (drawdown?.alert ? 'danger' : 'success') : 'neutral',
      valueClassName: availability.drawdown ? signedToneClass(drawdownAsLoss(drawdown?.currentDrawdownPct), 2) : undefined,
    },
    {
      key: 'stop-loss',
      label: text.stopLoss,
      value: availability.stopLoss ? String(stopLoss?.triggeredCount ?? 0) : MISSING_FIGURE,
      detail: availability.stopLoss ? `${text.triggered}: ${stopLoss?.triggeredCount ?? 0} · ${text.near}: ${stopLoss?.nearCount ?? 0}` : text.unavailable,
      tone: availability.stopLoss ? (stopLoss?.nearAlert ? 'danger' : 'success') : 'neutral',
    },
    {
      key: 'ai-signal',
      label: text.aiSignal,
      value: availability.decisionSignalRisk ? String(defensiveSignalCount) : MISSING_FIGURE,
      detail: availability.decisionSignalRisk ? `${text.active}: ${defensiveSignalCount}` : text.unavailable,
      tone: availability.decisionSignalRisk ? (defensiveSignalCount > 0 ? 'warning' : 'success') : 'neutral',
    },
    {
      key: 'price-quality',
      label: text.priceQuality,
      value: snapshotAvailable ? String(priceIssueCount) : MISSING_FIGURE,
      detail: snapshotAvailable
        ? `${text.missingPrice}: ${missingPriceCount} · ${text.stalePrice}: ${stalePriceCount}`
        : text.unavailable,
      tone: snapshotAvailable
        ? missingPriceCount > 0 ? 'danger' : stalePriceCount > 0 ? 'warning' : 'success'
        : 'neutral',
    },
  ];
}

const RISK_FLAG_TONE_ORDER: Record<PortfolioRiskFlagTone, number> = { danger: 0, warning: 1, success: 2, neutral: 3 };

/** Active risk first: danger, warning, success, neutral; Array.prototype.sort keeps the original order within a tone. */
function orderPortfolioRiskFlags(flags: PortfolioRiskFlag[]): PortfolioRiskFlag[] {
  return [...flags].sort((a, b) => RISK_FLAG_TONE_ORDER[a.tone] - RISK_FLAG_TONE_ORDER[b.tone]);
}

/**
 * A risk flag as a panel row: status dot and name, the value as a right-aligned figure, a detail subline.
 * Only warning / danger rows add a status word; the dot already carries the tone, so there is no badge.
 */
const PortfolioRiskFlagRow: React.FC<{
  flag: PortfolioRiskFlag;
  text: RiskDashboardText;
}> = ({ flag, text }) => {
  const statusWord = flag.tone === 'danger' ? text.statusAlert : flag.tone === 'warning' ? text.statusWatch : null;
  const isNeutral = flag.tone === 'neutral';
  return (
    <li data-risk-flag={flag.key} data-tone={flag.tone} className="border-t border-border py-2.5 first:border-t-0">
      <div className="flex min-w-0 items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <StatusDot tone={flag.tone} className="h-1.5 w-1.5" />
          <span className="truncate text-sm font-medium text-foreground">{flag.label}</span>
          {statusWord ? (
            <span
              data-risk-flag-status=""
              className={cn('shrink-0 text-xs font-medium', flag.tone === 'danger' ? 'text-destructive' : 'text-warning')}
            >
              {statusWord}
            </span>
          ) : null}
        </div>
        <span
          className={cn('shrink-0 font-mono text-sm', isNeutral ? 'text-muted-text' : (flag.valueClassName ?? 'text-foreground'))}
          data-figure=""
        >
          {isNeutral ? MISSING_FIGURE : flag.value}
        </span>
      </div>
      <div className="mt-1 truncate pl-3.5 text-xs text-muted-text">{flag.detail}</div>
    </li>
  );
};

type RiskDetailRow = {
  key: string;
  label: React.ReactNode;
  /** null renders the muted em dash. */
  value: React.ReactNode | null;
  /** Figures are mono `data-figure`; 是／否 and notes are plain text. */
  figure?: boolean;
  valueClassName?: string;
};

/** One group of the risk details panel: a 12px --secondary-text heading over label / right-aligned value rows. */
const RiskDetailGroup: React.FC<{ title: string; rows: RiskDetailRow[]; children?: React.ReactNode }> = ({ title, rows, children }) => (
  <div data-risk-detail-group="" className="min-w-0">
    <h3 className="text-xs font-medium text-secondary-text">{title}</h3>
    <dl className="mt-1.5 text-xs">
      {rows.map((row) => (
        <div key={row.key} className="flex min-w-0 items-baseline justify-between gap-3 py-1">
          <dt className="min-w-0 truncate text-secondary-text">{row.label}</dt>
          <dd className="min-w-0 text-right text-foreground">
            {row.value === null ? (
              <MissingValue />
            ) : row.figure ? (
              <span className={cn('font-mono', row.valueClassName)} data-figure="">{row.value}</span>
            ) : (
              <span className={row.valueClassName}>{row.value}</span>
            )}
          </dd>
        </div>
      ))}
    </dl>
    {children}
  </div>
);

/** Marks a total that includes amounts left unconverted because an FX rate is missing. */
const UnconvertedMarker: React.FC<{ label: string }> = ({ label }) => (
  <span role="img" aria-label={label} className="ml-1.5 inline-flex shrink-0 text-danger">
    <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
  </span>
);

const PortfolioExposureList: React.FC<{
  title: string;
  rows: PortfolioExposureRow[];
  currency: string | undefined;
  emptyLabel: string;
  positionLabel: string;
}> = ({ title, rows, currency, emptyLabel, positionLabel }) => (
  <div data-exposure-list="" className="min-w-0">
    <h3 className="text-xs font-medium text-muted-text">{title}</h3>
    {rows.length === 0 ? (
      <p className="mt-2 text-xs text-muted-text">{emptyLabel}</p>
    ) : (
      <AllocationBarList
        className="mt-2"
        ariaLabel={title}
        emphasis="none"
        barHeight={4}
        rows={rows.map((row) => ({ name: row.label, weightPct: row.weightPct, isOther: false }))}
        formatWeight={(weightPct) => formatPct(weightPct)}
        renderDetail={(_, index) => (
          <div className="mt-1 flex justify-between gap-2 text-[11px] text-muted-text">
            <span className="font-mono" data-figure="">{formatMoney(rows[index].value, currency)}</span>
            <span>{positionLabel} <span className="font-mono" data-figure="">{rows[index].count}</span></span>
          </div>
        )}
      />
    )}
  </div>
);

/** Green up, red down by the displayed (rounded) value; zero, missing or unpriced values stay --muted-text. */
function pnlToneClass(value: number | null | undefined, available: boolean, decimals = 2): string {
  return available ? signedToneClass(value, decimals) : 'text-muted-text';
}


const NUM_HEAD = 'whitespace-nowrap px-2 py-2 text-right font-normal';
const NUM_CELL = 'whitespace-nowrap px-2 py-2 text-right font-mono';

/** Money as a mono figure; the currency prefix is dropped when the column header already names it. */
const MoneyFigure: React.FC<{ value: number; available: boolean; currency: string | null; className?: string }> = ({ value, available, currency, className }) => (
  available && Number.isFinite(value)
    ? (
      <span className={cn('whitespace-nowrap font-mono', className)} data-figure="">
        {currency ? formatMoney(value, currency) : formatMoney(value, '').trim()}
      </span>
    )
    : <MissingValue />
);

const PnlFigure: React.FC<{ value: number; available: boolean; currency: string | null }> = ({ value, available, currency }) => (
  available && Number.isFinite(value)
    ? (
      <span className={cn('whitespace-nowrap font-mono', pnlToneClass(value, available))} data-figure="">
        {currency ? `${currency} ` : ''}{formatSignedNumber(value, 2)}
      </span>
    )
    : <MissingValue />
);

const PctFigure: React.FC<{ value: number | null | undefined; available: boolean }> = ({ value, available }) => (
  available && value !== null && value !== undefined && Number.isFinite(value)
    ? <span className={cn('font-mono', pnlToneClass(value, available))} data-figure="">{formatSignedNumber(value, 2)}%</span>
    : <MissingValue />
);

const DECISION_SIGNAL_MARKETS = new Set<DecisionSignalMarket>(['cn', 'hk', 'us', 'jp', 'kr', 'tw']);
// New accounts cannot pick the retired mainland A-share market; stored `cn` accounts stay readable.
type PortfolioAccountMarket = 'hk' | 'us' | 'jp' | 'kr' | 'tw';

function toDecisionSignalMarket(value: string | null | undefined): DecisionSignalMarket | undefined {
  const normalized = String(value || '').toLowerCase();
  return DECISION_SIGNAL_MARKETS.has(normalized as DecisionSignalMarket)
    ? normalized as DecisionSignalMarket
    : undefined;
}

function toPositionSignalLookupKey(stockCode: string, market?: DecisionSignalMarket): string {
  return `${market || ''}:${normalizeStockCode(stockCode).toUpperCase()}`;
}

async function mapWithConcurrency<T, R>(
  items: T[],
  concurrency: number,
  mapper: (item: T) => Promise<R>,
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let nextIndex = 0;
  const workerCount = Math.min(Math.max(1, concurrency), items.length);

  await Promise.all(Array.from({ length: workerCount }, async () => {
    while (nextIndex < items.length) {
      const currentIndex = nextIndex;
      nextIndex += 1;
      results[currentIndex] = await mapper(items[currentIndex]);
    }
  }));

  return results;
}

async function loadPortfolioSignalLookup(lookup: PortfolioSignalLookup): Promise<PortfolioSignalLookupResult> {
  try {
    const response = await decisionSignalsApi.getLatest(lookup.stockCode, {
      market: lookup.market,
      limit: 1,
    });
    return { items: response.items, error: null };
  } catch (err) {
    return { items: [], error: getParsedApiError(err) };
  }
}

type EntryAction = 'trade' | 'cash' | 'corporate' | 'csvParse' | 'csvCommit';

const PortfolioPage: React.FC = () => {
  const { language, t } = useUiLanguage();
  const text = PORTFOLIO_TEXT[language];
  const entryText = PORTFOLIO_ENTRY_TEXT[language];
  const riskDashboardText = PORTFOLIO_RISK_DASHBOARD_TEXT[language];
  const decisionActionLabels = useMemo(() => buildDecisionActionLabelMap(t), [t]);

  // The document title follows the top bar page name (持股 in zh-TW).
  const pageTitle = t('layout.route.portfolio.title');
  useEffect(() => {
    document.title = `${pageTitle} - DSA`;
  }, [pageTitle]);

  const [accounts, setAccounts] = useState<PortfolioAccountItem[]>([]);
  const [selectedAccount, setSelectedAccount] = useState<AccountOption>('all');
  const [showCreateAccount, setShowCreateAccount] = useState(false);
  const [accountCreating, setAccountCreating] = useState(false);
  // Local check (empty name) vs a failed request (ApiErrorAlert with next step and 重試).
  const [accountCreateError, setAccountCreateError] = useState<
    { kind: 'local'; text: string } | { kind: 'api'; error: ParsedApiError } | null
  >(null);
  const accountFormRef = useRef<HTMLFormElement>(null);
  const [accountForm, setAccountForm] = useState({
    name: '',
    broker: 'Demo',
    market: 'us' as PortfolioAccountMarket,
    // '' follows the snapshot currency (the backend BASE_CURRENCY) until the user picks one.
    baseCurrency: '',
  });
  const [costMethod, setCostMethod] = useState<PortfolioCostMethod>('fifo');
  const [snapshot, setSnapshot] = useState<PortfolioSnapshotResponse | null>(null);
  const [risk, setRisk] = useState<PortfolioRiskResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [fxRefreshing, setFxRefreshing] = useState(false);
  const [fxRefreshFeedback, setFxRefreshFeedback] = useState<FxRefreshFeedback | null>(null);
  const [error, setError] = useState<ParsedApiError | null>(null);
  const [riskWarning, setRiskWarning] = useState<ParsedApiError | null>(null);
  const [writeWarning, setWriteWarning] = useState<string | null>(null);
  const [portfolioSignals, setPortfolioSignals] = useState<DecisionSignalItem[]>([]);
  const [portfolioSignalsLoading, setPortfolioSignalsLoading] = useState(false);
  const [portfolioSignalsWarning, setPortfolioSignalsWarning] = useState<string | null>(null);
  const [portfolioSignalsRefreshKey, setPortfolioSignalsRefreshKey] = useState(0);
  const portfolioSignalsRequestRef = useRef(0);
  const [positionAnalysisLoadingKey, setPositionAnalysisLoadingKey] = useState<string | null>(null);
  const [positionAnalysisMessage, setPositionAnalysisMessage] = useState<string | null>(null);

  const [brokers, setBrokers] = useState<PortfolioImportBrokerItem[]>([]);
  const [selectedBroker, setSelectedBroker] = useState('huatai');
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [csvDryRun, setCsvDryRun] = useState(true);
  const [csvParsing, setCsvParsing] = useState(false);
  const [csvCommitting, setCsvCommitting] = useState(false);
  const [csvParseResult, setCsvParseResult] = useState<PortfolioImportParseResponse | null>(null);
  const [csvCommitResult, setCsvCommitResult] = useState<PortfolioImportCommitResponse | null>(null);
  // Write actions report failures inside the block that started them, with a retry; the next attempt clears it.
  const [entrySubmitting, setEntrySubmitting] = useState<EntryAction | null>(null);
  const [entryError, setEntryError] = useState<{ action: EntryAction; error: ParsedApiError } | null>(null);
  const [brokerLoadWarning, setBrokerLoadWarning] = useState<string | null>(null);

  const [eventType, setEventType] = useState<EventType>('trade');
  const [eventDateFrom, setEventDateFrom] = useState('');
  const [eventDateTo, setEventDateTo] = useState('');
  const [eventSymbol, setEventSymbol] = useState('');
  const [eventSide, setEventSide] = useState<'' | PortfolioSide>('');
  const [eventDirection, setEventDirection] = useState<'' | PortfolioCashDirection>('');
  const [eventActionType, setEventActionType] = useState<'' | PortfolioCorporateActionType>('');
  const [eventPage, setEventPage] = useState(1);
  const [eventTotal, setEventTotal] = useState(0);
  const [eventLoading, setEventLoading] = useState(false);
  const [tradeEvents, setTradeEvents] = useState<PortfolioTradeListItem[]>([]);
  const [cashEvents, setCashEvents] = useState<PortfolioCashLedgerListItem[]>([]);
  const [corporateEvents, setCorporateEvents] = useState<PortfolioCorporateActionListItem[]>([]);
  const [pendingDelete, setPendingDelete] = useState<PendingDelete | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [pendingAccountDelete, setPendingAccountDelete] = useState<PendingAccountDelete | null>(null);
  const [accountDeleteLoading, setAccountDeleteLoading] = useState(false);

  const [tradeForm, setTradeForm] = useState({
    symbol: '',
    tradeDate: getTodayIso(),
    side: 'buy' as PortfolioSide,
    quantity: '',
    price: '',
    fee: '',
    tax: '',
    tradeUid: '',
    note: '',
  });
  const [cashForm, setCashForm] = useState({
    eventDate: getTodayIso(),
    direction: 'in' as PortfolioCashDirection,
    amount: '',
    currency: '',
    note: '',
  });
  const [corpForm, setCorpForm] = useState({
    symbol: '',
    effectiveDate: getTodayIso(),
    actionType: 'cash_dividend' as PortfolioCorporateActionType,
    cashDividendPerShare: '',
    splitRatio: '',
    note: '',
  });

  const queryAccountId = selectedAccount === 'all' ? undefined : selectedAccount;
  const refreshViewKey = `${selectedAccount === 'all' ? 'all' : `account:${selectedAccount}`}:cost:${costMethod}`;
  const refreshContextRef = useRef<FxRefreshContext>({ viewKey: refreshViewKey, requestId: 0 });
  const hasAccounts = accounts.length > 0;
  const fxMissing = snapshot?.fxStatus === 'missing';
  const fxMissingPairs = snapshot?.fxMissingPairs ?? [];
  const isPhone = useMediaQuery('(max-width: 767px)');
  const isWide = useMediaQuery('(min-width: 1180px)');
  const isTabletUp = useMediaQuery('(min-width: 768px)');
  const writableAccount = selectedAccount === 'all' ? undefined : accounts.find((item) => item.id === selectedAccount);
  const writableAccountId = writableAccount?.id;
  const writeBlocked = !writableAccountId;
  // Legacy `cn` accounts are read/delete only: the backend rejects new trades for them.
  const isLegacyCnAccount = writableAccount?.market === 'cn';
  const canDeleteSelectedAccount = Boolean(writableAccountId) && !isLoading && !fxRefreshing && !accountDeleteLoading;
  const totalEventPages = Math.max(1, Math.ceil(eventTotal / DEFAULT_PAGE_SIZE));
  const currentEventCount = eventType === 'trade'
    ? tradeEvents.length
    : eventType === 'cash'
      ? cashEvents.length
      : corporateEvents.length;

  const isActiveRefreshContext = (requestedViewKey: string, requestedRequestId: number) => {
    return (
      refreshContextRef.current.viewKey === requestedViewKey
      && refreshContextRef.current.requestId === requestedRequestId
    );
  };

  const loadAccounts = useCallback(async () => {
    try {
      const response = await portfolioApi.getAccounts(false);
      const items = response.accounts || [];
      setAccounts(items);
      setSelectedAccount((prev) => {
        if (items.length === 0) return 'all';
        if (prev !== 'all' && !items.some((item) => item.id === prev)) return items[0].id;
        return prev;
      });
      if (items.length === 0) setShowCreateAccount(true);
    } catch (err) {
      setError(getParsedApiError(err));
    }
  }, []);

  const loadBrokers = useCallback(async () => {
    try {
      const response = await portfolioApi.listImportBrokers();
      const brokerItems = response.brokers || [];
      if (brokerItems.length === 0) {
        setBrokers(FALLBACK_BROKERS);
        setBrokerLoadWarning(entryText.brokerListEmpty);
        if (!FALLBACK_BROKERS.some((item) => item.broker === selectedBroker)) {
          setSelectedBroker(FALLBACK_BROKERS[0].broker);
        }
        return;
      }
      setBrokers(brokerItems);
      setBrokerLoadWarning(null);
      if (!brokerItems.some((item) => item.broker === selectedBroker)) {
        setSelectedBroker(brokerItems[0].broker);
      }
    } catch {
      setBrokers(FALLBACK_BROKERS);
      setBrokerLoadWarning(entryText.brokerListUnavailable);
      if (!FALLBACK_BROKERS.some((item) => item.broker === selectedBroker)) {
        setSelectedBroker(FALLBACK_BROKERS[0].broker);
      }
    }
  }, [entryText, selectedBroker]);

  const loadSnapshotAndRisk = useCallback(async () => {
    setIsLoading(true);
    setRiskWarning(null);
    try {
      const snapshotData = await portfolioApi.getSnapshot({
        accountId: queryAccountId,
        costMethod,
        includeRealtime: false,
      });
      setSnapshot(snapshotData);
      setError(null);

      try {
        const riskData = await portfolioApi.getRisk({
          accountId: queryAccountId,
          costMethod,
          includeRealtime: false,
        });
        setRisk(riskData);
      } catch (riskErr) {
        setRisk(null);
        // 沒有後端訊息時，顯示時改用目前語言的降級說明。
        setRiskWarning(getParsedApiError(riskErr));
      }
    } catch (err) {
      setSnapshot(null);
      setRisk(null);
      setError(getParsedApiError(err));
    } finally {
      setIsLoading(false);
    }
  }, [queryAccountId, costMethod]);

  const loadEventsPage = useCallback(async (page: number) => {
    setEventLoading(true);
    try {
      if (eventType === 'trade') {
        const response = await portfolioApi.listTrades({
          accountId: queryAccountId,
          dateFrom: eventDateFrom || undefined,
          dateTo: eventDateTo || undefined,
          symbol: eventSymbol || undefined,
          side: eventSide || undefined,
          page,
          pageSize: DEFAULT_PAGE_SIZE,
        });
        setTradeEvents(response.items || []);
        setEventTotal(response.total || 0);
      } else if (eventType === 'cash') {
        const response = await portfolioApi.listCashLedger({
          accountId: queryAccountId,
          dateFrom: eventDateFrom || undefined,
          dateTo: eventDateTo || undefined,
          direction: eventDirection || undefined,
          page,
          pageSize: DEFAULT_PAGE_SIZE,
        });
        setCashEvents(response.items || []);
        setEventTotal(response.total || 0);
      } else {
        const response = await portfolioApi.listCorporateActions({
          accountId: queryAccountId,
          dateFrom: eventDateFrom || undefined,
          dateTo: eventDateTo || undefined,
          symbol: eventSymbol || undefined,
          actionType: eventActionType || undefined,
          page,
          pageSize: DEFAULT_PAGE_SIZE,
        });
        setCorporateEvents(response.items || []);
        setEventTotal(response.total || 0);
      }
    } catch (err) {
      setError(getParsedApiError(err));
    } finally {
      setEventLoading(false);
    }
  }, [
    eventActionType,
    eventDateFrom,
    eventDateTo,
    eventDirection,
    eventSide,
    eventSymbol,
    eventType,
    queryAccountId,
  ]);

  const loadEvents = useCallback(async () => {
    await loadEventsPage(eventPage);
  }, [eventPage, loadEventsPage]);

  const refreshPortfolioData = useCallback(async (page = eventPage) => {
    await Promise.all([loadSnapshotAndRisk(), loadEventsPage(page)]);
  }, [eventPage, loadEventsPage, loadSnapshotAndRisk]);

  useEffect(() => {
    void loadAccounts();
    void loadBrokers();
  }, [loadAccounts, loadBrokers]);

  useEffect(() => {
    void loadSnapshotAndRisk();
  }, [loadSnapshotAndRisk]);

  useEffect(() => {
    void loadEvents();
  }, [loadEvents]);

  useEffect(() => {
    refreshContextRef.current = {
      viewKey: refreshViewKey,
      requestId: refreshContextRef.current.requestId + 1,
    };
    setFxRefreshing(false);
    setFxRefreshFeedback(null);
  }, [refreshViewKey]);

  useEffect(() => {
    setEventPage(1);
  }, [eventType, queryAccountId, eventDateFrom, eventDateTo, eventSymbol, eventSide, eventDirection, eventActionType]);

  useEffect(() => {
    if (!writeBlocked) {
      setWriteWarning(null);
    }
  }, [writeBlocked]);

  const positionRows: FlatPosition[] = useMemo(() => {
    if (!snapshot) return [];
    const rows: FlatPosition[] = [];
    for (const account of snapshot.accounts || []) {
      for (const position of account.positions || []) {
        rows.push({
          ...position,
          accountId: account.accountId,
          accountName: account.accountName,
        });
      }
    }
    rows.sort((a, b) => Number(b.marketValueBase || 0) - Number(a.marketValueBase || 0));
    return rows;
  }, [snapshot]);
  // A missing snapshot is unknown, not a successfully loaded empty portfolio.
  const positionCount = snapshot === null ? MISSING_FIGURE : positionRows.length;
  const exposureTotal = snapshot?.totalMarketValue;
  const exposureEmptyLabel = snapshot !== null && positionRows.length === 0 && hasFreshFxEvidence(snapshot)
    ? riskDashboardText.noExposure
    : riskDashboardText.exposureUnavailable;
  const marketExposureRows = useMemo(
    () => buildExposureRows(snapshot, 'market'),
    [snapshot],
  );
  const currencyExposureRows = useMemo(
    () => buildExposureRows(snapshot, 'currency'),
    [snapshot],
  );
  const portfolioRiskFlags = useMemo(
    () => orderPortfolioRiskFlags(buildPortfolioRiskFlags(risk, positionRows, snapshot, riskDashboardText)),
    [positionRows, risk, riskDashboardText, snapshot],
  );
  const riskAvailability = useMemo(
    () => getPortfolioRiskAvailability(risk, snapshot),
    [risk, snapshot],
  );
  const topClassifiedSector = useMemo(() => getClassifiedSectorRows(risk)[0], [risk]);
  const concentrationTopWeight = riskAvailability.sectorConcentration
    ? topClassifiedSector?.weightPct
    : riskAvailability.concentration
      ? risk?.concentration?.topWeightPct
      : null;

  const snapshotMatchesAccountScope = useMemo(() => {
    if (!snapshot) return false;
    const snapshotAccountIds = new Set((snapshot.accounts || []).map((account) => account.accountId));
    if (queryAccountId !== undefined) {
      return snapshotAccountIds.size === 1 && snapshotAccountIds.has(queryAccountId);
    }
    return accounts.length === 0 || Number(snapshot.accountCount || 0) === accounts.length;
  }, [accounts.length, queryAccountId, snapshot]);

  const positionSignalLookups = useMemo(() => {
    const lookups = new Map<string, PortfolioSignalLookup>();
    for (const row of positionRows) {
      const stockCode = String(row.symbol || '').trim();
      if (!stockCode) continue;
      const market = toDecisionSignalMarket(row.market);
      const key = toPositionSignalLookupKey(stockCode, market);
      if (!lookups.has(key)) {
        lookups.set(key, { stockCode, market });
      }
    }
    return Array.from(lookups.values());
  }, [positionRows]);

  useEffect(() => {
    const requestId = portfolioSignalsRequestRef.current + 1;
    portfolioSignalsRequestRef.current = requestId;

    if (positionSignalLookups.length === 0 || !snapshotMatchesAccountScope) {
      setPortfolioSignals([]);
      setPortfolioSignalsWarning(null);
      setPortfolioSignalsLoading(false);
      return;
    }

    const isActiveRequest = () => portfolioSignalsRequestRef.current === requestId;

    const loadPortfolioSignals = async () => {
      setPortfolioSignalsLoading(true);
      setPortfolioSignalsWarning(null);
      const results = await mapWithConcurrency(
        positionSignalLookups,
        PORTFOLIO_SIGNAL_LOOKUP_CONCURRENCY,
        loadPortfolioSignalLookup,
      );
      if (!isActiveRequest()) return;
      const collected = results.flatMap((result) => result.items);
      const failures = results.flatMap((result) => (result.error ? [localizeParsedApiError(result.error, language).message] : []));
      setPortfolioSignals(collected);
      setPortfolioSignalsWarning(
        failures.length > 0
          ? (
              collected.length > 0
                ? formatUiText(t('decisionSignals.portfolioPartialWarning'), { message: failures[0] })
                : failures[0]
            )
          : null,
      );
      if (isActiveRequest()) {
        setPortfolioSignalsLoading(false);
      }
    };

    void loadPortfolioSignals();

    return () => {
      portfolioSignalsRequestRef.current += 1;
    };
  }, [language, portfolioSignalsRefreshKey, positionSignalLookups, snapshotMatchesAccountScope, t]);

  const signalByPositionKey = useMemo(() => {
    const mapped = new Map<string, DecisionSignalItem>();
    for (const row of positionRows) {
      const rowMarket = String(row.market || '').toLowerCase();
      for (const signal of portfolioSignals) {
        const signalMarket = String(signal.market || '').toLowerCase();
        if (rowMarket && signalMarket && rowMarket !== signalMarket) {
          continue;
        }
        if (!areStockCodesEquivalent(row.symbol, signal.stockCode)) {
          continue;
        }
        const key = `${row.accountId}-${row.symbol}-${row.market}`;
        const existing = mapped.get(key);
        if (isNewerSignal(existing, signal)) {
          mapped.set(key, signal);
        }
      }
    }
    return mapped;
  }, [portfolioSignals, positionRows]);

  const handleAnalyzePosition = async (row: FlatPosition) => {
    const key = `${row.accountId}-${row.symbol}-${row.market}`;
    setPositionAnalysisLoadingKey(key);
    setPositionAnalysisMessage(null);
    setError(null);
    try {
      const task = await portfolioApi.analyzePosition(row.symbol, {
        accountId: row.accountId,
        analysisPhase: 'auto',
        force: false,
      });
      setPositionAnalysisMessage(formatUiText(entryText.analysisSubmitted, { symbol: row.symbol, taskId: task.taskId }));
    } catch (err) {
      setError(getParsedApiError(err));
    } finally {
      setPositionAnalysisLoadingKey(null);
    }
  };

  const sectorPieData = useMemo(() => {
    if (!riskAvailability.sectorConcentration) return [];
    return getClassifiedSectorRows(risk)
      .map((item) => ({
        name: item.sector,
        value: Number(item.weightPct || 0),
      }))
      .filter((item) => item.value > 0);
  }, [risk, riskAvailability.sectorConcentration]);

  const positionFallbackPieData = useMemo(() => {
    if (!riskAvailability.concentration) {
      return [];
    }
    return getValidTopPositionRows(risk)
      .map((item) => ({
        name: item.symbol,
        value: Number(item.weightPct || 0),
      }))
      .filter((item) => item.value > 0);
  }, [risk, riskAvailability.concentration]);

  const concentrationPieData = sectorPieData.length > 0 ? sectorPieData : positionFallbackPieData;
  const concentrationMode = sectorPieData.length > 0 ? 'sector' : 'position';
  // Ranked bars, largest first (the chart's one selection-hue bar); parts beyond six fold into 其他.
  const concentrationRows = useMemo(
    () => buildAllocationRows(concentrationPieData, 6, t('common.other')),
    [concentrationPieData, t],
  );

  const submitTrade = async () => {
    if (!writableAccountId) {
      setWriteWarning(entryText.selectAccountForWrite);
      return;
    }
    if (isLegacyCnAccount) {
      setWriteWarning(entryText.legacyCnTradeDisabled);
      return;
    }
    try {
      setWriteWarning(null);
      setEntryError(null);
      setEntrySubmitting('trade');
      await portfolioApi.createTrade({
        accountId: writableAccountId,
        symbol: tradeForm.symbol,
        tradeDate: tradeForm.tradeDate,
        side: tradeForm.side,
        quantity: Number(tradeForm.quantity),
        price: Number(tradeForm.price),
        fee: Number(tradeForm.fee || 0),
        tax: Number(tradeForm.tax || 0),
        tradeUid: tradeForm.tradeUid || undefined,
        note: tradeForm.note || undefined,
      });
      pushToast({ message: formatUiText(t('toast.portfolio.tradeSaved'), { symbol: tradeForm.symbol }) });
      await refreshPortfolioData();
      setTradeForm((prev) => ({ ...prev, symbol: '', tradeUid: '', note: '' }));
    } catch (err) {
      setEntryError({ action: 'trade', error: getParsedApiError(err) });
    } finally {
      setEntrySubmitting(null);
    }
  };

  const handleTradeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void submitTrade();
  };

  const submitCash = async () => {
    if (!writableAccountId) {
      setWriteWarning(entryText.selectAccountForWrite);
      return;
    }
    try {
      setWriteWarning(null);
      setEntryError(null);
      setEntrySubmitting('cash');
      await portfolioApi.createCashLedger({
        accountId: writableAccountId,
        eventDate: cashForm.eventDate,
        direction: cashForm.direction,
        amount: Number(cashForm.amount),
        currency: cashForm.currency || undefined,
        note: cashForm.note || undefined,
      });
      pushToast({ message: t('toast.portfolio.cashSaved') });
      await refreshPortfolioData();
      setCashForm((prev) => ({ ...prev, note: '' }));
    } catch (err) {
      setEntryError({ action: 'cash', error: getParsedApiError(err) });
    } finally {
      setEntrySubmitting(null);
    }
  };

  const handleCashSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void submitCash();
  };

  const submitCorporate = async () => {
    if (!writableAccountId) {
      setWriteWarning(entryText.selectAccountForWrite);
      return;
    }
    try {
      setWriteWarning(null);
      setEntryError(null);
      setEntrySubmitting('corporate');
      await portfolioApi.createCorporateAction({
        accountId: writableAccountId,
        symbol: corpForm.symbol,
        effectiveDate: corpForm.effectiveDate,
        actionType: corpForm.actionType,
        cashDividendPerShare: corpForm.cashDividendPerShare ? Number(corpForm.cashDividendPerShare) : undefined,
        splitRatio: corpForm.splitRatio ? Number(corpForm.splitRatio) : undefined,
        note: corpForm.note || undefined,
      });
      pushToast({ message: formatUiText(t('toast.portfolio.corporateSaved'), { symbol: corpForm.symbol }) });
      await refreshPortfolioData();
      setCorpForm((prev) => ({ ...prev, symbol: '', note: '' }));
    } catch (err) {
      setEntryError({ action: 'corporate', error: getParsedApiError(err) });
    } finally {
      setEntrySubmitting(null);
    }
  };

  const handleCorporateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void submitCorporate();
  };

  const handleParseCsv = async () => {
    if (!csvFile) return;
    try {
      setEntryError(null);
      setCsvParsing(true);
      const parsed = await portfolioApi.parseCsvImport(selectedBroker, csvFile);
      setCsvParseResult(parsed);
      setCsvCommitResult(null);
    } catch (err) {
      setEntryError({ action: 'csvParse', error: getParsedApiError(err) });
    } finally {
      setCsvParsing(false);
    }
  };

  const handleCommitCsv = async () => {
    if (!csvFile) return;
    if (!writableAccountId) {
      setWriteWarning(entryText.selectAccountForWrite);
      return;
    }
    try {
      setWriteWarning(null);
      setEntryError(null);
      setCsvCommitting(true);
      const committed = await portfolioApi.commitCsvImport(writableAccountId, selectedBroker, csvFile, csvDryRun);
      setCsvCommitResult(committed);
      pushToast({
        message: formatUiText(t(csvDryRun ? 'toast.portfolio.importChecked' : 'toast.portfolio.importCommitted'), {
          inserted: committed.insertedCount,
        }),
      });
      if (!csvDryRun) {
        await refreshPortfolioData();
      }
    } catch (err) {
      setEntryError({ action: 'csvCommit', error: getParsedApiError(err) });
    } finally {
      setCsvCommitting(false);
    }
  };

  const entryRetry: Record<EntryAction, () => void> = {
    trade: () => void submitTrade(),
    cash: () => void submitCash(),
    corporate: () => void submitCorporate(),
    csvParse: () => void handleParseCsv(),
    csvCommit: () => void handleCommitCsv(),
  };
  const renderEntryError = (...actions: EntryAction[]) => (
    entryError && actions.includes(entryError.action) ? (
      <ApiErrorAlert
        error={entryError.error}
        actionLabel={t('common.retry')}
        onAction={entryRetry[entryError.action]}
        onDismiss={() => setEntryError(null)}
        className="mt-2"
      />
    ) : null
  );
  // With no account at all the fix is to create one; otherwise pick one of the existing accounts.
  const noAccountReason = writableAccountId
    ? undefined
    : t(hasAccounts ? 'portfolio.disabledReason.selectAccount' : 'portfolio.disabledReason.createAccount');

  const openDeleteDialog = (item: PendingDelete) => {
    if (!writableAccountId) {
      setWriteWarning(entryText.selectAccountForEventDelete);
      return;
    }
    setPendingDelete(item);
  };

  const openAccountDeleteDialog = () => {
    if (!writableAccount) {
      setWriteWarning(entryText.selectAccountForAccountDelete);
      return;
    }
    setPendingAccountDelete({
      accountId: writableAccount.id,
      accountName: writableAccount.name,
    });
  };

  const handleConfirmAccountDelete = async () => {
    if (!pendingAccountDelete || accountDeleteLoading) return;

    try {
      setAccountDeleteLoading(true);
      setWriteWarning(null);
      await portfolioApi.deleteAccount(pendingAccountDelete.accountId);
      const nextAccount = accounts.find((item) => item.id !== pendingAccountDelete.accountId);
      setSelectedAccount(nextAccount?.id ?? 'all');
      setPendingAccountDelete(null);
      setShowCreateAccount(!nextAccount);
      await loadAccounts();
      setEventPage(1);
    } catch (err) {
      setError(getParsedApiError(err));
    } finally {
      setAccountDeleteLoading(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete || deleteLoading) return;
    if (!writableAccountId) {
      setWriteWarning(entryText.selectAccountForEventDelete);
      setPendingDelete(null);
      return;
    }

    const nextPage = currentEventCount === 1 && eventPage > 1 ? eventPage - 1 : eventPage;
    try {
      setDeleteLoading(true);
      setWriteWarning(null);
      if (pendingDelete.eventType === 'trade') {
        await portfolioApi.deleteTrade(pendingDelete.id);
      } else if (pendingDelete.eventType === 'cash') {
        await portfolioApi.deleteCashLedger(pendingDelete.id);
      } else {
        await portfolioApi.deleteCorporateAction(pendingDelete.id);
      }
      setPendingDelete(null);
      if (nextPage !== eventPage) {
        setEventPage(nextPage);
      }
      await refreshPortfolioData(nextPage);
    } catch (err) {
      setError(getParsedApiError(err));
    } finally {
      setDeleteLoading(false);
    }
  };

  /**
   * The message shown under a field the backend rejected (422 field errors) or the empty-name check.
   * Backend wording stays in the alert's 詳情; the field gets our own text.
   */
  const accountCreateFieldError = (field: AccountFormField): string | null => {
    if (!accountCreateError) return null;
    if (accountCreateError.kind === 'local') return field === 'name' ? accountCreateError.text : null;
    const fieldErrors = accountCreateError.error.fieldErrors ?? {};
    const rejected = field in fieldErrors || (field === 'base_currency' && 'baseCurrency' in fieldErrors);
    return rejected ? t('errors.validation.field') : null;
  };
  /** aria-invalid / aria-describedby and the visible message for one account form field. */
  const accountFieldProps = (field: AccountFormField) => {
    const message = accountCreateFieldError(field);
    return {
      'aria-invalid': message ? true : undefined,
      'aria-describedby': message ? `account-create-${field}-error` : undefined,
    };
  };
  const accountFieldMessage = (field: AccountFormField) => {
    const message = accountCreateFieldError(field);
    return message ? (
      <p id={`account-create-${field}-error`} className="mt-1 text-xs text-danger">{message}</p>
    ) : null;
  };

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = accountForm.name.trim();
    if (!name) {
      setAccountCreateError({ kind: 'local', text: entryText.accountNameRequired });
      return;
    }
    try {
      setAccountCreating(true);
      setAccountCreateError(null);
      const created = await portfolioApi.createAccount({
        name,
        broker: accountForm.broker.trim() || undefined,
        market: accountForm.market,
        baseCurrency: accountForm.baseCurrency || snapshot?.currency || undefined,
      });
      await loadAccounts();
      setSelectedAccount(created.id);
      setShowCreateAccount(false);
      setWriteWarning(null);
      setAccountForm({
        name: '',
        broker: 'Demo',
        market: accountForm.market,
        baseCurrency: accountForm.baseCurrency,
      });
      pushToast({ message: entryText.accountCreated });
    } catch (err) {
      setAccountCreateError({ kind: 'api', error: getParsedApiError(err) });
    } finally {
      setAccountCreating(false);
    }
  };

  const handleRefresh = async () => {
    await Promise.all([loadAccounts(), loadSnapshotAndRisk(), loadEvents(), loadBrokers()]);
    setPortfolioSignalsRefreshKey((current) => current + 1);
  };

  const reloadSnapshotAndRiskForScope = useCallback(async (
    requestedViewKey: string,
    requestedRequestId: number,
    requestedAccountId: number | undefined,
    requestedCostMethod: PortfolioCostMethod,
  ): Promise<boolean> => {
    if (!isActiveRefreshContext(requestedViewKey, requestedRequestId)) {
      return false;
    }

    setRiskWarning(null);

    try {
      const snapshotData = await portfolioApi.getSnapshot({
        accountId: requestedAccountId,
        costMethod: requestedCostMethod,
        includeRealtime: false,
      });
      if (!isActiveRefreshContext(requestedViewKey, requestedRequestId)) {
        return false;
      }
      setSnapshot(snapshotData);
      setError(null);

      try {
        const riskData = await portfolioApi.getRisk({
          accountId: requestedAccountId,
          costMethod: requestedCostMethod,
          includeRealtime: false,
        });
        if (!isActiveRefreshContext(requestedViewKey, requestedRequestId)) {
          return false;
        }
        setRisk(riskData);
        setRiskWarning(null);
      } catch (riskErr) {
        if (!isActiveRefreshContext(requestedViewKey, requestedRequestId)) {
          return false;
        }
        setRisk(null);
        // 沒有後端訊息時，顯示時改用目前語言的降級說明。
        setRiskWarning(getParsedApiError(riskErr));
      }
      return true;
    } catch (err) {
      if (!isActiveRefreshContext(requestedViewKey, requestedRequestId)) {
        return false;
      }
      setSnapshot(null);
      setRisk(null);
      setError(getParsedApiError(err));
      return false;
    }
  }, []);

  const handleRefreshFx = async () => {
    if (!hasAccounts || isLoading || fxRefreshing) {
      return;
    }

    const requestedViewKey = refreshViewKey;
    const requestedAccountId = queryAccountId;
    const requestedCostMethod = costMethod;
    const requestedRequestId = refreshContextRef.current.requestId + 1;
    refreshContextRef.current = {
      viewKey: requestedViewKey,
      requestId: requestedRequestId,
    };

    try {
      setFxRefreshing(true);
      setFxRefreshFeedback(null);
      const result = await portfolioApi.refreshFx({
        accountId: requestedAccountId,
      });
      if (!isActiveRefreshContext(requestedViewKey, requestedRequestId)) {
        return;
      }
      const reloaded = await reloadSnapshotAndRiskForScope(
        requestedViewKey,
        requestedRequestId,
        requestedAccountId,
        requestedCostMethod,
      );
      if (!reloaded || !isActiveRefreshContext(requestedViewKey, requestedRequestId)) {
        return;
      }
      setFxRefreshFeedback(buildFxRefreshFeedback(result, language));
    } catch (err) {
      if (!isActiveRefreshContext(requestedViewKey, requestedRequestId)) {
        return;
      }
      setError(getParsedApiError(err));
    } finally {
      if (isActiveRefreshContext(requestedViewKey, requestedRequestId)) {
        setFxRefreshing(false);
      }
    }
  };

  const decisionSignalRiskPreviewItems = (risk?.decisionSignalRisk?.items ?? []).slice(0, 3);
  const formatDecisionSignalRiskAction = (signal: Partial<DecisionSignalItem>): string => (
    getDecisionActionLabel(
      signal.action,
      signal.actionLabel,
      null,
      text.alert,
      decisionActionLabels,
    ) ?? text.alert
  );
  const snapshotQualityMessage = snapshot?.dataQuality === 'partial' && snapshot.limitations?.length
    ? snapshot.limitations
      .map((limitation) => formatPortfolioLimitation(limitation, language))
      .join(t('common.clauseSeparator'))
    : null;

  // One valuation currency for every holding: name it once in the money headers and print bare figures.
  const tableCurrency = positionRows.length > 0 && positionRows.every((row) => row.valuationCurrency === positionRows[0].valuationCurrency)
    ? positionRows[0].valuationCurrency
    : null;
  const withUnit = (label: string) => (tableCurrency ? t('common.withParenthetical', { label, value: tableCurrency }) : label);

  return (
    <div className="portfolio-page min-h-screen space-y-4 p-4 md:p-6">
      <h1 className="sr-only">{t('layout.route.portfolio.title')}</h1>
      <section>
        {hasAccounts ? (
          <div data-testid="portfolio-toolbar" data-surface="card" className="rounded-[var(--radius)] border border-border bg-card p-3">
            <div className={cn('grid grid-cols-1 items-end gap-2', isWide ? 'grid-cols-[minmax(0,1fr)_220px_auto]' : 'md:grid-cols-[minmax(0,1fr)_200px]')}>
              <div>
                <p className="mb-1 text-xs text-muted-text">{text.accountView}</p>
                <select
                  value={String(selectedAccount)}
                  onChange={(e) => setSelectedAccount(e.target.value === 'all' ? 'all' : Number(e.target.value))}
                  className={PORTFOLIO_SELECT_CLASS}
                >
                  <option value="all">{text.allAccounts}</option>
                  {accounts.map((account) => (
                    <option key={account.id} value={account.id}>
                      {account.name} (#{account.id}){account.market === 'cn' ? ` · ${entryText.marketCnRetired}` : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <p className="mb-1 text-xs text-muted-text">{text.costMethod}</p>
                <select
                  value={costMethod}
                  onChange={(e) => setCostMethod(e.target.value as PortfolioCostMethod)}
                  className={PORTFOLIO_SELECT_CLASS}
                >
                  <option value="fifo">{text.fifo}</option>
                  <option value="avg">{text.avg}</option>
                </select>
              </div>
              <div className={cn('flex flex-col gap-2 md:flex-row md:flex-wrap', !isWide && 'md:col-span-2')}>
                <button
                  type="button"
                  className="btn-secondary h-11 flex-1 whitespace-nowrap text-sm"
                  onClick={() => {
                    setShowCreateAccount((prev) => !prev);
                    setAccountCreateError(null);
                  }}
                >
                  {showCreateAccount ? text.collapseCreate : text.createAccount}
                </button>
                <button
                  type="button"
                  onClick={() => void handleRefresh()}
                  disabled={isLoading || fxRefreshing}
                  className="btn-secondary h-11 flex-1 whitespace-nowrap text-sm"
                >
                  {isLoading ? text.refreshing : text.refreshData}
                </button>
                <button
                  type="button"
                  onClick={openAccountDeleteDialog}
                  disabled={!canDeleteSelectedAccount}
                  className="btn-secondary h-11 flex-1 whitespace-nowrap text-sm border-danger/40 text-danger hover:bg-danger/10 disabled:border-border disabled:text-muted-text"
                >
                  {accountDeleteLoading ? text.deletingAccount : text.deleteAccount}
                </button>
              </div>
            </div>
          </div>
        ) : (
          <InlineAlert
            // A standing notice, not a failure: read politely instead of interrupting.
            role="status"
            variant="warning"
            className="inline-block rounded-[var(--radius)] px-3 py-2 text-xs shadow-none"
            message={text.noAccounts}
          />
        )}
      </section>

      {error ? <ApiErrorAlert error={error} onDismiss={() => setError(null)} /> : null}
      {riskWarning !== null ? (
        <InlineAlert
          variant="warning"
          title={text.riskDegraded}
          message={localizeParsedApiError(riskWarning, language).message || entryText.riskFallback}
        />
      ) : null}
      {writeWarning ? (
        <InlineAlert
          variant="warning"
          title={text.operationHint}
          message={writeWarning}
        />
      ) : null}
      {positionAnalysisMessage ? (
        <InlineAlert
          variant="success"
          title={text.analysisTask}
          message={positionAnalysisMessage}
        />
      ) : null}

      {(showCreateAccount || !hasAccounts) ? (
        <section data-surface="card" className="rounded-[var(--radius)] border border-border bg-card p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-foreground">{text.createAccount}</h2>
            {hasAccounts ? (
              <button
                type="button"
                className="btn-secondary text-xs px-3 py-1"
                onClick={() => {
                  setShowCreateAccount(false);
                  setAccountCreateError(null);
                }}
              >
                {entryText.collapse}
              </button>
            ) : (
              <span className="text-xs text-secondary">{entryText.autoSwitchHint}</span>
            )}
          </div>
          {accountCreateError?.kind === 'api' ? (
            // 重試 re-submits the form with its current values (same validation and success reset).
            <ApiErrorAlert
              className="mt-2"
              error={accountCreateError.error}
              actionLabel={t('common.retry')}
              onAction={() => accountFormRef.current?.requestSubmit()}
              onDismiss={() => setAccountCreateError(null)}
            />
          ) : null}
          <form ref={accountFormRef} className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-2" onSubmit={handleCreateAccount}>
            <div className="md:col-span-2">
              <input
                className={PORTFOLIO_INPUT_CLASS}
                placeholder={entryText.accountNamePlaceholder}
                aria-label={entryText.accountNamePlaceholder}
                {...accountFieldProps('name')}
                value={accountForm.name}
                onChange={(e) => setAccountForm((prev) => ({ ...prev, name: e.target.value }))}
              />
              {accountFieldMessage('name')}
            </div>
            <div>
              <input
                className={PORTFOLIO_INPUT_CLASS}
                placeholder={entryText.brokerPlaceholder}
                aria-label={entryText.brokerPlaceholder}
                {...accountFieldProps('broker')}
                value={accountForm.broker}
                onChange={(e) => setAccountForm((prev) => ({ ...prev, broker: e.target.value }))}
              />
              {accountFieldMessage('broker')}
            </div>
            <div>
              <select
                className={PORTFOLIO_SELECT_CLASS}
                aria-label={entryText.baseCurrencyPlaceholder}
                {...accountFieldProps('base_currency')}
                value={accountForm.baseCurrency || snapshot?.currency || ''}
                onChange={(e) => setAccountForm((prev) => ({ ...prev, baseCurrency: e.target.value }))}
              >
                {accountForm.baseCurrency || snapshot?.currency ? null : (
                  <option value="" disabled>{entryText.baseCurrencyPlaceholder}</option>
                )}
                {SUPPORTED_CURRENCIES.map((code) => (
                  <option key={code} value={code}>{code}</option>
                ))}
              </select>
              {accountFieldMessage('base_currency')}
            </div>
            <div>
              <select
                className={PORTFOLIO_SELECT_CLASS}
                {...accountFieldProps('market')}
                value={accountForm.market}
                onChange={(e) => setAccountForm((prev) => ({ ...prev, market: e.target.value as PortfolioAccountMarket }))}
              >
                <option value="hk">{entryText.marketHk}</option>
                <option value="us">{entryText.marketUs}</option>
                <option value="jp">{entryText.marketJp}</option>
                <option value="kr">{entryText.marketKr}</option>
                <option value="tw">{entryText.marketTw}</option>
              </select>
              {accountFieldMessage('market')}
            </div>
            <Button type="submit" variant="secondary" isLoading={accountCreating} loadingText={entryText.creatingAccount}>
              {entryText.submitCreateAccount}
            </Button>
          </form>
        </section>
      ) : null}

      {snapshotQualityMessage ? (
        <InlineAlert
          variant="warning"
          title={text.snapshotPartialTitle}
          message={snapshotQualityMessage}
          className="rounded-[var(--radius)] px-3 py-2 text-xs shadow-none"
        />
      ) : null}

      <section
        data-testid="portfolio-summary"
        data-surface="card"
        className="grid grid-cols-2 gap-px overflow-hidden rounded-[var(--radius)] border border-border bg-border min-[1180px]:grid-cols-4"
      >
        <div className="min-w-0 bg-card px-4 py-3">
          <p className="text-xs text-muted-text">{text.totalEquity}</p>
          <p className="mt-1 flex min-w-0 items-center font-mono text-[22px] font-medium leading-tight text-foreground md:text-[30px]" data-figure="">
            <span className="min-w-0 truncate">{formatMoney(snapshot?.totalEquity, snapshot?.currency)}</span>
            {fxMissing ? <UnconvertedMarker label={text.fxUnconverted} /> : null}
          </p>
        </div>
        <div className="min-w-0 bg-card px-4 py-3">
          <p className="text-xs text-muted-text">{text.totalMarketValue}</p>
          <p className="mt-1 flex min-w-0 items-center font-mono text-base font-medium text-foreground md:text-xl" data-figure="">
            <span className="min-w-0 truncate">{formatMoney(snapshot?.totalMarketValue, snapshot?.currency)}</span>
            {fxMissing ? <UnconvertedMarker label={text.fxUnconverted} /> : null}
          </p>
        </div>
        <div className="min-w-0 bg-card px-4 py-3">
          <p className="text-xs text-muted-text">{text.totalCash}</p>
          <p className="mt-1 flex min-w-0 items-center font-mono text-base font-medium text-foreground md:text-xl" data-figure="">
            <span className="min-w-0 truncate">{formatMoney(snapshot?.totalCash, snapshot?.currency)}</span>
            {fxMissing ? <UnconvertedMarker label={text.fxUnconverted} /> : null}
          </p>
        </div>
        <div className="min-w-0 bg-card px-4 py-3">
          <p className="whitespace-nowrap text-xs text-muted-text">{text.fxStatus}</p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {fxMissing
              ? (
                <>
                  <Badge variant="danger">{text.fxMissing}</Badge>
                  {fxMissingPairs.length > 0 ? (
                    <span className="font-mono text-xs text-danger" data-testid="fx-missing-pairs">{fxMissingPairs.join(', ')}</span>
                  ) : null}
                </>
              )
              : snapshot?.fxStale === true
              ? <Badge variant="warning">{text.stale}</Badge>
              : snapshot?.fxStale === false
                ? <Badge variant="success">{text.latest}</Badge>
                : <Badge variant="default">{riskDashboardText.unavailable}</Badge>}
            <Button
              variant="secondary"
              size="sm"
              className="whitespace-nowrap px-3 text-xs"
              wrapperClassName="shrink-0"
              onClick={() => void handleRefreshFx()}
              disabled={!hasAccounts || isLoading}
              disabledReason={hasAccounts ? undefined : t('portfolio.disabledReason.createAccount')}
              isLoading={fxRefreshing}
              loadingText={text.refreshing}
            >
              {text.refreshFx}
            </Button>
          </div>
          {fxRefreshFeedback ? (
            <InlineAlert
              variant={getFxRefreshFeedbackVariant(fxRefreshFeedback.tone)}
              title={text.fxRefreshResult}
              message={fxRefreshFeedback.text}
              className="mt-3 rounded-[var(--radius)] px-3 py-2 text-xs shadow-none"
            />
          ) : null}
        </div>
      </section>

      <section data-surface="card" className="rounded-[var(--radius)] border border-border bg-card" data-testid="portfolio-risk-dashboard">
        <div className="flex flex-col gap-1 px-4 pb-2 pt-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-muted-text" aria-hidden="true" />
            <h2 className="text-xs font-medium text-muted-text">{riskDashboardText.title}</h2>
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-secondary-text">
            <span>{riskDashboardText.positions}: <span className="font-mono" data-figure="">{positionCount}</span></span>
            <span>{text.totalMarketValue}: <span className="font-mono" data-figure="">{formatMoney(exposureTotal, snapshot?.currency)}</span></span>
          </div>
        </div>
        <div className="grid gap-4 px-4 pb-4 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)]">
          <div className="min-w-0">
            <div className="mb-1 flex items-center gap-2 text-xs font-medium text-secondary-text">
              <AlertTriangle className="h-3.5 w-3.5 text-warning" aria-hidden="true" />
              {riskDashboardText.riskFlags}
            </div>
            <ul className="grid gap-x-6 md:grid-cols-2">
              {portfolioRiskFlags.map((flag) => (
                <PortfolioRiskFlagRow key={flag.key} flag={flag} text={riskDashboardText} />
              ))}
            </ul>
          </div>
          <div className="grid min-w-0 gap-4 md:grid-cols-2 xl:grid-cols-1">
            <div className="-mb-2 hidden items-center gap-2 text-xs font-medium text-secondary-text xl:flex">
              <Layers3 className="h-3.5 w-3.5 text-muted-text" aria-hidden="true" />
              {riskDashboardText.marketExposure} / {riskDashboardText.currencyExposure}
            </div>
            <PortfolioExposureList
              title={riskDashboardText.marketExposure}
              rows={marketExposureRows}
              currency={snapshot?.currency}
              emptyLabel={exposureEmptyLabel}
              positionLabel={riskDashboardText.positions}
            />
            <PortfolioExposureList
              title={riskDashboardText.currencyExposure}
              rows={currencyExposureRows}
              currency={snapshot?.currency}
              emptyLabel={exposureEmptyLabel}
              positionLabel={riskDashboardText.positions}
            />
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 xl:grid-cols-3 gap-3">
        <DeskPanel
          title={(
            <span className="flex items-center justify-between gap-2">
              <span>{text.positionsTitle}</span>
              <span className="font-normal">
                <TemplateFigures template={text.countItems} params={{ count: positionCount }} />
              </span>
            </span>
          )}
          className="xl:col-span-2"
          data-testid="portfolio-positions"
        >
          {portfolioSignalsWarning ? (
            <div className="px-4 pb-3">
              <InlineAlert
                variant="warning"
                title={t('decisionSignals.portfolioWarningTitle')}
                message={portfolioSignalsWarning}
                className="rounded-[var(--radius)] px-3 py-2 text-xs shadow-none"
              />
            </div>
          ) : null}
          {snapshot === null ? (
            <div className="px-4 pb-4">
              <EmptyState
                title={isLoading ? text.refreshing : riskDashboardText.snapshotUnavailable}
                description={riskDashboardText.snapshotUnavailableDescription}
              />
            </div>
          ) : positionRows.length === 0 ? (
            <div className="px-4 pb-4">
              <EmptyState
                title={text.noPositionsTitle}
                description={text.noPositionsDescription}
              />
            </div>
          ) : isPhone ? (
            <ul data-testid="portfolio-position-list" className="border-t border-border">
              {positionRows.map((row) => {
                const rowKey = `${row.accountId}-${row.symbol}-${row.market}`;
                const analyzing = positionAnalysisLoadingKey === rowKey;
                const signal = signalByPositionKey.get(rowKey);
                const priced = hasPositionPrice(row);
                return (
                  <li key={rowKey} className="border-b border-border px-4 py-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-baseline justify-between gap-3">
                          <span className="font-mono text-sm font-medium text-foreground">{row.symbol}</span>
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-x-1 text-[13px] text-muted-text">
                          {[
                            <span key="qty" className="font-mono" data-figure="">{row.quantity.toFixed(2)}</span>,
                            priced
                              ? <span key="price" className="font-mono" data-figure="">{formatPositionPrice(row)}</span>
                              : <span key="price" className="text-warning">{getPositionPriceLabel(row, language)}</span>,
                            <PnlFigure key="pnl" value={row.unrealizedPnlBase} available={priced} currency={row.valuationCurrency} />,
                            <PctFigure key="pct" value={row.unrealizedPnlPct} available={priced} />,
                          ].map((part, index) => (
                            // Each separator travels with the value after it, so a wrap never leaves an orphan dot.
                            <span key={index} className="inline-flex items-center gap-x-1 whitespace-nowrap">
                              {index > 0 ? <span aria-hidden="true">・</span> : null}
                              {part}
                            </span>
                          ))}
                        </div>
                        {signal || portfolioSignalsLoading ? (
                          <div className="mt-1"><PortfolioSignalSummary item={signal} loading={portfolioSignalsLoading} /></div>
                        ) : null}
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1.5">
                        <MoneyFigure value={row.marketValueBase} available={priced} currency={row.valuationCurrency} className="text-sm text-foreground" />
                        <button
                          type="button"
                          onClick={() => void handleAnalyzePosition(row)}
                          disabled={analyzing}
                          className="btn-secondary h-11 px-3 text-xs disabled:cursor-wait disabled:opacity-60"
                        >
                          {analyzing ? text.submitting : text.analyze}
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <table className="w-full text-sm" data-testid="portfolio-position-table" data-layout={isWide ? 'wide' : 'tablet'}>
              <thead className="border-b border-border text-xs text-muted-text">
                <tr>
                  {isWide ? <th className="px-2 py-2 pl-4 text-left font-normal">{text.account}</th> : null}
                  <th className={cn('px-2 py-2 text-left font-normal', !isWide && 'pl-4')}>{text.code}</th>
                  <th className={NUM_HEAD}>{text.quantity}</th>
                  {isWide ? <th className={NUM_HEAD}>{text.avgCost}</th> : null}
                  <th className={NUM_HEAD}>{text.lastPrice}</th>
                  <th className={NUM_HEAD}>{withUnit(text.marketValue)}</th>
                  <th className={NUM_HEAD}>{withUnit(text.unrealizedPnl)}</th>
                  {isWide ? <th className={NUM_HEAD}>{text.returnPct}</th> : null}
                  {isWide ? <th className={NUM_HEAD}>{t('decisionSignals.portfolioColumn')}</th> : null}
                  <th className={cn(NUM_HEAD, 'pr-4')}>{text.action}</th>
                </tr>
              </thead>
              <tbody>
                {positionRows.map((row) => {
                  const rowKey = `${row.accountId}-${row.symbol}-${row.market}`;
                  const analyzing = positionAnalysisLoadingKey === rowKey;
                  const signal = signalByPositionKey.get(rowKey);
                  const priced = hasPositionPrice(row);
                  const cellCurrency = tableCurrency ? null : row.valuationCurrency;
                  return (
                  <tr key={rowKey} className="border-b border-border align-top last:border-b-0">
                    {isWide ? <td className="px-2 py-2 pl-4 text-secondary-text">{row.accountName}</td> : null}
                    <td className={cn('px-2 py-2', !isWide && 'pl-4')}>
                      <div className="font-mono text-foreground">{row.symbol}</div>
                      {!isWide ? <div className="text-xs text-muted-text">{row.accountName}</div> : null}
                      {!isWide && (signal || portfolioSignalsLoading) ? (
                        <div className="mt-1"><PortfolioSignalSummary item={signal} loading={portfolioSignalsLoading} align="start" /></div>
                      ) : null}
                    </td>
                    <td className={NUM_CELL} data-figure="">
                      {row.quantity.toFixed(2)}
                      {!isWide ? (
                        <div className="whitespace-nowrap font-sans text-[11px] text-muted-text">
                          {text.avgCost} <span className="font-mono" data-figure="">{row.avgCost.toFixed(4)}</span>
                        </div>
                      ) : null}
                    </td>
                    {isWide ? <td className={NUM_CELL} data-figure="">{row.avgCost.toFixed(4)}</td> : null}
                    <td className="whitespace-nowrap px-2 py-2 text-right">
                      {priced ? <div className="font-mono" data-figure="">{formatPositionPrice(row)}</div> : <div className="text-muted-text">—</div>}
                      <div className={`text-[11px] ${priced ? 'text-secondary-text' : 'text-warning'}`}>
                        {getPositionPriceLabel(row, language)}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-2 py-2 text-right">
                      <MoneyFigure value={row.marketValueBase} available={priced} currency={cellCurrency} />
                    </td>
                    <td className={cn('whitespace-nowrap px-2 py-2 text-right', pnlToneClass(row.unrealizedPnlBase, priced))}>
                      <PnlFigure value={row.unrealizedPnlBase} available={priced} currency={cellCurrency} />
                      {!isWide ? (
                        <div className="text-[11px]"><PctFigure value={row.unrealizedPnlPct} available={priced} /></div>
                      ) : null}
                    </td>
                    {isWide ? (
                      <td className={cn('whitespace-nowrap px-2 py-2 text-right', pnlToneClass(row.unrealizedPnlPct, priced))}>
                        <PctFigure value={row.unrealizedPnlPct} available={priced} />
                      </td>
                    ) : null}
                    {isWide ? (
                      <td className="px-2 py-2 text-right">
                        <PortfolioSignalSummary item={signal} loading={portfolioSignalsLoading} />
                      </td>
                    ) : null}
                    <td className="px-2 py-2 pr-4 text-right">
                      <button
                        type="button"
                        onClick={() => void handleAnalyzePosition(row)}
                        disabled={analyzing}
                        className="btn-secondary whitespace-nowrap px-2 py-1 text-xs disabled:cursor-wait disabled:opacity-60"
                      >
                        {analyzing ? text.submitting : text.analyze}
                      </button>
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </DeskPanel>

        <DeskPanel
          title={concentrationMode === 'sector' ? text.sectorConcentration : text.positionConcentrationFallback}
          data-testid="portfolio-concentration"
        >
          <div className="px-4 pb-4">
            {concentrationRows.some((row) => row.weightPct > 0) ? (
              <AllocationBarList
                rows={concentrationRows}
                emphasis="largest"
                barHeight={6}
                ariaLabel={concentrationMode === 'sector' ? text.sectorConcentration : text.positionConcentrationFallback}
              />
            ) : (
              <EmptyState
                title={text.noConcentrationTitle}
                description={text.noConcentrationDescription}
              />
            )}
            <div className="mt-3 space-y-1 border-t border-border pt-3 text-xs text-secondary-text">
              <div>{text.displayScope}: {concentrationMode === 'sector' ? text.sectorDimension : text.positionDimensionFallback}</div>
              <div>{text.sectorAlert}: {riskAvailability.sectorConcentration ? (risk?.sectorConcentration?.alert ? text.yes : text.no) : riskDashboardText.unavailable}</div>
              <div>
                {text.topWeight}:{' '}
                {concentrationTopWeight === null || concentrationTopWeight === undefined
                  ? <MissingValue />
                  : <span className="font-mono" data-figure="">{formatPct(concentrationTopWeight)}</span>}
              </div>
            </div>
          </div>
        </DeskPanel>
      </section>

      {writeBlocked && hasAccounts ? (
        <InlineAlert
          variant="warning"
          className="rounded-[var(--radius)] px-3 py-2 text-xs shadow-none"
          message={text.writeBlocked}
        />
      ) : null}

      <DeskPanel title={text.riskDetailsTitle} data-testid="portfolio-risk-details">
        <div
          className={cn(
            'grid gap-x-6 gap-y-4 px-4 pb-4',
            isWide ? 'grid-cols-4' : isTabletUp ? 'grid-cols-2' : 'grid-cols-1',
          )}
        >
          <RiskDetailGroup
            title={text.drawdownMonitor}
            rows={[
              {
                key: 'max',
                label: text.maxDrawdown,
                value: riskAvailability.drawdown ? formatSignedPct(drawdownAsLoss(risk?.drawdown?.maxDrawdownPct)) : null,
                figure: true,
                valueClassName: signedToneClass(drawdownAsLoss(risk?.drawdown?.maxDrawdownPct), 2),
              },
              {
                key: 'current',
                label: text.currentDrawdown,
                value: riskAvailability.drawdown ? formatSignedPct(drawdownAsLoss(risk?.drawdown?.currentDrawdownPct)) : null,
                figure: true,
                valueClassName: signedToneClass(drawdownAsLoss(risk?.drawdown?.currentDrawdownPct), 2),
              },
              {
                key: 'alert',
                label: text.alert,
                value: riskAvailability.drawdown ? (risk?.drawdown?.alert ? text.yes : text.no) : riskDashboardText.unavailable,
              },
            ]}
          />
          <RiskDetailGroup
            title={text.stopLossWarning}
            rows={[
              {
                key: 'triggered',
                label: text.triggeredCount,
                value: riskAvailability.stopLoss ? (risk?.stopLoss?.triggeredCount ?? 0) : null,
                figure: true,
              },
              {
                key: 'near',
                label: text.nearCount,
                value: riskAvailability.stopLoss ? (risk?.stopLoss?.nearCount ?? 0) : null,
                figure: true,
              },
              {
                key: 'alert',
                label: text.alert,
                value: riskAvailability.stopLoss ? (risk?.stopLoss?.nearAlert ? text.yes : text.no) : riskDashboardText.unavailable,
              },
            ]}
          />
          <RiskDetailGroup
            title={text.scope}
            rows={[
              { key: 'accounts', label: text.accountCount, value: snapshot?.accountCount ?? null, figure: true },
              { key: 'currency', label: text.currency, value: snapshot?.currency || null, figure: true },
              { key: 'cost-method', label: text.costMethodShort, value: (snapshot?.costMethod || costMethod).toUpperCase(), figure: true },
            ]}
          />
          <RiskDetailGroup
            title={text.aiRiskSignals}
            rows={!riskAvailability.decisionSignalRisk
              ? [{ key: 'unavailable', label: text.aiRiskTotal, value: text.aiRiskUnavailable, valueClassName: 'text-warning' }]
              : [
                { key: 'total', label: text.aiRiskTotal, value: risk?.decisionSignalRisk?.total ?? 0, figure: true },
                { key: 'sell', label: text.sellSignals, value: risk?.decisionSignalRisk?.actions?.sell ?? 0, figure: true },
                { key: 'reduce', label: text.reduceSignals, value: risk?.decisionSignalRisk?.actions?.reduce ?? 0, figure: true },
                { key: 'alert', label: text.alertSignals, value: risk?.decisionSignalRisk?.actions?.alert ?? 0, figure: true },
                ...decisionSignalRiskPreviewItems.map((item) => ({
                  key: `${item.accountId ?? 'all'}-${item.market}-${item.symbol}-${item.signal.id ?? item.signal.action}`,
                  label: <span className="font-mono text-foreground" data-figure="">{item.symbol}</span>,
                  value: formatDecisionSignalRiskAction(item.signal),
                })),
              ]}
          >
            {riskAvailability.decisionSignalRisk && decisionSignalRiskPreviewItems.length === 0 ? (
              <p className="py-1 text-xs text-muted-text">{text.noAiRiskSignals}</p>
            ) : null}
          </RiskDetailGroup>
        </div>
      </DeskPanel>

      <section className="grid grid-cols-1 xl:grid-cols-3 gap-3">
        <DeskPanel title={entryText.tradeEntryTitle}>
          <div className="px-4 pb-4">
          <form className="space-y-2" onSubmit={handleTradeSubmit}>
            <input className={PORTFOLIO_INPUT_CLASS} placeholder={entryText.symbolExamplePlaceholder} value={tradeForm.symbol}
              onChange={(e) => setTradeForm((prev) => ({ ...prev, symbol: e.target.value }))} required />
            <div className="grid grid-cols-2 gap-2">
              <input className={PORTFOLIO_INPUT_CLASS} type="date" value={tradeForm.tradeDate}
                onChange={(e) => setTradeForm((prev) => ({ ...prev, tradeDate: e.target.value }))} required />
              <select className={PORTFOLIO_SELECT_CLASS} value={tradeForm.side}
                onChange={(e) => setTradeForm((prev) => ({ ...prev, side: e.target.value as PortfolioSide }))}>
                <option value="buy">{formatSideLabel('buy', language)}</option>
                <option value="sell">{formatSideLabel('sell', language)}</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input className={PORTFOLIO_INPUT_CLASS} type="number" min="0" step="0.0001" placeholder={entryText.quantityRequired} value={tradeForm.quantity}
                onChange={(e) => setTradeForm((prev) => ({ ...prev, quantity: e.target.value }))} required />
              <input className={PORTFOLIO_INPUT_CLASS} type="number" min="0" step="0.0001" placeholder={entryText.priceRequired} value={tradeForm.price}
                onChange={(e) => setTradeForm((prev) => ({ ...prev, price: e.target.value }))} required />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input className={PORTFOLIO_INPUT_CLASS} type="number" min="0" step="0.0001" placeholder={entryText.feeOptional} value={tradeForm.fee}
                onChange={(e) => setTradeForm((prev) => ({ ...prev, fee: e.target.value }))} />
              <input className={PORTFOLIO_INPUT_CLASS} type="number" min="0" step="0.0001" placeholder={entryText.taxOptional} value={tradeForm.tax}
                onChange={(e) => setTradeForm((prev) => ({ ...prev, tax: e.target.value }))} />
            </div>
            <p className="text-xs text-secondary">{entryText.feeHint}</p>
            <Button type="submit" variant="secondary" className="w-full" wrapperClassName="w-full" disabled={!writableAccountId || isLegacyCnAccount}
              disabledReason={isLegacyCnAccount ? entryText.legacyCnTradeDisabled : noAccountReason} isLoading={entrySubmitting === 'trade'} loadingText={t('portfolio.pending.submitting')}>
              {entryText.submitTrade}
            </Button>
          </form>
          {renderEntryError('trade')}
          </div>
        </DeskPanel>

        <DeskPanel title={entryText.cashEntryTitle}>
          <div className="px-4 pb-4">
          <form className="space-y-2" onSubmit={handleCashSubmit}>
            <div className="grid grid-cols-2 gap-2">
              <input className={PORTFOLIO_INPUT_CLASS} type="date" value={cashForm.eventDate}
                onChange={(e) => setCashForm((prev) => ({ ...prev, eventDate: e.target.value }))} required />
              <select className={PORTFOLIO_SELECT_CLASS} value={cashForm.direction}
                onChange={(e) => setCashForm((prev) => ({ ...prev, direction: e.target.value as PortfolioCashDirection }))}>
                <option value="in">{formatCashDirectionLabel('in', language)}</option>
                <option value="out">{formatCashDirectionLabel('out', language)}</option>
              </select>
            </div>
            <input className={PORTFOLIO_INPUT_CLASS} type="number" min="0" step="0.0001" placeholder={entryText.amount}
              value={cashForm.amount} onChange={(e) => setCashForm((prev) => ({ ...prev, amount: e.target.value }))} required />
            <input className={PORTFOLIO_INPUT_CLASS} placeholder={formatUiText(entryText.currencyPlaceholder, { currency: writableAccount?.baseCurrency || entryText.accountBaseCurrency })} value={cashForm.currency}
              onChange={(e) => setCashForm((prev) => ({ ...prev, currency: e.target.value }))} />
            <Button type="submit" variant="secondary" className="w-full" wrapperClassName="w-full" disabled={!writableAccountId}
              disabledReason={noAccountReason} isLoading={entrySubmitting === 'cash'} loadingText={t('portfolio.pending.submitting')}>
              {entryText.submitCash}
            </Button>
          </form>
          {renderEntryError('cash')}
          </div>
        </DeskPanel>

        <DeskPanel title={entryText.corporateEntryTitle}>
          <div className="px-4 pb-4">
          <form className="space-y-2" onSubmit={handleCorporateSubmit}>
            <input className={PORTFOLIO_INPUT_CLASS} placeholder={entryText.symbol} value={corpForm.symbol}
              onChange={(e) => setCorpForm((prev) => ({ ...prev, symbol: e.target.value }))} required />
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <input className={PORTFOLIO_INPUT_CLASS} type="date" value={corpForm.effectiveDate}
                onChange={(e) => setCorpForm((prev) => ({ ...prev, effectiveDate: e.target.value }))} required />
              <select className={PORTFOLIO_SELECT_CLASS} value={corpForm.actionType}
                onChange={(e) => setCorpForm((prev) => ({ ...prev, actionType: e.target.value as PortfolioCorporateActionType }))}>
                <option value="cash_dividend">{formatCorporateActionLabel('cash_dividend', language)}</option>
                <option value="split_adjustment">{formatCorporateActionLabel('split_adjustment', language)}</option>
              </select>
            </div>
            {corpForm.actionType === 'cash_dividend' ? (
              <input className={PORTFOLIO_INPUT_CLASS} type="number" min="0" step="0.000001" placeholder={entryText.dividendPerShare}
                value={corpForm.cashDividendPerShare}
                onChange={(e) => setCorpForm((prev) => ({ ...prev, cashDividendPerShare: e.target.value, splitRatio: '' }))} required />
            ) : (
              <input className={PORTFOLIO_INPUT_CLASS} type="number" min="0" step="0.000001" placeholder={entryText.splitRatio}
                value={corpForm.splitRatio}
                onChange={(e) => setCorpForm((prev) => ({ ...prev, splitRatio: e.target.value, cashDividendPerShare: '' }))} required />
            )}
            <Button type="submit" variant="secondary" className="w-full" wrapperClassName="w-full" disabled={!writableAccountId}
              disabledReason={noAccountReason} isLoading={entrySubmitting === 'corporate'} loadingText={t('portfolio.pending.submitting')}>
              {entryText.submitCorporate}
            </Button>
          </form>
          {renderEntryError('corporate')}
          </div>
        </DeskPanel>
      </section>

      <section className="grid grid-cols-1 xl:grid-cols-2 gap-3">
        <DeskPanel title={entryText.csvImportTitle}>
          <div className="px-4 pb-4">
          <div className="space-y-2">
            {brokerLoadWarning ? (
              <InlineAlert
                variant="warning"
                className="rounded-[var(--radius)] px-2 py-1 text-xs shadow-none"
                message={brokerLoadWarning}
              />
            ) : null}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <select className={PORTFOLIO_SELECT_CLASS} value={selectedBroker} onChange={(e) => setSelectedBroker(e.target.value)}>
                {brokers.length > 0 ? (
                  brokers.map((item) => <option key={item.broker} value={item.broker}>{formatBrokerLabel(item.broker, item.displayName, language)}</option>)
                ) : (
                  <option value="huatai">{formatBrokerLabel('huatai', undefined, language)}</option>
                )}
              </select>
              <label className={PORTFOLIO_FILE_PICKER_CLASS}>
                {entryText.chooseCsv}
                <input type="file" accept=".csv" className="hidden"
                  onChange={(e) => setCsvFile(e.target.files && e.target.files[0] ? e.target.files[0] : null)} />
              </label>
            </div>
            {/* The whole row is the hit area (44px tall below 768px); the visible box keeps its size. */}
            <label htmlFor="csv-dry-run" className="flex items-center gap-2 text-xs text-secondary max-md:min-h-11">
              <input id="csv-dry-run" type="checkbox" checked={csvDryRun} onChange={(e) => setCsvDryRun(e.target.checked)} />
              <span>{entryText.dryRunOnly}</span>
            </label>
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" wrapperClassName="min-w-0 flex-1" disabled={!csvFile}
                disabledReason={csvFile ? undefined : t('portfolio.disabledReason.chooseCsv')}
                isLoading={csvParsing} loadingText={entryText.parsing} onClick={() => void handleParseCsv()}>
                {entryText.parseFile}
              </Button>
              <Button variant="secondary" wrapperClassName="min-w-0 flex-1"
                disabled={!csvFile || !writableAccountId}
                disabledReason={!csvFile ? t('portfolio.disabledReason.chooseCsv') : noAccountReason}
                isLoading={csvCommitting} loadingText={entryText.committing} onClick={() => void handleCommitCsv()}>
                {entryText.commitImport}
              </Button>
            </div>
            {csvParseResult ? (
              <InlineAlert
                variant={getCsvParseVariant(csvParseResult)}
                title={entryText.csvParseTitle}
                message={formatUiText(entryText.csvParseSummary, { valid: csvParseResult.recordCount, skipped: csvParseResult.skippedCount, errors: csvParseResult.errorCount })}
                className="rounded-[var(--radius)] px-3 py-2 text-xs shadow-none"
              />
            ) : null}
            {csvCommitResult ? (
              <InlineAlert
                variant={getCsvCommitVariant(csvCommitResult, csvDryRun)}
                title={csvDryRun ? entryText.csvDryRunTitle : entryText.csvCommitTitle}
                message={formatUiText(entryText.csvCommitSummary, {
                  mode: csvDryRun ? entryText.dryRunCheck : entryText.actualWrite,
                  inserted: csvCommitResult.insertedCount,
                  duplicate: csvCommitResult.duplicateCount,
                  failed: csvCommitResult.failedCount,
                })}
                className="rounded-[var(--radius)] px-3 py-2 text-xs shadow-none"
              />
            ) : null}
            {renderEntryError('csvParse', 'csvCommit')}
          </div>
          </div>
        </DeskPanel>

        <DeskPanel title={entryText.eventsTitle}>
          <div className="px-4 pb-4">
          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <select className={PORTFOLIO_SELECT_CLASS} value={eventType} onChange={(e) => setEventType(e.target.value as EventType)}>
                <option value="trade">{entryText.tradeEvents}</option>
                <option value="cash">{entryText.cashEvents}</option>
                <option value="corporate">{entryText.corporateEvents}</option>
              </select>
              <button type="button" className="btn-secondary text-sm" onClick={() => void loadEvents()} disabled={eventLoading}>
                {eventLoading ? entryText.loading : entryText.refreshEvents}
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input className={PORTFOLIO_INPUT_CLASS} type="date" value={eventDateFrom} onChange={(e) => setEventDateFrom(e.target.value)} />
              <input className={PORTFOLIO_INPUT_CLASS} type="date" value={eventDateTo} onChange={(e) => setEventDateTo(e.target.value)} />
            </div>
            {(eventType === 'trade' || eventType === 'corporate') ? (
              <input className={PORTFOLIO_INPUT_CLASS} placeholder={entryText.filterBySymbol} value={eventSymbol}
                onChange={(e) => setEventSymbol(e.target.value)} />
            ) : null}
            {eventType === 'trade' ? (
              <select className={PORTFOLIO_SELECT_CLASS} value={eventSide} onChange={(e) => setEventSide(e.target.value as '' | PortfolioSide)}>
                <option value="">{entryText.allSides}</option>
                <option value="buy">{formatSideLabel('buy', language)}</option>
                <option value="sell">{formatSideLabel('sell', language)}</option>
              </select>
            ) : null}
            {eventType === 'cash' ? (
              <select className={PORTFOLIO_SELECT_CLASS} value={eventDirection}
                onChange={(e) => setEventDirection(e.target.value as '' | PortfolioCashDirection)}>
                <option value="">{entryText.allCashDirections}</option>
                <option value="in">{formatCashDirectionLabel('in', language)}</option>
                <option value="out">{formatCashDirectionLabel('out', language)}</option>
              </select>
            ) : null}
            {eventType === 'corporate' ? (
              <select className={PORTFOLIO_SELECT_CLASS} value={eventActionType}
                onChange={(e) => setEventActionType(e.target.value as '' | PortfolioCorporateActionType)}>
                <option value="">{entryText.allCorporateActions}</option>
                <option value="cash_dividend">{formatCorporateActionLabel('cash_dividend', language)}</option>
                <option value="split_adjustment">{formatCorporateActionLabel('split_adjustment', language)}</option>
              </select>
            ) : null}
            <div className="text-[11px] text-secondary">
              {writeBlocked ? entryText.deleteBlockedHint : entryText.deleteHint}
            </div>
            <div className="max-h-64 overflow-auto rounded-[var(--radius)] border border-border p-2">
              {eventType === 'trade' && tradeEvents.map((item) => (
                <div key={`t-${item.id}`} className="flex items-start justify-between gap-3 border-b border-border py-2 text-xs text-secondary">
                  <div className="min-w-0">
                    {formatUiText(entryText.tradeEventRow, { date: item.tradeDate, side: formatSideLabel(item.side, language), symbol: item.symbol, quantity: item.quantity, price: item.price })}
                  </div>
                  {!writeBlocked ? (
                    <button
                      type="button"
                      className="btn-secondary shrink-0 !px-3 !py-1 !text-[11px]"
                      onClick={() => openDeleteDialog({
                        eventType: 'trade',
                        id: item.id,
                        message: formatUiText(entryText.confirmDeleteTrade, { date: item.tradeDate, side: formatSideLabel(item.side, language), symbol: item.symbol, quantity: item.quantity, price: item.price }),
                      })}
                    >
                      {t('common.delete')}
                    </button>
                  ) : null}
                </div>
              ))}
              {eventType === 'cash' && cashEvents.map((item) => (
                <div key={`c-${item.id}`} className="flex items-start justify-between gap-3 border-b border-border py-2 text-xs text-secondary">
                  <div className="min-w-0">
                    {item.eventDate} {formatCashDirectionLabel(item.direction, language)} {item.amount} {item.currency}
                  </div>
                  {!writeBlocked ? (
                    <button
                      type="button"
                      className="btn-secondary shrink-0 !px-3 !py-1 !text-[11px]"
                      onClick={() => openDeleteDialog({
                        eventType: 'cash',
                        id: item.id,
                        message: formatUiText(entryText.confirmDeleteCash, { date: item.eventDate, direction: formatCashDirectionLabel(item.direction, language), amount: item.amount, currency: item.currency }),
                      })}
                    >
                      {t('common.delete')}
                    </button>
                  ) : null}
                </div>
              ))}
              {eventType === 'corporate' && corporateEvents.map((item) => (
                <div key={`ca-${item.id}`} className="flex items-start justify-between gap-3 border-b border-border py-2 text-xs text-secondary">
                  <div className="min-w-0">
                    {item.effectiveDate} {formatCorporateActionLabel(item.actionType, language)} {item.symbol}
                  </div>
                  {!writeBlocked ? (
                    <button
                      type="button"
                      className="btn-secondary shrink-0 !px-3 !py-1 !text-[11px]"
                      onClick={() => openDeleteDialog({
                        eventType: 'corporate',
                        id: item.id,
                        message: formatUiText(entryText.confirmDeleteCorporate, { date: item.effectiveDate, action: formatCorporateActionLabel(item.actionType, language), symbol: item.symbol }),
                      })}
                    >
                      {t('common.delete')}
                    </button>
                  ) : null}
                </div>
              ))}
              {!eventLoading
                && ((eventType === 'trade' && tradeEvents.length === 0)
                  || (eventType === 'cash' && cashEvents.length === 0)
                  || (eventType === 'corporate' && corporateEvents.length === 0)) ? (
                    <EmptyState
                      title={entryText.noEventsTitle}
                      description={entryText.noEventsDescription}
                      className="border-0 bg-transparent px-1 py-2"
                    />
                  ) : null}
            </div>
            <div className="flex items-center justify-between text-xs text-secondary">
              <span>{formatUiText(entryText.pageIndicator, { page: eventPage, total: totalEventPages })}</span>
              <div className="flex gap-2">
                <button type="button" className="btn-secondary text-xs px-3 py-1" disabled={eventPage <= 1}
                  onClick={() => setEventPage((prev) => Math.max(1, prev - 1))}>
                  {entryText.previousPage}
                </button>
                <button type="button" className="btn-secondary text-xs px-3 py-1" disabled={eventPage >= totalEventPages}
                  onClick={() => setEventPage((prev) => Math.min(totalEventPages, prev + 1))}>
                  {entryText.nextPage}
                </button>
              </div>
            </div>
          </div>
          </div>
        </DeskPanel>
      </section>
      <ConfirmDialog
        isOpen={Boolean(pendingDelete)}
        title={entryText.deleteEventTitle}
        message={pendingDelete?.message || entryText.deleteEventDefault}
        confirmText={deleteLoading ? entryText.deletingEvent : entryText.confirmDelete}
        cancelText={t('common.cancel')}
        isDanger
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => {
          if (!deleteLoading) {
            setPendingDelete(null);
          }
        }}
      />
      <ConfirmDialog
        isOpen={Boolean(pendingAccountDelete)}
        title={text.deleteAccountTitle}
        message={
          pendingAccountDelete
            ? formatUiText(text.deleteAccountMessage, {
              name: pendingAccountDelete.accountName,
              id: pendingAccountDelete.accountId,
            })
            : ''
        }
        confirmText={accountDeleteLoading ? text.deletingAccount : text.deleteAccountConfirm}
        isDanger
        onConfirm={() => void handleConfirmAccountDelete()}
        onCancel={() => {
          if (!accountDeleteLoading) {
            setPendingAccountDelete(null);
          }
        }}
      />
    </div>
  );
};

export default PortfolioPage;
