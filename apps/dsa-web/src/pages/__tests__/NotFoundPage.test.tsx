import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { UiLanguageProvider } from '../../contexts/UiLanguageContext';
import NotFoundPage from '../NotFoundPage';

describe('NotFoundPage', () => {
  beforeEach(() => {
    localStorage.setItem('dsa.uiLanguage', 'zh-TW');
  });

  afterEach(() => {
    localStorage.removeItem('dsa.uiLanguage');
  });

  it('renders one visible zh-TW h1 and goes home from 回首頁', () => {
    render(
      <UiLanguageProvider>
        <MemoryRouter initialEntries={['/no-such-page']}>
          <Routes>
            <Route path="/" element={<div data-testid="home-page">Home</div>} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </MemoryRouter>
      </UiLanguageProvider>,
    );

    const headings = screen.getAllByRole('heading', { level: 1 });
    expect(headings).toHaveLength(1);
    expect(headings[0]).toHaveTextContent('找不到這個頁面');
    expect(headings[0]).not.toHaveClass('sr-only');
    expect(screen.getByText('網址可能打錯，或頁面已移除。')).toBeInTheDocument();
    expect(document.title).toBe('找不到頁面 - DSA');
    expect(screen.getByTestId('not-found-page').closest('[data-variant="desk"]')).not.toBeNull();

    fireEvent.click(screen.getByRole('button', { name: '回首頁' }));

    expect(screen.getByTestId('home-page')).toBeInTheDocument();
  });
});
