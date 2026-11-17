import type React from 'react';
import type { ReportLanguage, ReportStrategy as ReportStrategyType } from '../../types/analysis';
import { Card } from '../common';
import { DashboardPanelHeader } from '../dashboard';
import { getReportText, resolveReportTextLanguage } from '../../utils/reportLanguage';
import { useUiLanguage } from '../../contexts/UiLanguageContext';

interface ReportStrategyProps {
  strategy?: ReportStrategyType;
  language?: ReportLanguage;
}

interface StrategyItemProps {
  label: string;
  value?: string;
  /** Stop-loss is the only level flagged with a status colour (danger) on its label. */
  isStop?: boolean;
}

const StrategyItem: React.FC<StrategyItemProps> = ({
  label,
  value,
  isStop = false,
}) => (
  <div className="home-subpanel home-strategy-card p-3">
    <div className="flex flex-col">
      <span className={`home-strategy-label mb-0.5 text-xs${isStop ? ' home-strategy-label-stop' : ''}`}>{label}</span>
      <span className="home-strategy-value text-lg font-bold font-mono" style={!value ? { color: 'var(--text-muted-text)' } : undefined}>
        {value || '—'}
      </span>
    </div>
  </div>
);

/**
 * 策略点位区组件 - 终端风格
 */
export const ReportStrategy: React.FC<ReportStrategyProps> = ({ strategy, language = 'zh' }) => {
  const { language: uiLanguage } = useUiLanguage();
  if (!strategy) {
    return null;
  }

  const text = getReportText(resolveReportTextLanguage(uiLanguage, language));

  const strategyItems = [
    {
      label: text.idealBuy,
      value: strategy.idealBuy,
    },
    {
      label: text.secondaryBuy,
      value: strategy.secondaryBuy,
    },
    {
      label: text.stopLoss,
      value: strategy.stopLoss,
      isStop: true,
    },
    {
      label: text.takeProfit,
      value: strategy.takeProfit,
    },
  ];

  return (
    <Card variant="bordered" padding="md" className="home-panel-card">
      <DashboardPanelHeader
        eyebrow={text.strategyPoints}
        title={text.sniperLevels}
        className="mb-3"
      />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {strategyItems.map((item) => (
          <StrategyItem key={item.label} {...item} />
        ))}
      </div>
    </Card>
  );
};
