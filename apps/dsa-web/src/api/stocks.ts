import apiClient from './index';
import { UI_TEXT, type UiLanguage } from '../i18n/uiText';

export type ExtractItem = {
  code?: string | null;
  name?: string | null;
  confidence: string;
};

export type ExtractFromImageResponse = {
  codes: string[];
  items?: ExtractItem[];
  rawText?: string;
};

/** One daily bar of `GET /api/v1/stocks/{code}/history`, in camelCase. */
export type KLineBar = {
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number | null;
  changePercent: number | null;
};

type RawKLineBar = {
  date?: unknown;
  open?: unknown;
  high?: unknown;
  low?: unknown;
  close?: unknown;
  volume?: unknown;
  change_percent?: unknown;
};

const toFiniteOrNull = (value: unknown): number | null => (
  typeof value === 'number' && Number.isFinite(value) ? value : null
);

/** Drops bars whose date or OHLC is not usable, so the chart never plots NaN. */
const toKLineBar = (raw: RawKLineBar): KLineBar | null => {
  const open = toFiniteOrNull(raw.open);
  const high = toFiniteOrNull(raw.high);
  const low = toFiniteOrNull(raw.low);
  const close = toFiniteOrNull(raw.close);
  if (typeof raw.date !== 'string' || open === null || high === null || low === null || close === null) {
    return null;
  }
  // Some sources report a high below the open/close (or a low above it); clamp so the wick always
  // spans the body.
  return {
    date: raw.date,
    open,
    high: Math.max(open, high, low, close),
    low: Math.min(open, high, low, close),
    close,
    volume: toFiniteOrNull(raw.volume),
    changePercent: toFiniteOrNull(raw.change_percent),
  };
};

export const stocksApi = {
  /** Daily bars, oldest first. The backend only supports `period=daily`; `days` is 1–365. */
  async getHistory(code: string, days: number): Promise<KLineBar[]> {
    const response = await apiClient.get<{ data?: RawKLineBar[] }>(
      `/api/v1/stocks/${encodeURIComponent(code)}/history`,
      { params: { period: 'daily', days } },
    );
    const rows = Array.isArray(response.data?.data) ? response.data.data : [];
    return rows.map(toKLineBar).filter((bar): bar is KLineBar => bar !== null);
  },

  async extractFromImage(file: File): Promise<ExtractFromImageResponse> {
    const formData = new FormData();
    formData.append('file', file);

    const headers: { [key: string]: string | undefined } = { 'Content-Type': undefined };
    const response = await apiClient.post(
      '/api/v1/stocks/extract-from-image',
      formData,
      {
        headers,
        timeout: 60000, // Vision API can be slow; 60s
      },
    );

    const data = response.data as { codes?: string[]; items?: ExtractItem[]; raw_text?: string };
    return {
      codes: data.codes ?? [],
      items: data.items,
      rawText: data.raw_text,
    };
  },

  async parseImport(file?: File, text?: string, language: UiLanguage = 'zh'): Promise<ExtractFromImageResponse> {
    if (file) {
      const formData = new FormData();
      formData.append('file', file);
      const headers: { [key: string]: string | undefined } = { 'Content-Type': undefined };
      const response = await apiClient.post('/api/v1/stocks/parse-import', formData, { headers });
      const data = response.data as { codes?: string[]; items?: ExtractItem[] };
      return { codes: data.codes ?? [], items: data.items };
    }
    if (text) {
      const response = await apiClient.post('/api/v1/stocks/parse-import', { text });
      const data = response.data as { codes?: string[]; items?: ExtractItem[] };
      return { codes: data.codes ?? [], items: data.items };
    }
    throw new Error(UI_TEXT[language]['stockInput.importInputRequired']);
  },
};
