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
});
