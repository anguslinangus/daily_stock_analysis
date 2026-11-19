import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ReportMarkdownBody } from '../ReportMarkdownBody';

describe('ReportMarkdownBody', () => {
  it('renders a markdown `#` heading as an h2 marked data-markdown-h1 and never as an h1', () => {
    render(<ReportMarkdownBody content={'# Title\n\ntext'} testId="markdown-body" />);

    expect(document.querySelectorAll('h1')).toHaveLength(0);
    const headings = screen.getAllByRole('heading', { level: 2 });
    expect(headings).toHaveLength(1);
    expect(headings[0]).toHaveAttribute('data-markdown-h1');
    expect(headings[0]).toHaveTextContent(/^Title$/);
    expect(screen.getByTestId('markdown-body')).toHaveTextContent('text');
  });

  it('renders the historical report body without emoji (spec: Historical report body)', () => {
    render(
      <ReportMarkdownBody
        testId="markdown-body"
        content={['**📊 業績預期**: 穩定', '', '**🚨 風險警報**:', '', '- ⚠️【2026-11-14】重大風險', '', '**🟠 減碼** | 看空'].join('\n')}
      />,
    );
    const body = screen.getByTestId('markdown-body');
    expect(body.textContent).toContain('業績預期: 穩定');
    expect(body.textContent).toContain('風險警報:');
    expect(body.textContent).toContain('減碼 | 看空');
    const item = screen.getByRole('listitem');
    const firstMark = item.querySelector('[data-status]');
    expect(firstMark).toHaveAttribute('data-status', 'check');
    expect(firstMark?.firstElementChild).toHaveAttribute('aria-hidden', 'true');
    expect(firstMark?.querySelector('.sr-only')).toHaveTextContent('待查');
    expect(item.textContent?.replace(firstMark?.textContent ?? '', '')).toBe('【2026-11-14】重大風險');
    expect(body.textContent).not.toMatch(/\p{Extended_Pictographic}/u);
  });

  it('keeps emoji inside inline code', () => {
    render(<ReportMarkdownBody testId="markdown-body" content={'狀態 `✅` 原樣'} />);
    expect(screen.getByText('✅').tagName).toBe('CODE');
  });
});
