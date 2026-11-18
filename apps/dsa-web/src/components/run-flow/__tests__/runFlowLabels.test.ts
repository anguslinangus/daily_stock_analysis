import { describe, expect, it } from 'vitest';
import { formatUiText, UI_TEXT, type UiLanguage, type UiTextKey } from '../../../i18n/uiText';
import { getRunFlowEdgeLabel, getRunFlowLaneLabel, getRunFlowNodeLabel } from '../utils';

const tFor = (language: UiLanguage) => (key: UiTextKey, params?: Record<string, string | number>) => (
  formatUiText(UI_TEXT[language][key], params)
);

describe('run-flow label localization', () => {
  it('maps every backend run_flow edge label to its edge id copy', () => {
    const en = tFor('en');
    const cases: Array<[string, string]> = [
      ['调用', 'Invoke'], ['降级', 'Fallback'], ['重试', 'Retry'], ['生成', 'Generate'], ['保存', 'Save'],
      ['通知', 'Notify'], ['提交', 'Submit'], ['调度', 'Schedule'], ['输入', 'Input'], ['组装', 'Assemble'],
    ];
    cases.forEach(([backend, expected]) => expect(getRunFlowEdgeLabel(backend, en)).toBe(expected));
    expect(getRunFlowEdgeLabel('invoke', en)).toBe('Invoke');
    expect(getRunFlowEdgeLabel('调用', tFor('zh'))).toBe('调用');
    expect(getRunFlowEdgeLabel('调用', tFor('zh-TW'))).toBe('呼叫');
    expect(getRunFlowEdgeLabel('自定义', en)).toBe('自定义');
    expect(getRunFlowEdgeLabel(null, en)).toBeNull();
  });

  it('localizes lanes by id and nodes by stable id or kind, keeping other backend labels', () => {
    const en = tFor('en');
    expect(getRunFlowLaneLabel({ id: 'artifact', label: '产物' }, en)).toBe('Outputs');
    expect(getRunFlowLaneLabel({ id: 'custom', label: '自定义' }, en)).toBe('自定义');
    expect(getRunFlowNodeLabel({ id: 'task_queue', kind: 'queue', label: '任务队列' }, en)).toBe('Task queue');
    expect(getRunFlowNodeLabel({ id: 'llm_analysis_2', kind: 'model', label: 'LLM 生成' }, en)).toBe('LLM generation');
    expect(getRunFlowNodeLabel({ id: 'history_save_2', kind: 'artifact', label: '保存报告' }, en)).toBe('Save report');
    expect(getRunFlowNodeLabel(
      { id: 'notification_feishu_1', kind: 'notification', label: '推送通知 · feishu', provider: 'feishu' },
      en,
    )).toBe('Send notification · feishu');
    expect(getRunFlowNodeLabel({ id: 'request', kind: 'entry', label: '用户请求' }, tFor('zh'))).toBe('用户请求');
    expect(getRunFlowNodeLabel(
      { id: 'provider_news_akshare_1', kind: 'data_source', label: '新闻舆情 · akshare' },
      en,
    )).toBe('新闻舆情 · akshare');
  });
});
