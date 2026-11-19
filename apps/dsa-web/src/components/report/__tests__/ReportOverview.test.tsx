import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ReportOverview } from '../ReportOverview';

const baseMeta = {
  queryId: 'q-1',
  stockCode: '600519',
  stockName: '贵州茅台',
  reportType: 'detailed' as const,
  reportLanguage: 'zh' as const,
  createdAt: '2026-03-21T08:00:00Z',
};

const baseSummary = {
  analysisSummary: '趋势维持强势',
  operationAdvice: '继续观察买点',
  trendPrediction: '短线震荡偏强',
  sentimentScore: 78,
};

describe('ReportOverview', () => {
  it('renders related boards with leading and lagging markers', () => {
    render(
      <ReportOverview
        meta={baseMeta}
        summary={baseSummary}
        details={{
          belongBoards: [
            { name: ' 白酒 ', type: '行业' },
            { name: '消费', type: '概念' },
            { name: '新能源' },
          ],
          sectorRankings: {
            top: [{ name: '白酒', changePct: 2.31 }],
            bottom: [{ name: '新能源', changePct: -1.2 }],
          },
          conceptRankings: {
            top: [{ name: '消费', changePct: 4.56 }],
            bottom: [],
          },
        }}
      />,
    );

    expect(screen.getByText('关联板块')).toBeInTheDocument();
    expect(screen.getByText('白酒')).toBeInTheDocument();
    expect(screen.getAllByText('领涨')).toHaveLength(2);
    expect(screen.getByText('+2.31%')).toBeInTheDocument();
    expect(screen.getByText('+4.56%')).toBeInTheDocument();
    expect(screen.getByText('领跌')).toBeInTheDocument();
    expect(screen.getByText('−1.20%')).toBeInTheDocument();
    expect(screen.queryByText('中性')).not.toBeInTheDocument();
  });

  it('does not apply industry ranking to a concept board with the same name', () => {
    render(
      <ReportOverview
        meta={baseMeta}
        summary={baseSummary}
        details={{
          belongBoards: [{ name: '白酒', type: '概念' }],
          sectorRankings: {
            top: [{ name: '白酒', changePct: 2.31 }],
            bottom: [],
          },
          conceptRankings: {
            top: [],
            bottom: [{ name: '白酒', changePct: -3.2 }],
          },
        }}
      />,
    );

    expect(screen.getByText('白酒')).toBeInTheDocument();
    expect(screen.getByText('关联板块')).toBeInTheDocument();
    expect(screen.getByText('领跌')).toBeInTheDocument();
    expect(screen.getByText('−3.20%')).toBeInTheDocument();
    expect(screen.queryByText('+2.31%')).not.toBeInTheDocument();
  });

  it('renders untyped boards in a single related-board row with ranking matches', () => {
    const conceptRankingBoard = '榜单样例甲';
    const fallbackConceptBoard = '未标注板块';
    const sectorRankingBoard = '榜单样例乙';

    render(
      <ReportOverview
        meta={baseMeta}
        summary={baseSummary}
        details={{
          belongBoards: [
            { name: conceptRankingBoard },
            { name: fallbackConceptBoard },
            { name: sectorRankingBoard },
          ],
          sectorRankings: {
            top: [{ name: sectorRankingBoard, changePct: 1.11 }],
            bottom: [],
          },
          conceptRankings: {
            top: [{ name: conceptRankingBoard, changePct: 3.21 }],
            bottom: [],
          },
        }}
      />,
    );

    const relatedBoardsRegion = screen.getByRole('region', { name: '关联板块' });

    expect(within(relatedBoardsRegion).getByText(sectorRankingBoard)).toBeInTheDocument();
    expect(within(relatedBoardsRegion).getByText(conceptRankingBoard)).toBeInTheDocument();
    expect(within(relatedBoardsRegion).getByText(fallbackConceptBoard)).toBeInTheDocument();
    expect(within(relatedBoardsRegion).getByText('+3.21%')).toBeInTheDocument();
  });

  it('places related boards below action advice in one horizontal row', () => {
    const { container } = render(
      <ReportOverview
        meta={baseMeta}
        summary={baseSummary}
        details={{
          belongBoards: [
            { name: '白酒', type: '行业' },
            { name: '消费', type: '概念' },
            { name: '高端制造' },
            { name: '沪股通' },
          ],
        }}
      />,
    );

    const actionAdviceTitle = screen.getByText('操作建议');
    const relatedBoardsRegion = screen.getByRole('region', { name: '关联板块' });
    const boardLists = container.querySelectorAll('.home-related-board-list');

    expect(actionAdviceTitle.compareDocumentPosition(relatedBoardsRegion) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByText('关联板块')).toBeInTheDocument();
    expect(screen.getByText('沪股通')).toBeInTheDocument();
    expect(boardLists[0]).toHaveClass(
      'flex-nowrap',
      'overflow-x-auto',
      'w-full',
      'min-w-0',
      'max-w-full',
      'touch-pan-x',
    );
  });

  it('shows board list when rankings are unavailable', () => {
    render(
      <ReportOverview
        meta={baseMeta}
        summary={baseSummary}
        details={{
          belongBoards: [{ name: '半导体', type: '行业' }],
        }}
      />,
    );

    expect(screen.getByText('关联板块')).toBeInTheDocument();
    expect(screen.getByText('半导体')).toBeInTheDocument();
    expect(screen.queryByText('中性')).not.toBeInTheDocument();
    expect(screen.queryByText('领涨')).not.toBeInTheDocument();
    expect(screen.queryByText('领跌')).not.toBeInTheDocument();
  });

  it('shows only the board when a matching ranking has no change percent', () => {
    render(
      <ReportOverview
        meta={baseMeta}
        summary={baseSummary}
        details={{
          belongBoards: [{ name: '白酒', type: '行业' }],
          sectorRankings: {
            top: [{ name: '白酒' }],
            bottom: [],
          },
        }}
      />,
    );

    expect(screen.getByText('关联板块')).toBeInTheDocument();
    expect(screen.getByText('白酒')).toBeInTheDocument();
    expect(screen.queryByText('行业')).not.toBeInTheDocument();
    expect(screen.queryByText('领涨')).not.toBeInTheDocument();
    expect(screen.queryByText('领跌')).not.toBeInTheDocument();
  });

  it('hides related boards section when no boards are available', () => {
    render(<ReportOverview meta={baseMeta} summary={baseSummary} details={{ belongBoards: [] }} />);

    expect(screen.queryByText('板块联动')).not.toBeInTheDocument();
  });

  it('fails open on malformed ranking payloads', () => {
    render(
      <ReportOverview
        meta={baseMeta}
        summary={baseSummary}
        details={{
          belongBoards: [{ name: ' 白酒 ' }],
          sectorRankings: {
            top: {} as unknown as never[],
            bottom: [{ name: '白酒', changePct: '-2.5%' as unknown as number }],
          },
        }}
      />,
    );

    expect(screen.getByText('关联板块')).toBeInTheDocument();
    expect(screen.getByText('白酒')).toBeInTheDocument();
    expect(screen.getByText('领跌')).toBeInTheDocument();
    expect(screen.getByText('−2.50%')).toBeInTheDocument();
  });


  it('has no hover treatment: none of its panels are interactive', () => {
    render(
      <ReportOverview
        meta={baseMeta}
        summary={baseSummary}
        details={{ belongBoards: [{ name: '白酒', type: '行业' }] }}
      />,
    );
    expect(document.querySelectorAll('.card-hover-border')).toHaveLength(0);
    expect(document.body.innerHTML).not.toMatch(/shadow-|translate/);
  });

  describe('verdict cells (spec: Verdict cells for operation advice and trend prediction)', () => {
    const renderVerdict = (summary: Partial<typeof baseSummary> & { action?: 'reduce' | 'watch' | null; actionLabel?: string | null }) => render(
      <ReportOverview meta={baseMeta} summary={{ ...baseSummary, ...summary }} />,
    );

    it('shows the action word in the status color from getDecisionActionTone and the trend in foreground', () => {
      renderVerdict({ action: 'reduce', actionLabel: '減碼', operationAdvice: '減碼', trendPrediction: '看空' });
      const panel = screen.getByTestId('report-verdict-cells');
      // reduce → danger in getDecisionActionTone, so the reduce word is --destructive (text-danger).
      expect(within(panel).getByText('減碼')).toHaveClass('text-base', 'font-semibold', 'text-danger');
      expect(within(panel).getByText('看空')).toHaveClass('text-base', 'font-semibold', 'text-foreground');
      expect(within(panel).getByText('操作建议')).toHaveClass('text-xs', 'text-secondary-text');
      expect(within(panel).getByText('操作建议').className).not.toMatch(/uppercase|tracking/);
      expect(panel.querySelector('svg')).toBeNull();
      expect(panel.innerHTML).not.toMatch(/bg-[a-z-]+\/\d+|hover:/);
      expect(within(panel).getAllByRole('definition')).toHaveLength(2);
    });

    it('uses the warning color for a watch action and puts longer advice on a second line', () => {
      renderVerdict({ action: 'watch', actionLabel: '觀望', operationAdvice: '觀望，等待回測 MA20 確認' });
      const panel = screen.getByTestId('report-verdict-cells');
      expect(within(panel).getByText('觀望')).toHaveClass('text-warning');
      const detail = within(panel).getByText('觀望，等待回測 MA20 確認');
      expect(detail).toHaveClass('text-sm', 'text-secondary-text');
      expect(detail.previousElementSibling).toHaveTextContent('觀望');
    });

    it('falls back to the no-advice and no-prediction text in muted color', () => {
      renderVerdict({ operationAdvice: '', trendPrediction: '' });
      expect(screen.getByText('暂无建议')).toHaveClass('text-muted-text');
      expect(screen.getByText('暂无预测')).toHaveClass('text-muted-text');
    });

    it('stacks below 768px and sits side by side with a vertical rule from md', () => {
      renderVerdict({});
      const panel = screen.getByTestId('report-verdict-cells');
      expect(panel).toHaveClass('border', 'border-border', 'bg-card');
      expect(panel.querySelector('dl')).toHaveClass('grid-cols-1', 'md:grid-cols-2');
      const cells = panel.querySelectorAll('dl > div');
      expect(cells[1]).toHaveClass('border-t', 'md:border-t-0', 'md:border-l');
    });
  });
});
