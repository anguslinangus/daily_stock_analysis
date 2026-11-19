import { describe, expect, it } from 'vitest';
import {
  createParsedApiError,
  formatParsedApiError,
  localizeParsedApiError,
  nextStepKeyFor,
  parseApiError,
  toApiErrorMessage,
  type ApiErrorCategory,
} from '../error';
import { UI_TEXT } from '../../i18n/uiText';

const HAN = /[㐀-鿿]/;

const timeoutError = () => parseApiError(Object.assign(new Error('timeout of 30000ms exceeded'), { code: 'ECONNABORTED' }));

describe('api error localization', () => {
  it('keeps the stored ParsedApiError in zh and unchanged in shape', () => {
    const parsed = timeoutError();
    expect(parsed).toEqual({
      title: '连接上游服务超时',
      message: '服务端访问外部依赖时超时，请稍后重试，或检查当前网络与代理设置。',
      rawMessage: 'timeout of 30000ms exceeded',
      status: undefined,
      category: 'upstream_timeout',
    });
    expect(localizeParsedApiError(parsed, 'zh')).toEqual({ title: parsed.title, message: parsed.message });
  });

  it('shows a Traditional Chinese title for upstream_timeout in zh-TW', () => {
    const { title, message } = localizeParsedApiError(timeoutError(), 'zh-TW');
    expect(title).toBe('連線上游服務逾時');
    expect(message).not.toContain('服务端');
  });

  it('shows an English title for upstream_timeout in en', () => {
    const { title, message } = localizeParsedApiError(timeoutError(), 'en');
    expect(title).toBe('Upstream service timed out');
    expect(title).not.toMatch(HAN);
    expect(message).not.toMatch(HAN);
    expect(formatParsedApiError(timeoutError(), 'en')).toBe(`${title}: ${message}`);
  });

  it('keeps the existing message for an unknown category', () => {
    const parsed = createParsedApiError({
      title: '自定义标题',
      message: 'Backend said something specific',
      category: 'not_a_category' as ApiErrorCategory,
    });
    expect(localizeParsedApiError(parsed, 'en')).toEqual({
      title: '自定义标题',
      message: 'Backend said something specific',
    });
    const unknown = parseApiError('plain failure detail');
    expect(unknown.category).toBe('unknown');
    expect(localizeParsedApiError(unknown, 'en')).toEqual({ title: 'Request failed', message: 'plain failure detail' });
  });

  it('does not override caller-provided text in a known category', () => {
    const parsed = createParsedApiError({ title: 'Custom', message: 'Custom detail', category: 'upstream_timeout' });
    expect(localizeParsedApiError(parsed, 'en')).toEqual({ title: 'Custom', message: 'Custom detail' });
  });

  it('distinguishes screening errors by code', () => {
    const parsed = parseApiError({
      response: { status: 404, data: { detail: { error: 'screening_screen_task_not_found', message: 'Task expired' } } },
    });
    expect(parsed.title).toBe('选股任务不可恢复');
    expect(localizeParsedApiError(parsed, 'zh-TW').title).toBe('選股任務無法恢復');
    expect(localizeParsedApiError(parsed, 'en').title).toBe('Screening task cannot be recovered');
  });

  it('classifies a 422 as validation with our own wording, field errors and a fix-the-fields next step', () => {
    const parsed = parseApiError({ response: { status: 422, data: { detail: [
      { loc: ['body', 'name'], msg: 'String should have at least 1 character', type: 'string_too_short' },
      { loc: ['body', 'base_currency'], msg: 'Field required', type: 'missing' },
    ] } } });
    expect(parsed.category).toBe('validation');
    expect(parsed.title).toBe('提交内容需要修正');
    // The backend text is kept for 詳情 only, never as the primary line.
    expect(parsed.message).toBe('部分字段没有通过检查。');
    expect(parsed.rawMessage).toContain('String should have at least 1 character');
    expect(parsed.fieldErrors).toEqual({ name: 'String should have at least 1 character', base_currency: 'Field required' });
    expect(nextStepKeyFor(parsed)).toBe('errors.nextStep.validation');
    expect(UI_TEXT['zh-TW']['errors.nextStep.validation']).toBe('修正欄位後再送出。');
    expect(localizeParsedApiError(parsed, 'en')).toEqual({
      title: 'Some fields need fixing',
      message: 'Some fields did not pass validation.',
    });
  });

  it('localizes the generic HTTP status message', () => {
    const parsed = parseApiError({ response: { status: 500 } });
    expect(parsed.message).toBe('请求未成功完成（HTTP 500）。');
    expect(localizeParsedApiError(parsed, 'en')).toEqual({
      title: 'Request failed',
      message: 'The request did not complete (HTTP 500).',
    });
  });

  it('renders LLM channel config issues identically in zh and per issue in en', () => {
    const parsed = parseApiError({ response: { status: 400, data: { detail: {
      error: 'validation_failed',
      issues: [
        { key: 'LLM_MODELFLARE_API_KEY', code: 'missing_api_key', message: 'API key required' },
        { key: 'LLM_X_MODELS', code: 'missing_models' },
        { key: 'LITELLM_FALLBACK_MODELS', code: 'unknown_model' },
        { key: 'OTHER', code: 'other', message: 'Backend detail' },
      ],
    } } } });
    const zhMessage = [
      '请修正以下配置后重试：',
      'LLM_MODELFLARE_API_KEY：请填写此渠道的 API Key。',
      'LLM_X_MODELS：请填写账号可用的模型。',
      'LITELLM_FALLBACK_MODELS：请选择当前启用渠道中的模型，或清空无效的模型选项。',
      'OTHER：Backend detail',
    ].join('\n');
    expect(parsed.title).toBe('配置需要调整');
    expect(parsed.message).toBe(zhMessage);
    expect(formatParsedApiError(parsed)).toBe(`配置需要调整：${zhMessage}`);
    const en = localizeParsedApiError(parsed, 'en');
    expect(en.title).toBe('Settings need attention');
    expect(en.message.split('\n')).toEqual([
      'Fix the following settings and try again:',
      'LLM_MODELFLARE_API_KEY: Enter the API key for this channel.',
      'LLM_X_MODELS: Enter the models available to this account.',
      'LITELLM_FALLBACK_MODELS: Choose a model from an enabled channel, or clear the invalid model option.',
      'OTHER：Backend detail',
    ]);
  });

  describe('zh-match tables still match backend details', () => {
    it('detects the zh missing stock_code detail', () => {
      const parsed = parseApiError({ response: { status: 400, data: { detail: '必须提供 stock_code 或 stock_codes' } } });
      expect(parsed.category).toBe('missing_params');
    });

    it.each(['内建选股引擎初始化失败: boom', '选股功能初始化失败'])('detects screening init failure "%s"', (detail) => {
      const parsed = parseApiError({ response: { status: 500, data: { detail } } });
      expect(parsed.code).toBe('screening_unavailable');
    });
  });

  describe('toApiErrorMessage', () => {
    it('keeps zh output by default', () => {
      expect(toApiErrorMessage(timeoutError())).toBe(
        '连接上游服务超时：服务端访问外部依赖时超时，请稍后重试，或检查当前网络与代理设置。',
      );
    });

    it('formats in the caller language', () => {
      expect(toApiErrorMessage(timeoutError(), undefined, 'en')).not.toMatch(HAN);
    });
  });
});
