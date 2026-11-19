import type React from 'react';
import type {
  ReportDetails as ReportDetailsType,
  ReportMeta,
  ReportSummary as ReportSummaryType,
} from '../../types/analysis';
import { Badge, Card } from '../common';
import { cn } from '../../utils/cn';
import { getDecisionActionTone, type DecisionActionTone } from '../../utils/decisionAction';
import { getReportText, normalizeReportLanguage, resolveReportTextLanguage } from '../../utils/reportLanguage';
import { useUiLanguage } from '../../contexts/UiLanguageContext';
import { formatSignedFigure } from '../../utils/signedNumber';

interface ReportOverviewProps {
  meta: ReportMeta;
  summary: ReportSummaryType;
  details?: ReportDetailsType;
}

type BoardStatus = 'leading' | 'lagging';

// Color goes on the action word only; the trend and the labels stay neutral.
const ACTION_TONE_CLASS: Record<DecisionActionTone, string> = {
  success: 'text-success',
  warning: 'text-warning',
  danger: 'text-danger',
  default: 'text-foreground',
};

type BoardSignal = {
  status: BoardStatus;
  changePct?: number;
};

type BoardSignalMaps = {
  sectors: Map<string, BoardSignal>;
  concepts: Map<string, BoardSignal>;
};

type PreparedBoard = {
  key: string;
  name: string;
  signal?: BoardSignal;
};

const normalizeBoardName = (value?: string): string =>
  (value || '').trim().replace(/\s+/g, ' ');

const normalizeBoardType = (value?: string): 'sector' | 'concept' | null => {
  const normalized = (value || '').trim().toLowerCase();
  if (!normalized) {
    return null;
  }
  // zh-match: backend sector type keywords
  if (['行业', '行业板块', 'industry', 'sector'].includes(normalized)) {
    return 'sector';
  }
  // zh-match: backend sector type keywords
  if (['概念', '概念板块', '题材', 'concept', 'theme'].includes(normalized)) {
    return 'concept';
  }
  return null;
};

const coerceFiniteNumber = (value: unknown): number | undefined => {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : undefined;
  }
  if (typeof value === 'string') {
    const trimmed = value.trim().replace(/%$/, '');
    if (!trimmed) {
      return undefined;
    }
    const parsed = Number(trimmed);
    return Number.isFinite(parsed) ? parsed : undefined;
  }
  return undefined;
};

const buildRankingSignalMap = (rankings?: ReportDetailsType['sectorRankings']): Map<string, BoardSignal> => {
  const signalMap = new Map<string, BoardSignal>();
  const topBoards = Array.isArray(rankings?.top) ? rankings.top : [];
  const bottomBoards = Array.isArray(rankings?.bottom) ? rankings.bottom : [];

  topBoards.forEach((item) => {
    const normalizedName = normalizeBoardName(item?.name);
    const changePct = coerceFiniteNumber(item?.changePct);
    if (!normalizedName || changePct === undefined) {
      return;
    }
    signalMap.set(normalizedName, {
      status: 'leading',
      changePct,
    });
  });

  bottomBoards.forEach((item) => {
    const normalizedName = normalizeBoardName(item?.name);
    const changePct = coerceFiniteNumber(item?.changePct);
    if (!normalizedName || changePct === undefined) {
      return;
    }
    signalMap.set(normalizedName, {
      status: 'lagging',
      changePct,
    });
  });

  return signalMap;
};

const buildBoardSignalMaps = (details?: ReportDetailsType): BoardSignalMaps => ({
  sectors: buildRankingSignalMap(details?.sectorRankings),
  concepts: buildRankingSignalMap(details?.conceptRankings),
});

const resolveBoardSignal = (
  board: { name?: string; type?: string },
  signalMaps: BoardSignalMaps,
): BoardSignal | undefined => {
  const boardName = normalizeBoardName(board.name);
  if (!boardName) {
    return undefined;
  }
  const boardType = normalizeBoardType(board.type);
  if (boardType === 'sector') {
    return signalMaps.sectors.get(boardName);
  }
  if (boardType === 'concept') {
    return signalMaps.concepts.get(boardName);
  }
  const sectorSignal = signalMaps.sectors.get(boardName);
  const conceptSignal = signalMaps.concepts.get(boardName);
  if (sectorSignal && !conceptSignal) {
    return sectorSignal;
  }
  if (conceptSignal && !sectorSignal) {
    return conceptSignal;
  }
  return undefined;
};

const buildPreparedRelatedBoards = (
  boards: ReportDetailsType['belongBoards'],
  signalMaps: BoardSignalMaps,
): PreparedBoard[] => {
  if (!Array.isArray(boards)) {
    return [];
  }

  return boards.reduce<PreparedBoard[]>((preparedBoards, board, index) => {
    const boardName = normalizeBoardName(board?.name);
    if (!boardName) {
      return preparedBoards;
    }
    preparedBoards.push({
      key: `${boardName}-${board?.code || index}`,
      name: boardName,
      signal: resolveBoardSignal(board, signalMaps),
    });
    return preparedBoards;
  }, []);
};

/**
 * 报告分页「报告」的主体：操作建议、趋势预测与关联板块。
 * Night desk 首页的报价、评分与时段分别在报价列、右栏评分条与顶栏时钟显示。
 */
export const ReportOverview: React.FC<ReportOverviewProps> = ({
  meta,
  summary,
  details,
}) => {
  const { language: uiLanguage } = useUiLanguage();
  const reportLanguage = normalizeReportLanguage(meta.reportLanguage);
  const reportTextLanguage = resolveReportTextLanguage(uiLanguage, reportLanguage);
  const text = getReportText(reportTextLanguage);
  const relatedBoards = (Array.isArray(details?.belongBoards) ? details.belongBoards : [])
    .filter((board) => normalizeBoardName(board?.name).length > 0);
  const boardSignals = buildBoardSignalMaps(details);
  const preparedRelatedBoards = buildPreparedRelatedBoards(relatedBoards, boardSignals);

  const getPriceChangeStyle = (changePct: number | undefined): React.CSSProperties | undefined => {
    if (changePct === undefined || changePct === null) {
      return undefined;
    }

    if (changePct > 0) {
      return { color: 'hsl(var(--market-up))' };
    }

    if (changePct < 0) {
      return { color: 'hsl(var(--market-down))' };
    }

    return undefined;
  };

  const formatChangePct = (changePct: number | undefined): string => {
    return formatSignedFigure(changePct, 2, { suffix: '%' });
  };

  const getBoardStatusLabel = (status: BoardStatus): string => {
    if (status === 'leading') {
      return text.leadingBoard;
    }
    return text.laggingBoard;
  };

  const getBoardStatusVariant = (status: BoardStatus): 'success' | 'danger' => {
    if (status === 'leading') {
      return 'success';
    }
    return 'danger';
  };

  const renderBoardChip = (board: PreparedBoard) => (
    <div
      key={board.key}
      className="inline-flex shrink-0 items-center gap-2 text-sm"
    >
      <span className="inline-flex items-center gap-1 rounded-[2px] border border-border bg-hover text-secondary-text px-2 py-0.5 text-xs font-medium">
        {board.name}
      </span>
      {board.signal && (
        <Badge
          variant={getBoardStatusVariant(board.signal.status)}
          className="home-board-status-badge shadow-none"
        >
          {getBoardStatusLabel(board.signal.status)}
        </Badge>
      )}
      {board.signal && board.signal.changePct !== undefined && board.signal.changePct !== null && (
        <span
          className="text-xs font-mono"
          style={getPriceChangeStyle(board.signal.changePct)}
        >
          {formatChangePct(board.signal.changePct)}
        </span>
      )}
    </div>
  );

  const operationAdvice = summary.operationAdvice?.trim() || '';
  const actionWord = summary.actionLabel?.trim() || operationAdvice;
  const adviceDetail = operationAdvice && operationAdvice !== actionWord ? operationAdvice : '';
  const actionTone = getDecisionActionTone(summary.action, summary.actionLabel, summary.operationAdvice);
  const trendPrediction = summary.trendPrediction?.trim() || '';

  const insightBlocks = (
    <>
    <section
      aria-label={`${text.actionAdvice} / ${text.trendPrediction}`}
      data-testid="report-verdict-cells"
      className="rounded-[var(--radius)] border border-border bg-card"
    >
      <dl className="grid grid-cols-1 md:grid-cols-2">
        <div className="min-w-0 px-4 py-3">
          <dt className="text-xs text-secondary-text">{text.actionAdvice}</dt>
          {actionWord ? (
            <dd data-verdict="action" className={cn('mt-1 text-base font-semibold leading-6', ACTION_TONE_CLASS[actionTone])}>
              {actionWord}
            </dd>
          ) : (
            <dd className="mt-1 text-sm leading-6 text-muted-text">{text.noAdvice}</dd>
          )}
          {adviceDetail ? (
            <dd className="mt-0.5 text-sm leading-6 text-secondary-text">{adviceDetail}</dd>
          ) : null}
        </div>
        <div className="min-w-0 border-t border-border px-4 py-3 md:border-l md:border-t-0">
          <dt className="text-xs text-secondary-text">{text.trendPrediction}</dt>
          {trendPrediction ? (
            <dd data-verdict="trend" className="mt-1 text-base font-semibold leading-6 text-foreground">{trendPrediction}</dd>
          ) : (
            <dd className="mt-1 text-sm leading-6 text-muted-text">{text.noPrediction}</dd>
          )}
        </div>
      </dl>
    </section>

    {preparedRelatedBoards.length > 0 && (
      <Card padding="sm" className="home-panel-card min-w-0 max-w-full text-left">
        <section aria-label={text.relatedBoards} className="min-w-0 max-w-full">
          <div className="mb-3 flex min-w-0 items-baseline gap-2">
            <span className="text-xs text-secondary-text">{text.boardLinkage}</span>
            <h3 className="mt-0.5 text-base font-semibold text-foreground">{text.relatedBoards}</h3>
          </div>

          <div className="home-related-board-list flex min-h-6 w-full min-w-0 max-w-full flex-nowrap items-center gap-2 overflow-x-auto overscroll-x-contain touch-pan-x pb-1">
            {preparedRelatedBoards.map(renderBoardChip)}
          </div>
        </section>
      </Card>
    )}
    </>
  );

  return <div className="space-y-4">{insightBlocks}</div>;
};
