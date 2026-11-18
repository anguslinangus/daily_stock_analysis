import React from 'react';
import type { AnalysisResult, AnalysisReport } from '../../types/analysis';
import { MarketReviewReportView } from './MarketReviewReportView';
import { normalizeReportLanguage } from '../../utils/reportLanguage';

interface ReportSummaryProps {
  data: AnalysisResult | AnalysisReport;
  onOpenRunFlow?: (recordId: number) => void;
}

/**
 * History report view for market review records. Stock reports render in the night desk
 * (`HomeReportCenter` and the right-column panels), so this view only handles market reviews.
 */
export const ReportSummary: React.FC<ReportSummaryProps> = ({ data, onOpenRunFlow }) => {
  const report: AnalysisReport = 'report' in data ? data.report : data;
  if (report.meta.reportType !== 'market_review') {
    return null;
  }
  return (
    <MarketReviewReportView
      report={report}
      recordId={report.meta.id}
      reportLanguage={normalizeReportLanguage(report.meta.reportLanguage)}
      onOpenRunFlow={onOpenRunFlow}
    />
  );
};
