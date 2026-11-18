import type React from 'react';
import { useUiLanguage } from '../../contexts/UiLanguageContext';
import { countFilledSegments } from '../../utils/reportDesk';
import { cn } from '../../utils/cn';
import { DeskPanel } from './DeskPanel';

type ScoreSegmentBarProps = {
  score: number;
  actionLabel?: string;
  sentimentLabel?: string;
};

const SEGMENTS = 20;

/** The 20-segment score bar alone (filled --foreground, empty --hover), hidden from assistive technology. */
export const ScoreSegments: React.FC<{ score: number; className?: string }> = ({ score, className }) => {
  const filled = countFilledSegments(score);
  return (
    <div className={cn('grid grid-cols-[repeat(20,minmax(0,1fr))] gap-0.5', className)} aria-hidden="true">
      {Array.from({ length: SEGMENTS }, (_, index) => (
        <i
          key={index}
          data-segment={index < filled ? 'filled' : 'empty'}
          className={index < filled ? 'h-1.5 bg-foreground' : 'h-1.5 bg-hover'}
        />
      ))}
    </div>
  );
};

/** Sentiment score as a 30px mono figure over a 20-segment bar; each segment is 5 points. */
export const ScoreSegmentBar: React.FC<ScoreSegmentBarProps> = ({ score, actionLabel, sentimentLabel }) => {
  const { t } = useUiLanguage();
  const shown = Number.isFinite(score) ? Math.round(Math.min(100, Math.max(0, score))) : null;
  const labels = [actionLabel, sentimentLabel].filter((label): label is string => Boolean(label && label.trim()));

  return (
    <DeskPanel title={t('report.score.title')} data-testid="score-panel">
      <div className="px-4 pb-4">
        <div className="flex items-baseline justify-between gap-3">
          <span className="font-mono text-[30px] font-medium leading-none text-foreground" data-figure="" data-testid="score-value">
            {shown ?? '—'}
            <span className="text-sm font-normal text-muted-text"> /100</span>
          </span>
          {labels.length > 0 ? (
            <span className="min-w-0 truncate text-[13px] text-secondary-text">{labels.join('・')}</span>
          ) : null}
        </div>
        <ScoreSegments score={score} className="mt-2.5" />
        <div className="mt-1 flex justify-between font-mono text-[11px] text-muted-text" aria-hidden="true">
          <span data-figure="">0</span>
          <span data-figure="">50</span>
          <span data-figure="">100</span>
        </div>
      </div>
    </DeskPanel>
  );
};
