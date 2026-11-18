import type React from 'react';
import { useState } from 'react';
import { useUiLanguage } from '../../contexts/UiLanguageContext';
import { stripLeadingEmoji } from '../../utils/reportDesk';
import { DeskPanel, TemplateFigures } from './DeskPanel';

type RiskCatalystPanelProps = {
  risks: string[];
  catalysts: string[];
  className?: string;
};

const VISIBLE_LIMIT = 8;

/** Risks (−, down colour) then catalysts (+, up colour); more than 8 lines fold behind 顯示全部. */
export const RiskCatalystPanel: React.FC<RiskCatalystPanelProps> = ({ risks, catalysts, className }) => {
  const { t } = useUiLanguage();
  const [expanded, setExpanded] = useState(false);
  const lines = [
    ...risks.map((text) => ({ kind: 'risk' as const, text: stripLeadingEmoji(text) })),
    ...catalysts.map((text) => ({ kind: 'catalyst' as const, text: stripLeadingEmoji(text) })),
  ];
  const visible = expanded ? lines : lines.slice(0, VISIBLE_LIMIT);

  return (
    <DeskPanel
      title={<TemplateFigures template={t('report.riskCatalyst.title')} params={{ risks: risks.length, catalysts: catalysts.length }} />}
      className={className}
      data-testid="risk-catalyst-panel"
    >
      {lines.length > 0 ? (
        <ul>
          {visible.map((line, index) => (
            <li
              key={`${line.kind}-${index}`}
              data-line={line.kind}
              className="grid grid-cols-[auto_minmax(0,1fr)] gap-2 border-t border-border px-4 py-[7px] text-[12.5px] leading-relaxed text-secondary-text"
            >
              <span
                aria-hidden="true"
                className={line.kind === 'risk' ? 'min-w-3 text-[hsl(var(--market-down))]' : 'min-w-3 text-[hsl(var(--market-up))]'}
              >
                {line.kind === 'risk' ? '−' : '+'}
              </span>
              <span className="sr-only">{line.kind === 'risk' ? t('report.riskCatalyst.risk') : t('report.riskCatalyst.catalyst')}</span>
              <span className="min-w-0 break-words">{line.text}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="border-t border-border px-4 py-3 text-xs text-muted-text">{t('report.riskCatalyst.empty')}</p>
      )}
      {!expanded && lines.length > VISIBLE_LIMIT ? (
        <button
          type="button"
          onClick={() => setExpanded(true)}
          className="block min-h-10 w-full border-t border-border px-4 text-left text-xs text-secondary-text transition-colors hover:text-foreground"
        >
          {t('report.riskCatalyst.showAll')}
        </button>
      ) : null}
    </DeskPanel>
  );
};
