// @vitest-environment node

/**
 * Every backend settings id the Web UI localizes must have a zh and an en entry.
 *
 * The registry snapshot is generated from src/core/config_registry.py by
 * tests/test_web_i18n_snapshots.py (pytest fails when it is stale), so a new select
 * option, field or doc link added on the backend fails here until it is localized.
 *
 * Rules:
 * - Select options: every option value resolves through the frontend zh and en option
 *   tables (backend labels are never shown as is), except the fields listed in
 *   RAW_TOKEN_OPTION_FIELDS, whose options are Han-free config tokens that the field
 *   description refers to verbatim and that are intentionally shown as is.
 * - Field descriptions: every field has a zh description in the frontend table; the en
 *   description (settingsHelp en summary, else the backend description) has no Han.
 * - Doc link labels: every backend label is a key of SETTINGS_DOC_LINK_LABELS (zh and en).
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SETTINGS_DOC_LINK_LABELS } from '../src/locales/featureText';
import { getSettingsHelpContent } from '../src/locales/settingsHelp';
import {
  SYSTEM_CONFIG_I18N_ZH_SOURCE,
  getFieldDescription,
  getFieldOptionLabel,
} from '../src/utils/systemConfigI18n';

type SnapshotField = {
  key: string;
  help_key: string | null;
  ui_control: string;
  description: string;
  options: Array<{ value: string; label: string | null }>;
  doc_labels: string[];
  hidden_from_ui: boolean;
};

const snapshot = JSON.parse(
  readFileSync(join(process.cwd(), 'tests', 'fixtures', 'configRegistrySnapshot.json'), 'utf8'),
) as { fields: SnapshotField[] };

const HAN = /[㐀-鿿]/;
/** Han-free raw config tokens shown verbatim (the description names them, e.g. "默认 none"). */
const RAW_TOKEN_OPTION_FIELDS = new Set(['TICKFLOW_KLINE_ADJUST']);
/** Sentinel returned when a table has no entry, so a backend-label fallback is detectable. */
const MISSING = '\u0000missing';

const selectFields = snapshot.fields.filter((field) => field.ui_control === 'select' && field.options.length);

describe('config registry localization coverage', () => {
  it('reads a non-trivial snapshot', () => {
    expect(snapshot.fields.length).toBeGreaterThan(100);
    expect(selectFields.length).toBeGreaterThan(10);
  });

  it('keeps raw-token exemptions Han-free and real', () => {
    for (const key of RAW_TOKEN_OPTION_FIELDS) {
      const field = selectFields.find((item) => item.key === key);
      expect(field, key).toBeDefined();
      for (const option of field!.options) {
        expect(`${option.value} ${option.label ?? ''}`).not.toMatch(HAN);
      }
    }
  });

  it('has a zh and en label for every select option value', () => {
    const missing: string[] = [];
    for (const field of selectFields) {
      if (RAW_TOKEN_OPTION_FIELDS.has(field.key)) continue;
      for (const option of field.options) {
        // Look up by value only: a match through the backend label would hide a missing value entry.
        const zh = getFieldOptionLabel(field.key, option.value, MISSING, 'zh');
        const zhTw = getFieldOptionLabel(field.key, option.value, MISSING, 'zh-TW');
        const en = getFieldOptionLabel(field.key, option.value, MISSING, 'en');
        if (zh === MISSING) missing.push(`zh ${field.key}=${option.value}`);
        if (zhTw === MISSING) missing.push(`zh-TW ${field.key}=${option.value}`);
        if (en === MISSING) missing.push(`en ${field.key}=${option.value}`);
        else if (HAN.test(en)) missing.push(`en has Han ${field.key}=${option.value}: ${en}`);
      }
    }
    expect(missing).toEqual([]);
  });

  it('localizes AGENT_CONTEXT_COMPRESSION_PROFILE options in zh-TW and en', () => {
    expect(getFieldOptionLabel('AGENT_CONTEXT_COMPRESSION_PROFILE', 'balanced', '均衡推荐', 'zh')).toBe('均衡推荐');
    expect(getFieldOptionLabel('AGENT_CONTEXT_COMPRESSION_PROFILE', 'balanced', '均衡推荐', 'zh-TW')).toBe('均衡推薦');
    expect(getFieldOptionLabel('AGENT_CONTEXT_COMPRESSION_PROFILE', 'long_context_raw_first', '长上下文原文优先', 'en'))
      .toBe('Long context, raw text first');
  });

  it('has a zh description for every field and a Han-free en description', () => {
    const missing: string[] = [];
    for (const field of snapshot.fields) {
      if (!SYSTEM_CONFIG_I18N_ZH_SOURCE.fieldDescriptions[field.key]) missing.push(`zh ${field.key}`);
      if (!getFieldDescription(field.key, '', 'zh-TW')) missing.push(`zh-TW ${field.key}`);
      // Mirrors SettingsField: en shows the help summary, else the backend description.
      const en = getSettingsHelpContent(field.help_key, field.description, 'en')?.summary ?? field.description;
      if (!en || HAN.test(en)) missing.push(`en ${field.key}: ${en}`);
    }
    expect(missing).toEqual([]);
  });

  it('has a zh and en doc link label for every backend doc label', () => {
    const missing: string[] = [];
    const labels = new Set(snapshot.fields.flatMap((field) => field.doc_labels));
    for (const label of labels) {
      for (const language of ['zh', 'zh-TW', 'en'] as const) {
        const value = SETTINGS_DOC_LINK_LABELS[language][label];
        if (!value) missing.push(`${language} ${label}`);
        else if (language === 'en' && HAN.test(value)) missing.push(`en has Han ${label}: ${value}`);
      }
    }
    expect(missing).toEqual([]);
  });
});
