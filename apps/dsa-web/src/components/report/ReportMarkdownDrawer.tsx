import type React from 'react';
import { Component, lazy, Suspense, useCallback, useMemo, useState } from 'react';
import type { ReportLanguage } from '../../types/analysis';
import { getReportText, resolveReportTextLanguage } from '../../utils/reportLanguage';
import { useUiLanguage } from '../../contexts/UiLanguageContext';
import { Drawer } from '../common/Drawer';
import { EmptyState } from '../common/EmptyState';

interface ReportMarkdownDrawerProps {
  recordId: number;
  stockName: string;
  stockCode: string;
  onClose: () => void;
  reportLanguage?: ReportLanguage;
}

interface ReportMarkdownDrawerErrorBoundaryProps {
  resetKey: number;
  fallback: React.ReactNode;
  children: React.ReactNode;
}

interface ReportMarkdownDrawerErrorBoundaryState {
  hasError: boolean;
}

class ReportMarkdownDrawerErrorBoundary extends Component<
  ReportMarkdownDrawerErrorBoundaryProps,
  ReportMarkdownDrawerErrorBoundaryState
> {
  state: ReportMarkdownDrawerErrorBoundaryState = {
    hasError: false,
  };

  static getDerivedStateFromError(): ReportMarkdownDrawerErrorBoundaryState {
    return { hasError: true };
  }

  componentDidUpdate(prevProps: ReportMarkdownDrawerErrorBoundaryProps) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false });
    }
  }

  componentDidCatch(error: unknown) {
    console.error('Report markdown drawer failed:', error);
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }

    return this.props.children;
  }
}

const ReportMarkdownLoadingState: React.FC<{ message: string }> = ({ message }) => (
  <div className="flex h-64 flex-col items-center justify-center">
    <div className="home-spinner h-10 w-10 animate-spin border-[3px]" />
    <p className="mt-4 text-sm text-secondary-text">{message}</p>
  </div>
);

const ReportMarkdownChunkErrorState: React.FC<{
  message: string;
  dismissText: string;
  onRequestClose: () => void;
}> = ({ message, dismissText, onRequestClose }) => (
  <div role="alert">
    <EmptyState
      title={message}
      action={(
        <button
          type="button"
          onClick={onRequestClose}
          className="home-surface-button rounded-[var(--radius)] px-4 py-2 text-sm text-secondary-text hover:text-foreground"
        >
          {dismissText}
        </button>
      )}
    />
  </div>
);

export const ReportMarkdownDrawer: React.FC<ReportMarkdownDrawerProps> = ({
  recordId,
  stockName,
  stockCode,
  onClose,
  reportLanguage = 'zh',
}) => {
  const [isOpen, setIsOpen] = useState(true);
  const { language: uiLanguage } = useUiLanguage();
  const text = getReportText(resolveReportTextLanguage(uiLanguage, reportLanguage));
  const LazyReportMarkdownPanel = useMemo(
    () => lazy(() => import('./ReportMarkdownPanel').then((m) => ({ default: m.ReportMarkdownPanel }))),
    [],
  );

  const handleClose = useCallback(() => {
    setIsOpen(false);
    setTimeout(onClose, 300);
  }, [onClose]);

  return (
    <Drawer
      isOpen={isOpen}
      onClose={handleClose}
      width="max-w-3xl"
      zIndex={100}
      backdropClassName="bg-background/80"
    >
      <ReportMarkdownDrawerErrorBoundary
        resetKey={recordId}
        fallback={(
          <ReportMarkdownChunkErrorState
            message={text.loadReportFailed}
            dismissText={text.dismiss}
            onRequestClose={handleClose}
          />
        )}
      >
        <Suspense fallback={<ReportMarkdownLoadingState message={text.loadingReport} />}>
          <LazyReportMarkdownPanel
            recordId={recordId}
            stockName={stockName}
            stockCode={stockCode}
            reportLanguage={reportLanguage}
            onRequestClose={handleClose}
          />
        </Suspense>
      </ReportMarkdownDrawerErrorBoundary>
    </Drawer>
  );
};
