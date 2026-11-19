import axios from 'axios';
import { formatUiText, UI_TEXT, type UiLanguage, type UiTextKey } from '../i18n/uiText';

// ParsedApiError 一律以 zh（簡體）文案儲存；顯示時由 localizeParsedApiError 依介面語言換字。
const ZH = UI_TEXT.zh;

// zh-match: backend detail when the analysis request lacks stock_code / stock_codes
const MISSING_STOCK_CODE_MARKERS = ['必须提供 stock_code 或 stock_codes', 'missing', 'required'];

// zh-match: backend detail when the built-in screening engine fails to initialize
const SCREENING_INIT_FAILURE_MARKERS = ['内建选股引擎初始化失败', '选股功能初始化失败'];

export type ApiErrorCategory =
  | 'agent_disabled'
  | 'missing_params'
  | 'llm_not_configured'
  | 'model_tool_incompatible'
  | 'invalid_tool_call'
  | 'portfolio_oversell'
  | 'portfolio_busy'
  | 'upstream_llm_400'
  | 'upstream_timeout'
  | 'upstream_network'
  | 'local_connection_failed'
  | 'validation'
  | 'http_error'
  | 'unknown';

export interface ParsedApiError {
  title: string;
  message: string;
  rawMessage: string;
  status?: number;
  category: ApiErrorCategory;
  code?: string;
  /**
   * `validation` only: per-field messages from a 422 `detail` array, keyed by the last `loc` segment
   * (for example `name`, `price`), so a form can mark those inputs `aria-invalid`.
   */
  fieldErrors?: Record<string, string>;
  /**
   * `message` is backend or runtime text (generic `http_error` / `unknown` paths). ApiErrorAlert then
   * shows `primaryMessageFor()` instead and keeps this text only in 檢視詳情.
   */
  messageIsRaw?: boolean;
}

type ResponseLike = {
  status?: number;
  data?: unknown;
  statusText?: string;
};

type ErrorCarrier = {
  response?: ResponseLike;
  code?: string;
  message?: string;
  parsedError?: ParsedApiError;
  cause?: unknown;
};

type CreateParsedApiErrorOptions = {
  title: string;
  message: string;
  rawMessage?: string;
  status?: number;
  category?: ApiErrorCategory;
  code?: string;
  fieldErrors?: Record<string, string>;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function pickString(...values: unknown[]): string | null {
  for (const value of values) {
    if (typeof value === 'string' && value.trim()) {
      return value.trim();
    }
  }
  return null;
}

function stringifyValue(value: unknown): string | null {
  if (value === null || value === undefined) {
    return null;
  }

  if (typeof value === 'string') {
    return value.trim() || null;
  }

  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }

  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

function getResponse(error: unknown): ResponseLike | undefined {
  if (!isRecord(error)) {
    return undefined;
  }

  const response = (error as ErrorCarrier).response;
  return response && typeof response === 'object' ? response : undefined;
}

function getErrorCode(error: unknown): string | undefined {
  return isRecord(error) && typeof (error as ErrorCarrier).code === 'string'
    ? (error as ErrorCarrier).code
    : undefined;
}

function getErrorMessage(error: unknown): string | null {
  if (typeof error === 'string') {
    return error.trim() || null;
  }

  if (error instanceof Error && error.message.trim()) {
    return error.message.trim();
  }

  if (isRecord(error) && typeof (error as ErrorCarrier).message === 'string') {
    const message = (error as ErrorCarrier).message?.trim();
    return message || null;
  }

  return null;
}

function getCauseMessage(error: unknown): string | null {
  if (!isRecord(error)) {
    return null;
  }

  return getErrorMessage((error as ErrorCarrier).cause);
}

function buildMatchText(parts: Array<string | undefined | null>): string {
  return parts
    .filter((part): part is string => typeof part === 'string' && part.trim().length > 0)
    .join(' | ')
    .toLowerCase();
}

function includesAny(haystack: string, needles: string[]): boolean {
  return needles.some((needle) => haystack.includes(needle.toLowerCase()));
}

function extractValidationDetail(detail: unknown): string | null {
  if (!Array.isArray(detail)) {
    return null;
  }

  const parts = detail
    .map((item) => {
      if (!isRecord(item)) {
        return stringifyValue(item);
      }

      const location = Array.isArray(item.loc)
        ? item.loc.map((segment) => String(segment)).join('.')
        : null;
      const message = pickString(item.msg, item.message, item.error);
      if (!location && !message) {
        return stringifyValue(item);
      }
      return [location, message].filter(Boolean).join(': ');
    })
    .filter((entry): entry is string => Boolean(entry));

  return parts.length > 0 ? parts.join('; ') : null;
}

/** `{ field: message }` from a FastAPI-style 422 `detail` array (`loc` last segment → `msg`). */
function extractValidationFieldErrors(data: unknown): Record<string, string> {
  const detail = isRecord(data) ? data.detail : data;
  const fieldErrors: Record<string, string> = {};
  if (!Array.isArray(detail)) return fieldErrors;
  for (const item of detail) {
    if (!isRecord(item) || !Array.isArray(item.loc)) continue;
    const field = item.loc.map((segment) => String(segment)).filter((segment) => segment !== 'body' && segment !== 'query').pop();
    const message = pickString(item.msg, item.message);
    if (field && message && !(field in fieldErrors)) fieldErrors[field] = message;
  }
  return fieldErrors;
}

function extractErrorCode(data: unknown): string | null {
  if (!isRecord(data)) {
    return null;
  }

  const detail = data.detail;
  if (isRecord(detail)) {
    return pickString(detail.error, detail.code, data.error, data.code);
  }

  return pickString(data.error, data.code);
}

function extractConfigValidationIssues(data: unknown): string | null {
  if (!isRecord(data)) return null;
  const payload = isRecord(data.detail) ? data.detail : data;
  if (!Array.isArray(payload.issues)) return null;
  const messages = payload.issues.filter(isRecord).map((issue) => {
    const key = pickString(issue.key);
    let message = pickString(issue.message);
    if (issue.code === 'missing_api_key') message = ZH['errors.configValidation.missingApiKey'];
    if (issue.code === 'missing_models') message = ZH['errors.configValidation.missingModels'];
    if (issue.code === 'unknown_model') message = ZH['errors.configValidation.unknownModel'];
    return message ? [key, message].filter(Boolean).join(ZH['errors.separator']) : null;
  }).filter((message): message is string => Boolean(message));
  return messages.length ? messages.join('\n') : null;
}

export function extractErrorPayloadText(data: unknown): string | null {
  if (typeof data === 'string') {
    return data.trim() || null;
  }

  if (Array.isArray(data)) {
    return extractValidationDetail(data) ?? stringifyValue(data);
  }

  if (!isRecord(data)) {
    return stringifyValue(data);
  }

  const detail = data.detail;
  if (isRecord(detail)) {
    return (
      pickString(detail.message, detail.error)
      ?? extractValidationDetail(detail.detail)
      ?? stringifyValue(detail)
    );
  }

  return (
    pickString(
      detail,
      data.message,
      data.error,
      data.title,
      data.reason,
      data.description,
      data.msg,
    )
    ?? extractValidationDetail(detail)
    ?? stringifyValue(data)
  );
}

export function createParsedApiError(options: CreateParsedApiErrorOptions): ParsedApiError {
  return {
    title: options.title,
    message: options.message,
    rawMessage: options.rawMessage?.trim() || options.message,
    status: options.status,
    category: options.category ?? 'unknown',
    ...(options.code ? { code: options.code } : {}),
    ...(options.fieldErrors && Object.keys(options.fieldErrors).length > 0 ? { fieldErrors: options.fieldErrors } : {}),
  };
}

export function isParsedApiError(value: unknown): value is ParsedApiError {
  return isRecord(value)
    && typeof value.title === 'string'
    && typeof value.message === 'string'
    && typeof value.rawMessage === 'string'
    && typeof value.category === 'string';
}

export function isApiRequestError(
  value: unknown,
): value is Error & ErrorCarrier & { parsedError: ParsedApiError } {
  return value instanceof Error
    && isRecord(value)
    && isParsedApiError((value as ErrorCarrier).parsedError);
}

type ErrorTextKeys = { title: UiTextKey; message?: UiTextKey };

const CATEGORY_TEXT_KEYS: Record<ApiErrorCategory, ErrorTextKeys> = {
  agent_disabled: { title: 'errors.agent_disabled.title', message: 'errors.agent_disabled.message' },
  missing_params: { title: 'errors.missing_params.title', message: 'errors.missing_params.message' },
  llm_not_configured: { title: 'errors.llm_not_configured.title', message: 'errors.llm_not_configured.message' },
  model_tool_incompatible: {
    title: 'errors.model_tool_incompatible.title',
    message: 'errors.model_tool_incompatible.message',
  },
  invalid_tool_call: { title: 'errors.invalid_tool_call.title', message: 'errors.invalid_tool_call.message' },
  portfolio_oversell: { title: 'errors.portfolio_oversell.title', message: 'errors.portfolio_oversell.message' },
  portfolio_busy: { title: 'errors.portfolio_busy.title', message: 'errors.portfolio_busy.message' },
  upstream_llm_400: { title: 'errors.upstream_llm_400.title', message: 'errors.upstream_llm_400.message' },
  upstream_timeout: { title: 'errors.upstream_timeout.title', message: 'errors.upstream_timeout.message' },
  upstream_network: { title: 'errors.upstream_network.title', message: 'errors.upstream_network.message' },
  local_connection_failed: {
    title: 'errors.local_connection_failed.title',
    message: 'errors.local_connection_failed.message',
  },
  validation: { title: 'errors.validation.title', message: 'errors.validation.message' },
  http_error: { title: 'errors.http_error.title', message: 'errors.http_error.message' },
  unknown: { title: 'errors.unknown.title', message: 'errors.unknown.message' },
};

// 同一 category 下以 code 區分的錯誤（例如選股任務無法恢復）。
const CODE_TEXT_KEYS: Readonly<Record<string, ErrorTextKeys>> = {
  validation_failed: { title: 'errors.configValidation.title', message: 'errors.configValidation.message' },
  backend_removed: { title: 'errors.agentBackendRemoved.title' },
  session_state_conflict: {
    title: 'errors.sessionStateConflict.title',
    message: 'errors.sessionStateConflict.message',
  },
  screening_unavailable: { title: 'errors.screening.unavailable.title', message: 'errors.screening.unavailable.message' },
  screening_screen_task_not_found: {
    title: 'errors.screening.taskNotRecoverable.title',
    message: 'errors.screening.taskNotRecoverable.message',
  },
  screening_screen_failed: { title: 'errors.screening.failed.title', message: 'errors.screening.failed.message' },
};

const CONFIG_ISSUE_KEYS: readonly UiTextKey[] = [
  'errors.configValidation.missingApiKey',
  'errors.configValidation.missingModels',
  'errors.configValidation.unknownModel',
];

/** 只在欄位仍是 zh 預設文案時換成目標語言；呼叫端自訂或後端原文一律保留。 */
function swapText(value: string, key: UiTextKey | undefined, language: UiLanguage, params?: Record<string, string>): string {
  if (!key || formatUiText(ZH[key], params) !== value) return value;
  return formatUiText(UI_TEXT[language][key], params);
}

function localizeConfigValidationMessage(message: string, language: UiLanguage): string {
  return message.split('\n').map((line) => {
    if (line === ZH['errors.configValidation.issuesHeader']) return UI_TEXT[language]['errors.configValidation.issuesHeader'];
    const separatorIndex = line.indexOf(ZH['errors.separator']);
    const label = separatorIndex >= 0 ? line.slice(0, separatorIndex) : '';
    const text = separatorIndex >= 0 ? line.slice(separatorIndex + ZH['errors.separator'].length) : line;
    const key = CONFIG_ISSUE_KEYS.find((candidate) => ZH[candidate] === text);
    if (!key) return line;
    const localized = UI_TEXT[language][key];
    return label ? `${label}${UI_TEXT[language]['errors.separator']}${localized}` : localized;
  }).join('\n');
}

/**
 * 依介面語言取得錯誤標題與說明：依 code（其次 category）查 UI_TEXT 的 errors.* 文案；
 * 查不到或欄位不是預設文案時沿用既有 title / message。ParsedApiError 本身不變。
 */
export function localizeParsedApiError(
  parsed: ParsedApiError,
  language: UiLanguage = 'zh',
): { title: string; message: string } {
  if (language === 'zh') return { title: parsed.title, message: parsed.message };
  const keys = (parsed.code ? CODE_TEXT_KEYS[parsed.code] : undefined)
    ?? (CATEGORY_TEXT_KEYS as Partial<Record<string, ErrorTextKeys>>)[parsed.category];
  const title = swapText(parsed.title, keys?.title, language);
  let message = swapText(parsed.message, keys?.message, language);
  message = swapText(message, 'errors.requestIncomplete', language);
  if (parsed.category === 'http_error' && parsed.status !== undefined) {
    message = swapText(message, 'errors.http_error.statusMessage', language, { status: String(parsed.status) });
  }
  if (parsed.code === 'validation_failed') {
    message = localizeConfigValidationMessage(message, language);
  }
  return { title, message };
}

/**
 * The primary line ApiErrorAlert shows: our own wording when `message` is raw backend text
 * (HTTP status line when known), otherwise `message`.
 */
export function primaryMessageFor(parsed: ParsedApiError): string {
  if (!parsed.messageIsRaw) return parsed.message;
  if (parsed.category === 'http_error') {
    return parsed.status !== undefined
      ? formatUiText(ZH['errors.http_error.statusMessage'], { status: String(parsed.status) })
      : ZH['errors.http_error.message'];
  }
  return ZH['errors.unknown.message'];
}

/** Categories whose default next step points at the alert's action button (`{action}` placeholder). */
const ACTION_NEXT_STEP_CATEGORIES: ReadonlySet<ApiErrorCategory> = new Set<ApiErrorCategory>([
  'portfolio_busy',
  'upstream_timeout',
  'local_connection_failed',
  'http_error',
  'unknown',
]);

/**
 * uiText key holding the next-step advice shown under a failed action for an error category.
 * When the alert renders no action button, categories that would otherwise say「按「重試」」
 * use the `errors.nextStepNoAction.*` wording so the text never names a missing button.
 */
export function nextStepKeyFor(
  parsed: Pick<ParsedApiError, 'category'>,
  options: { hasAction?: boolean } = {},
): UiTextKey {
  const hasAction = options.hasAction ?? true;
  if (!hasAction && ACTION_NEXT_STEP_CATEGORIES.has(parsed.category)) {
    return `errors.nextStepNoAction.${parsed.category}` as UiTextKey;
  }
  return `errors.nextStep.${parsed.category}` as UiTextKey;
}

export function formatParsedApiError(parsed: ParsedApiError, language: UiLanguage = 'zh'): string {
  const { title, message } = localizeParsedApiError(parsed, language);
  if (!title.trim()) {
    return message;
  }
  if (title === message) {
    return title;
  }
  return `${title}${UI_TEXT[language]['errors.separator']}${message}`;
}

export function getParsedApiError(error: unknown): ParsedApiError {
  if (isParsedApiError(error)) {
    return error;
  }
  if (isRecord(error) && isParsedApiError((error as ErrorCarrier).parsedError)) {
    return (error as ErrorCarrier).parsedError as ParsedApiError;
  }
  return parseApiError(error);
}

export function createApiError(
  parsed: ParsedApiError,
  extra: { response?: ResponseLike; code?: string; cause?: unknown } = {},
): Error & ErrorCarrier & { status?: number; category: ApiErrorCategory; rawMessage: string } {
  const apiError = new Error(formatParsedApiError(parsed)) as Error & ErrorCarrier & {
    status?: number;
    category: ApiErrorCategory;
    rawMessage: string;
  };
  apiError.name = 'ApiRequestError';
  apiError.parsedError = parsed;
  apiError.response = extra.response;
  apiError.code = extra.code ?? parsed.code;
  apiError.status = parsed.status;
  apiError.category = parsed.category;
  apiError.rawMessage = parsed.rawMessage;
  if (extra.cause !== undefined) {
    apiError.cause = extra.cause;
  }
  return apiError;
}

export function attachParsedApiError(error: unknown): ParsedApiError {
  const parsed = parseApiError(error);
  if (isRecord(error)) {
    const carrier = error as ErrorCarrier;
    carrier.parsedError = parsed;
  }
  if (error instanceof Error) {
    error.name = 'ApiRequestError';
    error.message = formatParsedApiError(parsed);
  }
  return parsed;
}

export function isLocalConnectionFailure(error: unknown): boolean {
  return parseApiError(error).category === 'local_connection_failed';
}

export function parseApiError(error: unknown): ParsedApiError {
  const response = getResponse(error);
  const status = response?.status;
  const payloadText = extractErrorPayloadText(response?.data);
  const errorCode = extractErrorCode(response?.data);
  const errorMessage = getErrorMessage(error);
  const causeMessage = getCauseMessage(error);
  const code = getErrorCode(error);
  const rawMessage = pickString(payloadText, response?.statusText, errorMessage, causeMessage, code)
    ?? ZH['errors.requestIncomplete'];
  const matchText = buildMatchText([rawMessage, errorMessage, causeMessage, code, errorCode, response?.statusText]);

  if (errorCode === 'validation_failed') {
    const issues = extractConfigValidationIssues(response?.data);
    const message = issues
      ? `${ZH['errors.configValidation.issuesHeader']}\n${issues}`
      : ZH['errors.configValidation.message'];
    return createParsedApiError({
      title: ZH['errors.configValidation.title'],
      message,
      rawMessage: message,
      status,
      category: 'validation',
      code: errorCode,
    });
  }

  if (errorCode === 'backend_removed') {
    return createParsedApiError({
      title: ZH['errors.agentBackendRemoved.title'], message: rawMessage,
      rawMessage, status, code: 'backend_removed', category: 'http_error',
    });
  }

  if (errorCode === 'session_state_conflict' || code === 'session_state_conflict') {
    return createParsedApiError({
      title: ZH['errors.sessionStateConflict.title'], message: ZH['errors.sessionStateConflict.message'],
      rawMessage, status, code: 'session_state_conflict', category: 'http_error',
    });
  }

  if (includesAny(matchText, ['agent mode is not enabled', 'agent_mode'])) {
    return createParsedApiError({
      title: ZH['errors.agent_disabled.title'],
      message: ZH['errors.agent_disabled.message'],
      rawMessage,
      status,
      category: 'agent_disabled',
    });
  }

  const hasStockCodeField = includesAny(matchText, ['stock_code', 'stock_codes']);
  const hasMissingParamText = includesAny(matchText, MISSING_STOCK_CODE_MARKERS);
  if (hasStockCodeField && hasMissingParamText) {
    return createParsedApiError({
      title: ZH['errors.missing_params.title'],
      message: ZH['errors.missing_params.message'],
      rawMessage,
      status,
      category: 'missing_params',
    });
  }

  if (errorCode === 'portfolio_oversell' || includesAny(matchText, ['oversell detected'])) {
    return createParsedApiError({
      title: ZH['errors.portfolio_oversell.title'],
      message: ZH['errors.portfolio_oversell.message'],
      rawMessage,
      status,
      category: 'portfolio_oversell',
    });
  }

  if (errorCode === 'portfolio_busy' || includesAny(matchText, ['portfolio ledger is busy'])) {
    return createParsedApiError({
      title: ZH['errors.portfolio_busy.title'],
      message: ZH['errors.portfolio_busy.message'],
      rawMessage,
      status,
      category: 'portfolio_busy',
    });
  }

  if (errorCode === 'screening_unavailable' || includesAny(matchText, SCREENING_INIT_FAILURE_MARKERS)) {
    return createParsedApiError({
      title: ZH['errors.screening.unavailable.title'],
      message: ZH['errors.screening.unavailable.message'],
      rawMessage,
      status,
      category: 'http_error',
      code: 'screening_unavailable',
    });
  }

  if (errorCode === 'screening_screen_task_not_found') {
    return createParsedApiError({
      title: ZH['errors.screening.taskNotRecoverable.title'],
      message: ZH['errors.screening.taskNotRecoverable.message'],
      rawMessage,
      status,
      category: 'http_error',
      code: 'screening_screen_task_not_found',
    });
  }

  if (errorCode === 'screening_screen_failed') {
    return createParsedApiError({
      title: ZH['errors.screening.failed.title'],
      message: ZH['errors.screening.failed.message'],
      rawMessage,
      status,
      category: 'upstream_network',
      code: 'screening_screen_failed',
    });
  }

  const noConfiguredLlm = (
    includesAny(matchText, ['all llm models failed']) && includesAny(matchText, ['last error: none'])
  ) || includesAny(matchText, [
    'no llm configured',
    'no effective primary model configured',
    'litellm_model not configured',
    'ai analysis will be unavailable',
  ]);
  if (noConfiguredLlm) {
    return createParsedApiError({
      title: ZH['errors.llm_not_configured.title'],
      message: ZH['errors.llm_not_configured.message'],
      rawMessage,
      status,
      category: 'llm_not_configured',
    });
  }

  if (includesAny(matchText, [
    'tool call',
    'function call',
    'does not support tools',
    'tools is not supported',
    'reasoning',
  ])) {
    return createParsedApiError({
      title: ZH['errors.model_tool_incompatible.title'],
      message: ZH['errors.model_tool_incompatible.message'],
      rawMessage,
      status,
      category: 'model_tool_incompatible',
    });
  }

  if (includesAny(matchText, [
    'thought_signature',
    'missing function',
    'missing tool',
    'invalid tool call',
    'invalid function call',
  ])) {
    return createParsedApiError({
      title: ZH['errors.invalid_tool_call.title'],
      message: ZH['errors.invalid_tool_call.message'],
      rawMessage,
      status,
      category: 'invalid_tool_call',
    });
  }

  if (includesAny(matchText, ['timeout', 'timed out', 'read timeout', 'connect timeout']) || code === 'ECONNABORTED') {
    return createParsedApiError({
      title: ZH['errors.upstream_timeout.title'],
      message: ZH['errors.upstream_timeout.message'],
      rawMessage,
      status,
      category: 'upstream_timeout',
    });
  }

  if (
    status === 502
    || status === 503
    || includesAny(matchText, [
      'dns',
      'enotfound',
      'name or service not known',
      'temporary failure in name resolution',
      'proxy',
      'tunnel',
      '502',
      '503',
    ])
  ) {
    return createParsedApiError({
      title: ZH['errors.upstream_network.title'],
      message: ZH['errors.upstream_network.message'],
      rawMessage,
      status,
      category: 'upstream_network',
    });
  }

  const hasLlmProviderHint = includesAny(matchText, [
    'chat/completions',
    'generativelanguage',
    'openai',
    'gemini',
  ]);
  if (status === 400 && hasLlmProviderHint) {
    return createParsedApiError({
      title: ZH['errors.upstream_llm_400.title'],
      message: ZH['errors.upstream_llm_400.message'],
      rawMessage,
      status,
      category: 'upstream_llm_400',
    });
  }

  const localConnectionFailed = !response && (
    includesAny(matchText, ['fetch failed', 'failed to fetch', 'network error', 'connection refused', 'econnrefused'])
    || code === 'ERR_NETWORK'
    || code === 'ECONNREFUSED'
  );
  if (localConnectionFailed) {
    return createParsedApiError({
      title: ZH['errors.local_connection_failed.title'],
      message: ZH['errors.local_connection_failed.message'],
      rawMessage,
      status,
      category: 'local_connection_failed',
    });
  }

  // 422: the request body failed validation. The primary line is our own wording (fix the fields and
  // resubmit); the backend text only goes to 詳情, and per-field messages are kept for aria-invalid.
  if (status === 422) {
    return createParsedApiError({
      title: ZH['errors.validation.title'],
      message: ZH['errors.validation.message'],
      rawMessage,
      status,
      category: 'validation',
      fieldErrors: extractValidationFieldErrors(response?.data),
    });
  }

  // Generic paths keep the backend / runtime text as `message` for plain-text surfaces (toast-free
  // inline lists, logs), but flag it so ApiErrorAlert shows our own wording and moves it into 詳情.
  if (payloadText || status) {
    return {
      ...createParsedApiError({
        title: ZH['errors.http_error.title'],
        message: payloadText ?? formatUiText(ZH['errors.http_error.statusMessage'], { status: String(status) }),
        rawMessage,
        status,
        category: 'http_error',
      }),
      ...(payloadText ? { messageIsRaw: true } : {}),
    };
  }

  return {
    ...createParsedApiError({
      title: ZH['errors.unknown.title'],
      message: rawMessage,
      rawMessage,
      status,
      category: 'unknown',
    }),
    messageIsRaw: true,
  };
}

export function toApiErrorMessage(error: unknown, fallback?: string, language: UiLanguage = 'zh'): string {
  const parsed = getParsedApiError(error);
  const message = formatParsedApiError(parsed, language);
  return message.trim() || (fallback ?? UI_TEXT[language]['errors.requestIncomplete']);
}

export function isAxiosApiError(error: unknown): boolean {
  return axios.isAxiosError(error);
}
