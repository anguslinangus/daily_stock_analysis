import type React from 'react';
import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { UiLanguageProvider } from '../../../contexts/UiLanguageContext';
import { UI_LANGUAGE_STORAGE_KEY } from '../../../utils/uiLanguage';
import { StatusMark } from '../StatusMark';

const PICTOGRAPHIC = /\p{Extended_Pictographic}/u;

const renderZhTw = (node: React.ReactElement) => {
  window.localStorage.setItem(UI_LANGUAGE_STORAGE_KEY, 'zh-TW');
  return render(<UiLanguageProvider>{node}</UiLanguageProvider>);
};

afterEach(() => {
  window.localStorage.removeItem(UI_LANGUAGE_STORAGE_KEY);
});

describe('StatusMark (spec: Native status marks)', () => {
  it.each([
    ['pass', '通過', 'text-success', ['h-1.5', 'w-1.5', 'bg-success']],
    ['check', '待查', 'text-warning', ['h-1.5', 'w-1.5', 'border', 'border-warning']],
    ['fail', '不符', 'text-danger', ['h-1.5', 'w-1.5', 'rotate-45', 'bg-danger']],
  ] as const)('labelled %s mark: shape, label color and accessible text', (state, label, labelClass, shapeClasses) => {
    const { container } = renderZhTw(<StatusMark state={state} showLabel />);
    const root = container.firstElementChild as HTMLElement;
    expect(root).toHaveAttribute('data-status', state);
    expect(root).not.toHaveAttribute('aria-hidden');
    expect(root).toHaveClass('flex-none', 'whitespace-nowrap', 'text-xs', 'font-medium', labelClass);
    const shape = root.firstElementChild as HTMLElement;
    expect(shape).toHaveAttribute('aria-hidden', 'true');
    expect(shape).toHaveClass(...shapeClasses);
    expect(shape.className).not.toMatch(/rounded|shadow|bg-\w+\/\d+/);
    expect(screen.getByText(label)).toBeInTheDocument();
    expect(root.textContent).toBe(label);
    expect(PICTOGRAPHIC.test(root.textContent ?? '')).toBe(false);
  });

  it('check is an unfilled outline, pass and fail are filled; only fail is rotated', () => {
    const { container } = renderZhTw(
      <>
        <StatusMark state="pass" />
        <StatusMark state="check" />
        <StatusMark state="fail" />
      </>,
    );
    const shapes = Array.from(container.querySelectorAll('[data-status] > span[aria-hidden]'));
    expect(shapes[0].className).not.toMatch(/border|rotate/);
    expect(shapes[1].className).not.toMatch(/\bbg-/);
    expect(shapes[2]).toHaveClass('rotate-45');
  });

  it('unlabelled marks show only the shape and give screen readers a sr-only label', () => {
    const { container } = renderZhTw(<StatusMark state="check" />);
    const root = container.firstElementChild as HTMLElement;
    expect(root).toHaveAttribute('data-status', 'check');
    expect(root).not.toHaveAttribute('aria-hidden');
    expect(root.firstElementChild).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByText('待查')).toHaveClass('sr-only');
  });

  it('none shows an em dash in muted text with no shape', () => {
    const { container } = renderZhTw(<StatusMark state="none" showLabel />);
    const root = container.firstElementChild as HTMLElement;
    expect(root).toHaveAttribute('data-status', 'none');
    expect(root).toHaveClass('text-muted-text');
    expect(root.textContent).toBe('—');
    expect(root.children).toHaveLength(0);
  });
});
