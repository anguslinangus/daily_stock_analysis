import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { historyApi } from '../../../api/history';
import { ReportMarkdownPanel } from '../ReportMarkdownPanel';

vi.mock('../../../api/history', () => ({
  historyApi: {
    getMarkdown: vi.fn(),
  },
}));

vi.mock('../ShareImageButton', () => ({
  ShareImageButton: () => null,
}));

const RAW = '# 貴州茅台\n\n**📊 業績預期**: 穩定\n\n- ⚠️【2026-11-14】重大風險\n';

describe('ReportMarkdownPanel', () => {
  const writeText = vi.fn().mockResolvedValue(undefined);

  beforeEach(() => {
    vi.clearAllMocks();
    Object.assign(navigator, { clipboard: { writeText } });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders the cleaned body but copies the raw Markdown from the API', async () => {
    vi.mocked(historyApi.getMarkdown).mockResolvedValue(RAW);
    render(<ReportMarkdownPanel recordId={1} stockName="貴州茅台" stockCode="600519" onRequestClose={() => {}} />);

    const item = await screen.findByRole('listitem');
    expect(item.querySelector('[data-status="check"]')).not.toBeNull();
    expect(document.body.textContent).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(screen.getByText('待查')).toHaveClass('sr-only');

    fireEvent.click(screen.getByRole('button', { name: '复制 Markdown 源码' }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith(RAW));
  });

  it('shows a load failure as an EmptyState with the dismiss action and no icon tile', async () => {
    vi.mocked(historyApi.getMarkdown).mockRejectedValue(new Error('加载报告失败'));
    const onRequestClose = vi.fn();
    render(<ReportMarkdownPanel recordId={1} stockName="貴州茅台" stockCode="600519" onRequestClose={onRequestClose} />);

    const title = await screen.findByRole('heading', { name: '加载报告失败' });
    const emptyState = title.closest('[data-variant="desk"]') as HTMLElement;
    expect(emptyState).not.toBeNull();
    expect(emptyState.parentElement).toHaveAttribute('role', 'alert');
    expect(emptyState.querySelector('svg')).toBeNull();
    expect(document.body.innerHTML).not.toContain('bg-danger/10');
    fireEvent.click(emptyState.querySelector('button') as HTMLButtonElement);
    expect(onRequestClose).toHaveBeenCalledTimes(1);
  });
});
