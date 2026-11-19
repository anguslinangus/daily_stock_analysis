import type React from 'react';
import { useUiLanguage } from '../../contexts/UiLanguageContext';
import type { CurrencyContext, ReportLanguage, ReportStrategy } from '../../types/analysis';
import { cn } from '../../utils/cn';
import { buildKeyLevels, stripLabelPrefix, type KeyLevelKind } from '../../utils/reportDesk';
import { formatPrice } from '../../utils/reportFigures';
import { formatEquivalent, needsEquivalent } from '../../utils/currencyFormat';
import { getReportText, resolveReportTextLanguage } from '../../utils/reportLanguage';
import { DeskPanel } from './DeskPanel';

type KeyLevelsPanelProps = {
  strategy?: ReportStrategy;
  currentPrice?: number | null;
  suggestedPosition?: string | null;
  reportLanguage?: ReportLanguage;
  /** Native → base rate; when the currencies differ each priced row shows `≈ $2.56` beneath it. */
  currencyContext?: CurrencyContext | null;
};

const VALUE_COLOR: Partial<Record<KeyLevelKind, string>> = {
  takeProfit: 'text-[hsl(var(--market-up))]',
  stopLoss: 'text-[hsl(var(--market-down))]',
};

/** Strategy levels and the current price, high to low, each with its distance from the current price. */
export const KeyLevelsPanel: React.FC<KeyLevelsPanelProps> = ({ strategy, currentPrice, suggestedPosition, reportLanguage = 'zh', currencyContext }) => {
  const { t, language } = useUiLanguage();
  const text = getReportText(resolveReportTextLanguage(language, reportLanguage));
  const rows = buildKeyLevels(strategy, currentPrice);
  const hasLevels = rows.some((row) => row.kind !== 'current');
  const showEquivalent = Boolean(currencyContext) && needsEquivalent(currencyContext?.nativeCurrency, currencyContext?.baseCurrency);
  const labels: Record<KeyLevelKind, string> = {
    takeProfit: text.takeProfit,
    idealBuy: text.idealBuy,
    current: t('report.levels.current'),
    secondaryBuy: text.secondaryBuy,
    stopLoss: text.stopLoss,
  };

  return (
    <DeskPanel title={t('report.levels.title')} data-testid="key-levels-panel">
      {hasLevels ? (
        <table className="w-full border-collapse text-[13px]">
          <tbody>
            {rows.map((row) => (
              <tr
                key={row.kind}
                data-level={row.kind}
                className={cn(row.kind === 'current' && 'bg-hover')}
              >
                <td
                  className={cn(
                    'border-t border-border px-4 py-[7px] align-top text-foreground',
                    row.kind === 'current' && 'shadow-[inset_1px_0_0_hsl(var(--primary))]',
                  )}
                >
                  {labels[row.kind]}
                  {row.note ? <small className="block text-[11.5px] leading-snug text-muted-text">{row.note}</small> : null}
                </td>
                <td className="border-t border-border px-4 py-[7px] text-right align-top">
                  <span className={cn('block font-mono text-foreground', VALUE_COLOR[row.kind])} data-figure="">
                    {row.value === null ? '—' : formatPrice(row.value)}
                  </span>
                  {showEquivalent && currencyContext && row.value !== null ? (
                    <span className="block font-mono text-xs text-secondary-text" data-equivalent="" data-figure="">
                      {formatEquivalent({
                        nativeAmount: row.value,
                        rate: currencyContext.rate,
                        fxStatus: currencyContext.fxStatus,
                        baseCurrency: currencyContext.baseCurrency,
                        language,
                      })}
                    </span>
                  ) : null}
                  <span className="block font-mono text-xs text-muted-text" data-figure="">{row.distance}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="border-t border-border px-4 py-3 text-xs text-muted-text">{t('report.levels.empty')}</p>
      )}
      {suggestedPosition ? (
        <p className="border-t border-border px-4 py-3 text-xs text-muted-text">
          {t('report.levels.position')} <span className="text-foreground">{stripLabelPrefix(suggestedPosition)}</span>
        </p>
      ) : null}
    </DeskPanel>
  );
};
