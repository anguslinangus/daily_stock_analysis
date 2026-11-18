import { UI_TEXT, type UiLanguage, type UiTextKey } from '../../i18n/uiText';

export type ChannelProtocol = 'openai' | 'deepseek' | 'gemini' | 'anthropic' | 'vertex_ai' | 'ollama';
export type LLMProviderCapability =
  | 'openai-compatible'
  | 'aggregator'
  | 'official-api'
  | 'model-discovery'
  | 'vision'
  | 'local-runtime';

/** Filter recommendations only; saved and hand-typed model IDs stay in channel state. */
export function filterDiscoveredTextModels(models: string[]): string[] {
  const miniMaxId = (model: string) => model.split('/').at(-1)?.toLowerCase() || '';
  const current = (model: string) => /^minimax-m(?:3|3\.1-flash)(?::free|-free|-discount)?$/.test(miniMaxId(model));
  const filtered = models.filter((model) => !/^minimax-(?:m\d|(?:text|vl)-01)/.test(miniMaxId(model)) || current(model));
  const miniMaxModels = filtered.filter(current).sort((left, right) => (
    Number(miniMaxId(right).startsWith('minimax-m3.1-flash'))
    - Number(miniMaxId(left).startsWith('minimax-m3.1-flash'))
  ));
  let index = 0;
  return filtered.map((model) => current(model) ? miniMaxModels[index++] : model);
}

export const MODELFLARE_APP_REGISTRATION_URL =
  'https://modelflare.dev/sign-up?utm_source=daily_stock_analysis&utm_campaign=app';
export const X6AI_REGISTRATION_URL = 'https://console.x6pro.io/register?code=zJ2qSdns';
export const MODELFLARE_DEFAULT_MODEL = 'gpt-6.1-sol';

export interface LLMProviderTemplate {
  channelId: string;
  label: string;
  protocol: ChannelProtocol;
  baseUrl: string;
  placeholderModels: string;
  capabilities: LLMProviderCapability[];
  configHint?: string;
  registration?: { label: string; url: string };
  officialSources: Array<{
    label: string;
    url: string;
  }>;
}

/** Provider copy is either a UI_TEXT key (localized) or a raw brand/English label shown as is. */
type ProviderText = { key: UiTextKey } | { raw: string };

interface LLMProviderTemplateDefinition extends Omit<LLMProviderTemplate, 'label' | 'configHint' | 'registration' | 'officialSources'> {
  label: ProviderText;
  configHint?: ProviderText;
  registration?: { label: ProviderText; url: string };
  officialSources: Array<{ label: ProviderText; url: string }>;
}

function resolveProviderText(text: ProviderText, language: UiLanguage): string {
  return 'key' in text ? UI_TEXT[language][text.key] : text.raw;
}

const LLM_PROVIDER_CAPABILITY_DEFINITIONS: Record<LLMProviderCapability, { label: ProviderText; hint: ProviderText }> = {
  'openai-compatible': {
    label: { key: 'settings.llm.provider.capability.openaiCompatible' },
    hint: { key: 'settings.llm.provider.capability.openaiCompatibleHint' },
  },
  aggregator: {
    label: { key: 'settings.llm.provider.capability.aggregator' },
    hint: { key: 'settings.llm.provider.capability.aggregatorHint' },
  },
  'official-api': {
    label: { key: 'settings.llm.provider.capability.officialApi' },
    hint: { key: 'settings.llm.provider.capability.officialApiHint' },
  },
  'model-discovery': {
    label: { key: 'settings.llm.provider.capability.modelDiscovery' },
    hint: { key: 'settings.llm.provider.capability.modelDiscoveryHint' },
  },
  vision: {
    label: { key: 'settings.llm.provider.capability.vision' },
    hint: { key: 'settings.llm.provider.capability.visionHint' },
  },
  'local-runtime': {
    label: { key: 'settings.llm.provider.capability.localRuntime' },
    hint: { key: 'settings.llm.provider.capability.localRuntimeHint' },
  },
};

const LLM_PROVIDER_TEMPLATE_DEFINITIONS: LLMProviderTemplateDefinition[] = [
  {
    channelId: 'modelflare',
    registration: { label: { key: 'settings.llm.provider.modelflare.registration' }, url: MODELFLARE_APP_REGISTRATION_URL },
    label: { key: 'settings.llm.provider.modelflare.label' },
    protocol: 'openai',
    baseUrl: 'https://modelflare.dev/v1',
    placeholderModels: MODELFLARE_DEFAULT_MODEL,
    capabilities: ['openai-compatible', 'aggregator', 'model-discovery'],
    configHint:
      { key: 'settings.llm.provider.modelflare.configHint' },
    officialSources: [
      { label: { key: 'settings.llm.provider.modelflare.signupSource' }, url: MODELFLARE_APP_REGISTRATION_URL },
      { label: { raw: 'Modelflare Docs' }, url: 'https://docs.modelflare.dev/' },
      { label: { raw: 'Modelflare Models & Pricing' }, url: 'https://modelflare.dev/pricing' },
    ],
  },
  {
    channelId: 'x6ai',
    registration: { label: { key: 'settings.llm.provider.x6ai.registration' }, url: X6AI_REGISTRATION_URL },
    label: { key: 'settings.llm.provider.x6ai.label' },
    protocol: 'openai',
    baseUrl: 'https://api.x6.ai/v1',
    placeholderModels: '',
    capabilities: ['openai-compatible', 'aggregator', 'model-discovery'],
    configHint: { key: 'settings.llm.provider.x6ai.configHint' },
    officialSources: [
      { label: { key: 'settings.llm.provider.x6ai.signupSource' }, url: X6AI_REGISTRATION_URL },
      { label: { key: 'settings.llm.provider.x6ai.docsSource' }, url: 'https://x6.ai/zh/docs' },
      { label: { key: 'settings.llm.provider.x6ai.modelsSource' }, url: 'https://x6.ai/zh/models' },
    ],
  },
  {
    channelId: 'aihubmix',
    label: { key: 'settings.llm.provider.aihubmix.label' },
    protocol: 'openai',
    baseUrl: 'https://aihubmix.com/v1',
    placeholderModels: 'gpt-6.1-sol,claude-sonnet-4-6,gemini-3.6-flash',
    capabilities: ['openai-compatible', 'aggregator'],
    officialSources: [{ label: { raw: 'AIHubmix' }, url: 'https://inferera.com/?aff=CfMq' }],
  },
  {
    channelId: 'deepseek',
    label: { key: 'settings.llm.provider.deepseek.label' },
    protocol: 'deepseek',
    baseUrl: 'https://api.deepseek.com',
    placeholderModels: 'deepseek-v4-flash,deepseek-v4-pro',
    capabilities: ['official-api', 'openai-compatible'],
    officialSources: [{ label: { raw: 'DeepSeek API Docs' }, url: 'https://api-docs.deepseek.com/' }],
  },
  {
    channelId: 'dashscope',
    label: { key: 'settings.llm.provider.dashscope.label' },
    protocol: 'openai',
    baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    placeholderModels: 'qwen3.6-plus,qwen3.6-flash',
    capabilities: ['openai-compatible', 'model-discovery'],
    officialSources: [
      { label: { raw: 'DashScope Text Generation' }, url: 'https://help.aliyun.com/zh/model-studio/text-generation-model/' },
    ],
  },
  {
    channelId: 'zhipu',
    label: { key: 'settings.llm.provider.zhipu.label' },
    protocol: 'openai',
    baseUrl: 'https://open.bigmodel.cn/api/paas/v4',
    placeholderModels: 'glm-5.1,glm-4.7-flash',
    capabilities: ['openai-compatible'],
    officialSources: [{ label: { raw: 'Zhipu Model Overview' }, url: 'https://docs.bigmodel.cn/cn/guide/start/model-overview' }],
  },
  {
    channelId: 'moonshot',
    label: { key: 'settings.llm.provider.moonshot.label' },
    protocol: 'openai',
    baseUrl: 'https://api.moonshot.cn/v1',
    placeholderModels: 'kimi-k2.6,kimi-k2.5',
    capabilities: ['openai-compatible'],
    officialSources: [{ label: { raw: 'Kimi Platform Docs' }, url: 'https://platform.kimi.com/docs/models' }],
  },
  {
    channelId: 'minimax',
    label: { key: 'settings.llm.provider.minimax.label' },
    protocol: 'openai',
    baseUrl: 'https://api.minimax.io/v1',
    placeholderModels: 'MiniMax-M3.1-Flash,MiniMax-M3',
    capabilities: ['openai-compatible'],
    officialSources: [
      { label: { raw: 'MiniMax OpenAI API' }, url: 'https://platform.minimax.io/docs/api-reference/text-chat' },
      { label: { raw: 'MiniMax Models' }, url: 'https://platform.minimax.io/docs/api-reference/models/openai/list-models' },
    ],
  },
  {
    channelId: 'volcengine',
    label: { key: 'settings.llm.provider.volcengine.label' },
    protocol: 'openai',
    baseUrl: 'https://ark.cn-beijing.volces.com/api/v3',
    placeholderModels: 'doubao-seed-1-6-251015,doubao-seed-1-6-thinking-251015',
    capabilities: ['openai-compatible'],
    configHint: { key: 'settings.llm.provider.volcengine.configHint' },
    officialSources: [
      { label: { raw: 'Volcengine Ark Inference' }, url: 'https://www.volcengine.com/docs/82379/2121998' },
      { label: { raw: 'Volcengine Ark Models' }, url: 'https://www.volcengine.com/docs/82379/1949118' },
    ],
  },
  {
    channelId: 'siliconflow',
    label: { key: 'settings.llm.provider.siliconflow.label' },
    protocol: 'openai',
    baseUrl: 'https://api.siliconflow.cn/v1',
    placeholderModels: 'deepseek-ai/DeepSeek-V3.2,Qwen/Qwen3-235B-A22B-Thinking-2507',
    capabilities: ['openai-compatible', 'model-discovery'],
    configHint: { key: 'settings.llm.provider.accountVisibilityHint' },
    officialSources: [{ label: { raw: 'SiliconFlow Models' }, url: 'https://docs.siliconflow.cn/quickstart/models' }],
  },
  {
    channelId: 'openrouter',
    label: { raw: 'OpenRouter' },
    protocol: 'openai',
    baseUrl: 'https://openrouter.ai/api/v1',
    placeholderModels: '~anthropic/claude-sonnet-latest,~openai/gpt-latest',
    capabilities: ['openai-compatible', 'aggregator', 'model-discovery'],
    configHint: { key: 'settings.llm.provider.accountVisibilityHint' },
    officialSources: [
      { label: { raw: 'OpenRouter Models API' }, url: 'https://openrouter.ai/docs/api/api-reference/models/get-models' },
    ],
  },
  {
    channelId: 'requesty',
    label: { raw: 'Requesty' },
    protocol: 'openai',
    baseUrl: 'https://router.requesty.ai/v1',
    placeholderModels: 'claude-sonnet-4-6,gpt-6.1-sol',
    capabilities: ['openai-compatible', 'aggregator', 'model-discovery'],
    configHint: { key: 'settings.llm.provider.requesty.configHint' },
    officialSources: [
      { label: { raw: 'Requesty Models API' }, url: 'https://docs.requesty.ai/api-reference/endpoint/models-list' },
    ],
  },
  {
    channelId: 'gemini',
    label: { key: 'settings.llm.provider.gemini.label' },
    protocol: 'gemini',
    baseUrl: '',
    placeholderModels: 'gemini-3.6-flash,gemini-3.5-flash-lite',
    capabilities: ['official-api', 'vision'],
    officialSources: [{ label: { raw: 'Gemini Models' }, url: 'https://ai.google.dev/gemini-api/docs/models' }],
  },
  {
    channelId: 'anthropic',
    label: { key: 'settings.llm.provider.anthropic.label' },
    protocol: 'anthropic',
    baseUrl: '',
    placeholderModels: 'claude-sonnet-4-6,claude-opus-4-7',
    capabilities: ['official-api'],
    officialSources: [
      { label: { raw: 'Anthropic Models' }, url: 'https://docs.anthropic.com/en/docs/about-claude/models/all-models' },
    ],
  },
  {
    channelId: 'openai',
    label: { key: 'settings.llm.provider.openai.label' },
    protocol: 'openai',
    baseUrl: 'https://api.openai.com/v1',
    placeholderModels: 'gpt-6.1-sol,gpt-6.1-terra',
    capabilities: ['official-api', 'openai-compatible', 'model-discovery'],
    officialSources: [{ label: { raw: 'OpenAI Models' }, url: 'https://platform.openai.com/docs/models' }],
  },
  {
    channelId: 'ollama',
    label: { key: 'settings.llm.provider.ollama.label' },
    protocol: 'ollama',
    baseUrl: 'http://127.0.0.1:11434',
    placeholderModels: 'llama3.2,qwen2.5',
    capabilities: ['local-runtime'],
    configHint: { key: 'settings.llm.provider.ollama.configHint' },
    officialSources: [{ label: { raw: 'Ollama API' }, url: 'https://github.com/ollama/ollama/blob/main/docs/api.md' }],
  },
  {
    channelId: 'anspire',
    label: { raw: 'Anspire Open' },
    protocol: 'openai',
    baseUrl: 'https://open-gateway.anspire.cn/v6',
    placeholderModels: 'Doubao-Seed-2.0-lite,Doubao-Seed-2.0-pro,qwen3.5-flash',
    capabilities: ['openai-compatible'],
    configHint:
      { key: 'settings.llm.provider.anspire.configHint' },
    officialSources: [
      { label: { raw: 'Anspire Open' }, url: 'https://open.anspire.cn/dsa?share_code=QFBC0FYC' },
      {
        label: { raw: 'LiteLLM OpenAI-compatible' },
        url: 'https://docs.litellm.ai/docs/providers/openai_compatible',
      },
    ],
  },
  {
    channelId: 'custom',
    label: { key: 'settings.llm.provider.custom.label' },
    protocol: 'openai',
    baseUrl: '',
    placeholderModels: 'model-name-1,model-name-2',
    capabilities: [],
    officialSources: [],
  },
];

type LocalizedProviderTemplates = {
  templates: LLMProviderTemplate[];
  byId: Record<string, LLMProviderTemplate>;
  capabilityLabels: Record<LLMProviderCapability, { label: string; hint: string }>;
};

const localizedProviderTemplatesCache = new Map<UiLanguage, LocalizedProviderTemplates>();

function getLocalizedProviderTemplates(language: UiLanguage): LocalizedProviderTemplates {
  const cached = localizedProviderTemplatesCache.get(language);
  if (cached) return cached;
  const templates = LLM_PROVIDER_TEMPLATE_DEFINITIONS.map((definition): LLMProviderTemplate => {
    const { label, configHint, registration, officialSources, ...rest } = definition;
    const template: LLMProviderTemplate = {
      ...rest,
      label: resolveProviderText(label, language),
      officialSources: officialSources.map((source) => ({
        label: resolveProviderText(source.label, language),
        url: source.url,
      })),
    };
    if (configHint) template.configHint = resolveProviderText(configHint, language);
    if (registration) {
      template.registration = { label: resolveProviderText(registration.label, language), url: registration.url };
    }
    return template;
  });
  const capabilityLabels = Object.fromEntries(
    Object.entries(LLM_PROVIDER_CAPABILITY_DEFINITIONS).map(([capability, meta]) => [
      capability,
      { label: resolveProviderText(meta.label, language), hint: resolveProviderText(meta.hint, language) },
    ]),
  ) as Record<LLMProviderCapability, { label: string; hint: string }>;
  const localized: LocalizedProviderTemplates = {
    templates,
    byId: Object.fromEntries(templates.map((template) => [template.channelId, template])),
    capabilityLabels,
  };
  localizedProviderTemplatesCache.set(language, localized);
  return localized;
}

/** Provider templates with labels and hints in the given UI language. */
export function getLlmProviderTemplates(language: UiLanguage): LLMProviderTemplate[] {
  return getLocalizedProviderTemplates(language).templates;
}

/** Static capability badges (label + hint) in the given UI language. */
export function getLlmProviderCapabilityLabels(
  language: UiLanguage,
): Record<LLMProviderCapability, { label: string; hint: string }> {
  return getLocalizedProviderTemplates(language).capabilityLabels;
}

/** Simplified Chinese views, kept for existing callers and tests. */
export const LLM_PROVIDER_TEMPLATES: LLMProviderTemplate[] = getLlmProviderTemplates('zh');
export const LLM_PROVIDER_CAPABILITY_LABELS = getLlmProviderCapabilityLabels('zh');
export const LLM_PROVIDER_TEMPLATE_BY_ID: Record<string, LLMProviderTemplate> = getLocalizedProviderTemplates('zh').byId;

export function getProviderTemplate(channelId: string, language: UiLanguage = 'zh'): LLMProviderTemplate | undefined {
  const byId = getLocalizedProviderTemplates(language).byId;
  if (!Object.prototype.hasOwnProperty.call(byId, channelId)) {
    return undefined;
  }
  return byId[channelId];
}

export function isKnownProviderTemplate(channelId: string): boolean {
  return channelId !== 'custom' && Boolean(getProviderTemplate(channelId));
}

export const MODEL_PLACEHOLDERS_BY_PROTOCOL: Record<ChannelProtocol, string> = {
  openai: 'gpt-6.1-sol,qwen3.6-plus',
  deepseek: 'deepseek-v4-flash,deepseek-v4-pro',
  gemini: 'gemini-3.6-flash,gemini-3.5-flash-lite',
  anthropic: 'claude-sonnet-4-6,claude-opus-4-7',
  vertex_ai: 'gemini-3.6-flash',
  ollama: 'llama3.2,qwen2.5',
};
