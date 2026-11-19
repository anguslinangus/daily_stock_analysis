import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { createParsedApiError, nextStepKeyFor, parseApiError, type ApiErrorCategory } from '../../../api/error';
import { formatUiText, UI_TEXT } from '../../../i18n/uiText';
import { ApiErrorAlert } from '../ApiErrorAlert';

const CATEGORIES: ApiErrorCategory[] = [
  'agent_disabled',
  'missing_params',
  'llm_not_configured',
  'model_tool_incompatible',
  'invalid_tool_call',
  'portfolio_oversell',
  'portfolio_busy',
  'upstream_llm_400',
  'upstream_timeout',
  'upstream_network',
  'local_connection_failed',
  'validation',
  'http_error',
  'unknown',
];

describe('ApiErrorAlert', () => {
  it.each(CATEGORIES)('shows next-step text for the %s category inside role="alert"', (category) => {
    const error = createParsedApiError({ title: 'Failed', message: 'Something failed', category });
    render(<ApiErrorAlert error={error} actionLabel="重試" onAction={() => {}} />);

    const key = nextStepKeyFor(error);
    expect(key).toBe(`errors.nextStep.${category}`);
    for (const language of ['zh', 'zh-TW', 'en'] as const) {
      expect(UI_TEXT[language][key], `${language} ${key}`).toBeTruthy();
    }
    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent(formatUiText(UI_TEXT.zh[key], { action: '重試' }));
    expect(alert.querySelector('[data-next-step]')?.textContent).not.toContain('{action}');
  });

  it.each(CATEGORIES)('never names a missing button for the %s category when no action is passed', (category) => {
    const error = createParsedApiError({ title: 'Failed', message: 'Something failed', category });
    render(<ApiErrorAlert error={error} />);

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    const key = nextStepKeyFor(error, { hasAction: false });
    for (const language of ['zh', 'zh-TW', 'en'] as const) {
      const text = UI_TEXT[language][key];
      expect(text, `${language} ${key}`).toBeTruthy();
      expect(text, `${language} ${key}`).not.toMatch(/\{action\}|「重[试試]」|\bRetry\b/);
    }
    const nextStep = screen.getByRole('alert').querySelector('[data-next-step]');
    expect(nextStep).toHaveTextContent(UI_TEXT.zh[key]);
    expect(nextStep?.textContent).not.toMatch(/「|\{action\}/);
  });

  it('names the actual action label in the next step', () => {
    const error = createParsedApiError({ title: 'Failed', message: 'x', category: 'unknown' });
    render(<ApiErrorAlert error={error} actionLabel="重新載入" onAction={() => {}} />);

    expect(screen.getByRole('alert').querySelector('[data-next-step]')).toHaveTextContent('「重新載入」');
  });

  it.each([
    ['a 500 with a backend detail', { response: { status: 500, data: { detail: 'mock internal error' } } }, '请求未成功完成（HTTP 500）。'],
    ['a runtime error', new Error('mock internal error'), '操作没有完成。'],
  ])('shows our own primary line for %s and keeps the raw text only in 详情', (_label, raw, primary) => {
    const error = parseApiError(raw);
    render(<ApiErrorAlert error={error} />);

    const alert = screen.getByRole('alert');
    const lines = [...alert.querySelectorAll(':scope > div p')].map((node) => node.textContent ?? '');
    expect(lines.join(' ')).toContain(primary);
    expect(lines.join(' ')).not.toContain('mock internal error');
    expect(alert.querySelector('details')).toHaveTextContent('mock internal error');
  });

  it('prefers an explicit next step', () => {
    const error = createParsedApiError({ title: 'Failed', message: 'x', category: 'unknown' });
    render(<ApiErrorAlert error={error} nextStep="Pick another period." />);

    expect(screen.getByRole('alert')).toHaveTextContent('Pick another period.');
  });

  it('calls onAction when retry is activated', () => {
    const onAction = vi.fn();
    const error = createParsedApiError({ title: 'Failed', message: 'x', category: 'upstream_timeout' });
    render(<ApiErrorAlert error={error} actionLabel="Retry" onAction={onAction} />);

    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(onAction).toHaveBeenCalledTimes(1);
  });
});
