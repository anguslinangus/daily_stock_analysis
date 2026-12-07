import type React from 'react';
import { useCallback, useEffect, useId, useMemo, useState } from 'react';
import { portfolioApi } from '../../api/portfolio';
import type {
  AlertRuleCreateRequest,
  AlertSeverity,
  AlertTargetScope,
  AlertType,
  MarketLightStatus,
  MarketRegion,
  PortfolioStopLossMode,
} from '../../types/alerts';
import type { PortfolioAccountItem } from '../../types/portfolio';
import { useUiLanguage } from '../../contexts/UiLanguageContext';
import { formatUiText, type UiLanguage } from '../../i18n/uiText';
import {
  ALERT_CHANGE_DIRECTION_OPTIONS,
  ALERT_CROSS_DIRECTION_OPTIONS,
  ALERT_FORM_TEXT,
  ALERT_MARKET_LIGHT_STATUS_OPTIONS,
  ALERT_MARKET_REGION_OPTIONS,
  ALERT_MARKET_TYPE_OPTIONS,
  ALERT_PORTFOLIO_TYPE_OPTIONS,
  ALERT_PRICE_DIRECTION_OPTIONS,
  ALERT_SEVERITY_OPTIONS,
  ALERT_STOP_LOSS_MODE_OPTIONS,
  ALERT_SYMBOL_TYPE_OPTIONS,
  ALERT_TARGET_SCOPE_OPTIONS,
  ALERT_THRESHOLD_DIRECTION_OPTIONS,
} from '../../locales/featureText';
import { isMainlandAShareCode, validateStockCode } from '../../utils/validation';
import { Button, Checkbox, Input, Select } from '../common';
import { DeskPanel } from '../report/DeskPanel';

const MAX_REQUESTED_DAYS = 365;

interface AlertRuleFormProps {
  onSubmit: (payload: AlertRuleCreateRequest) => Promise<boolean | void> | boolean | void;
  isSubmitting?: boolean;
  /**
   * Result of a failed create request, shown inside the form block (for example an ApiErrorAlert with 重試).
   * As a function it receives `retrySubmit`, which re-submits the form with its current values
   * (same validation and success reset as pressing 建立), so a retry never sends a stale payload.
   */
  submitError?: React.ReactNode | ((retrySubmit: () => void) => React.ReactNode);
}

type ParameterField =
  | 'price' | 'changePct' | 'multiplier' | 'window' | 'period' | 'threshold'
  | 'fastPeriod' | 'slowPeriod' | 'signalPeriod' | 'kPeriod' | 'dPeriod' | 'minDrop';
type FormField = 'target' | ParameterField | 'marketLightStatuses';

/** Fields each rule type validates, in form order. */
const PARAMETER_FIELDS_BY_TYPE: Partial<Record<AlertType, ParameterField[]>> = {
  price_cross: ['price'],
  price_change_percent: ['changePct'],
  volume_spike: ['multiplier'],
  ma_price_cross: ['window'],
  rsi_threshold: ['period', 'threshold'],
  macd_cross: ['fastPeriod', 'slowPeriod', 'signalPeriod'],
  kdj_cross: ['period', 'kPeriod', 'dPeriod'],
  cci_threshold: ['period', 'threshold'],
  market_light_score_drop: ['minDrop'],
};

const FORM_FIELD_ORDER: FormField[] = [
  'target', 'price', 'changePct', 'multiplier', 'window', 'period', 'threshold',
  'fastPeriod', 'slowPeriod', 'signalPeriod', 'kPeriod', 'dPeriod', 'marketLightStatuses', 'minDrop',
];

function isPortfolioScope(scope: AlertTargetScope): boolean {
  return scope === 'portfolio_holdings' || scope === 'portfolio_account';
}

function defaultAlertTypeForScope(scope: AlertTargetScope): AlertType {
  if (scope === 'market') return 'market_light_status';
  return scope === 'portfolio_account' ? 'portfolio_stop_loss' : 'price_cross';
}

function optionsForScope(scope: AlertTargetScope, language: UiLanguage) {
  if (scope === 'market') return ALERT_MARKET_TYPE_OPTIONS[language];
  return scope === 'portfolio_account' ? ALERT_PORTFOLIO_TYPE_OPTIONS[language] : ALERT_SYMBOL_TYPE_OPTIONS[language];
}

export const AlertRuleForm: React.FC<AlertRuleFormProps> = ({ onSubmit, isSubmitting = false, submitError }) => {
  const { language } = useUiLanguage();
  const text = ALERT_FORM_TEXT[language];
  const [name, setName] = useState('');
  const [targetScope, setTargetScope] = useState<AlertTargetScope>('single_symbol');
  const [target, setTarget] = useState('');
  const [portfolioTarget, setPortfolioTarget] = useState('all');
  const [marketRegion, setMarketRegion] = useState<MarketRegion>('us');
  const [accounts, setAccounts] = useState<PortfolioAccountItem[]>([]);
  const [accountsError, setAccountsError] = useState<string | null>(null);
  const [alertType, setAlertType] = useState<AlertType>('price_cross');
  const [severity, setSeverity] = useState<AlertSeverity>('warning');
  const [enabled, setEnabled] = useState(true);
  const [priceDirection, setPriceDirection] = useState<'above' | 'below'>('above');
  const [changeDirection, setChangeDirection] = useState<'up' | 'down'>('up');
  const [thresholdDirection, setThresholdDirection] = useState<'above' | 'below'>('above');
  const [crossDirection, setCrossDirection] = useState<'bullish_cross' | 'bearish_cross'>('bullish_cross');
  const [stopLossMode, setStopLossMode] = useState<PortfolioStopLossMode>('near');
  const [price, setPrice] = useState('');
  const [changePct, setChangePct] = useState('');
  const [multiplier, setMultiplier] = useState('');
  const [window, setWindow] = useState('20');
  const [period, setPeriod] = useState('12');
  const [threshold, setThreshold] = useState('');
  const [fastPeriod, setFastPeriod] = useState('12');
  const [slowPeriod, setSlowPeriod] = useState('26');
  const [signalPeriod, setSignalPeriod] = useState('9');
  const [kPeriod, setKPeriod] = useState('3');
  const [dPeriod, setDPeriod] = useState('3');
  const [marketLightStatuses, setMarketLightStatuses] = useState<MarketLightStatus[]>(['red', 'yellow']);
  const [minDrop, setMinDrop] = useState('10');
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<FormField, string>>>({});
  const formId = useId();
  const formDomId = `${formId}-form`;
  /** 重試: submit the form again with its current values (same validation and success reset as 建立). */
  const retrySubmit = useCallback(() => {
    (document.getElementById(formDomId) as HTMLFormElement | null)?.requestSubmit();
  }, [formDomId]);
  const fieldId = (field: FormField) => `${formId}-${field}`;

  useEffect(() => {
    if (!isPortfolioScope(targetScope)) return undefined;
    let cancelled = false;
    void portfolioApi.getAccounts(false)
      .then((response) => {
        if (cancelled) return;
        setAccounts(response.accounts ?? []);
        setAccountsError(null);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setAccounts([]);
        setAccountsError(error instanceof Error ? error.message : text.accountLoadFailed);
      });
    return () => {
      cancelled = true;
    };
  }, [targetScope, text.accountLoadFailed]);

  const alertTypeOptions = useMemo(() => optionsForScope(targetScope, language), [language, targetScope]);
  const portfolioTargetOptions = useMemo(() => [
    { value: 'all', label: text.allAccounts },
    ...accounts.map((account) => ({
      value: String(account.id),
      label: `${account.name} #${account.id}`,
    })),
  ], [accounts, text.allAccounts]);

  const resetParameters = (nextType: AlertType) => {
    if (nextType === 'price_cross') {
      setPriceDirection('above');
      setPrice('');
    } else if (nextType === 'price_change_percent') {
      setChangeDirection('up');
      setChangePct('');
    } else if (nextType === 'volume_spike') {
      setMultiplier('');
    } else if (nextType === 'ma_price_cross') {
      setThresholdDirection('above');
      setWindow('20');
    } else if (nextType === 'rsi_threshold') {
      setThresholdDirection('above');
      setPeriod('12');
      setThreshold('');
    } else if (nextType === 'macd_cross') {
      setCrossDirection('bullish_cross');
      setFastPeriod('12');
      setSlowPeriod('26');
      setSignalPeriod('9');
    } else if (nextType === 'kdj_cross') {
      setCrossDirection('bullish_cross');
      setPeriod('9');
      setKPeriod('3');
      setDPeriod('3');
    } else if (nextType === 'cci_threshold') {
      setThresholdDirection('above');
      setPeriod('14');
      setThreshold('');
    } else if (nextType === 'portfolio_stop_loss') {
      setStopLossMode('near');
    } else if (nextType === 'market_light_status') {
      setMarketLightStatuses(['red', 'yellow']);
    } else if (nextType === 'market_light_score_drop') {
      setMinDrop('10');
    }
  };

  const toggleMarketLightStatus = (status: MarketLightStatus) => {
    setMarketLightStatuses((current) => (
      current.includes(status)
        ? current.filter((item) => item !== status)
        : [...current, status]
    ));
    // Choosing any status makes the group valid again.
    if (!marketLightStatuses.includes(status) && fieldErrors.marketLightStatuses) {
      setFieldErrors((current) => {
        const next = { ...current };
        delete next.marketLightStatuses;
        return next;
      });
    }
  };

  const periodLabel = alertType === 'kdj_cross' ? text.kdjPeriod : alertType === 'cci_threshold' ? text.cciPeriod : text.rsiPeriod;
  const thresholdLabel = alertType === 'cci_threshold' ? text.cciThreshold : text.rsiThreshold;
  const fieldValues: Record<ParameterField, string> = {
    price, changePct, multiplier, window, period, threshold, fastPeriod, slowPeriod, signalPeriod, kPeriod, dPeriod, minDrop,
  };

  const positiveNumberError = (value: string, label: string): string | null => {
    const parsed = Number(value);
    if (value.trim() === '') return formatUiText(text.required, { label });
    return Number.isFinite(parsed) && parsed > 0 ? null : formatUiText(text.positiveNumber, { label });
  };

  const integerRangeError = (value: string, label: string, min = 2, max = 250): string | null => {
    const parsed = Number(value);
    return value.trim() !== '' && Number.isInteger(parsed) && parsed >= min && parsed <= max
      ? null
      : formatUiText(text.integerRange, { label, min, max });
  };

  const finiteNumberError = (value: string, label: string): string | null => {
    if (value.trim() === '') return formatUiText(text.required, { label });
    return Number.isFinite(Number(value)) ? null : formatUiText(text.finiteNumber, { label });
  };

  /** The error text for one parameter field of the current rule type, or null when the value is valid. */
  const validateParameter = (field: ParameterField, value: string): string | null => {
    switch (field) {
      case 'price': return positiveNumberError(value, text.priceThreshold);
      case 'changePct': return positiveNumberError(value, text.changePctThreshold);
      case 'multiplier': return positiveNumberError(value, text.volumeMultiplier);
      case 'minDrop': return positiveNumberError(value, text.scoreDropThreshold);
      case 'window': return integerRangeError(value, text.maWindow);
      case 'period': return integerRangeError(value, periodLabel);
      case 'fastPeriod': return integerRangeError(value, text.fastPeriod);
      case 'slowPeriod': return integerRangeError(value, text.slowPeriod);
      case 'signalPeriod': return integerRangeError(value, text.signalPeriod);
      case 'kPeriod': return integerRangeError(value, text.kPeriod);
      case 'dPeriod': return integerRangeError(value, text.dPeriod);
      case 'threshold': {
        const error = finiteNumberError(value, thresholdLabel);
        if (error || alertType !== 'rsi_threshold') return error;
        const parsed = Number(value);
        return parsed < 0 || parsed > 100 ? text.rsiRange : null;
      }
      default: return null;
    }
  };

  const validateTarget = (value: string): string | null => {
    if (targetScope !== 'single_symbol') return null;
    const targetValidation = validateStockCode(value, language);
    if (targetValidation.valid) return null;
    if (isMainlandAShareCode(value)) return targetValidation.message ?? text.invalidStockCode;
    return language === 'en' ? text.invalidStockCode : (targetValidation.message ?? text.invalidStockCode);
  };

  /** Update a field and, if it was reported invalid, drop its error as soon as the value is valid. */
  const updateField = (field: FormField, value: string, setValue: (next: string) => void) => {
    setValue(value);
    // MACD 的「快線 < 慢線」錯誤掛在慢線欄位，但改快線或慢線任一欄都要重新判斷。
    const isMacdPair = alertType === 'macd_cross' && (field === 'fastPeriod' || field === 'slowPeriod');
    const recheckSlow = isMacdPair && Boolean(fieldErrors.slowPeriod);
    if (!fieldErrors[field] && !recheckSlow) return;
    const errors: Partial<Record<FormField, string | null>> = {};
    if (fieldErrors[field]) {
      errors[field] = field === 'target' ? validateTarget(value) : field === 'marketLightStatuses' ? null : validateParameter(field, value);
    }
    if (recheckSlow) {
      const fast = field === 'fastPeriod' ? value : fastPeriod;
      const slow = field === 'slowPeriod' ? value : slowPeriod;
      errors.slowPeriod = validateParameter('slowPeriod', slow)
        ?? (validateParameter('fastPeriod', fast) === null && Number(fast) >= Number(slow) ? text.fastLessThanSlow : null);
    }
    setFieldErrors((current) => {
      const next = { ...current };
      for (const [key, error] of Object.entries(errors) as Array<[FormField, string | null]>) {
        if (error) next[key] = error;
        else delete next[key];
      }
      return next;
    });
  };

  const fieldProps = (field: FormField) => ({
    id: fieldId(field),
    error: fieldErrors[field],
  });

  const requiredBarsError = (label: string, requiredBars: number): string | null => (
    requiredBars > MAX_REQUESTED_DAYS
      ? formatUiText(text.requiredBarsLimit, { label, requiredBars, max: MAX_REQUESTED_DAYS })
      : null
  );

  const buildParameters = (): AlertRuleCreateRequest['parameters'] => {
    if (alertType === 'price_cross') return { direction: priceDirection, price: Number(price) };
    if (alertType === 'price_change_percent') return { direction: changeDirection, changePct: Number(changePct) };
    if (alertType === 'volume_spike') return { multiplier: Number(multiplier) };
    if (alertType === 'ma_price_cross') return { direction: thresholdDirection, window: Number(window) };
    if (alertType === 'rsi_threshold') return { direction: thresholdDirection, period: Number(period), threshold: Number(threshold) };
    if (alertType === 'macd_cross') {
      return {
        direction: crossDirection,
        fastPeriod: Number(fastPeriod),
        slowPeriod: Number(slowPeriod),
        signalPeriod: Number(signalPeriod),
      };
    }
    if (alertType === 'kdj_cross') {
      return { direction: crossDirection, period: Number(period), kPeriod: Number(kPeriod), dPeriod: Number(dPeriod) };
    }
    if (alertType === 'cci_threshold') return { direction: thresholdDirection, period: Number(period), threshold: Number(threshold) };
    if (alertType === 'portfolio_stop_loss') return { mode: stopLossMode };
    if (alertType === 'market_light_status') return { statuses: marketLightStatuses };
    if (alertType === 'market_light_score_drop') return { minDrop: Number(minDrop) };
    return {};
  };

  /** Every invalid field at once (in form order), plus a form-level error for cross-field limits. */
  const validateForm = (): { errors: Partial<Record<FormField, string>>; formLevel: string | null } => {
    const errors: Partial<Record<FormField, string>> = {};
    const targetError = validateTarget(target);
    if (targetError) errors.target = targetError;
    for (const field of PARAMETER_FIELDS_BY_TYPE[alertType] ?? []) {
      const error = validateParameter(field, fieldValues[field]);
      if (error) errors[field] = error;
    }
    if (alertType === 'market_light_status' && marketLightStatuses.length === 0) {
      errors.marketLightStatuses = text.noMarketStatus;
    }
    let formLevel: string | null = null;
    if (Object.keys(errors).length === 0 && alertType === 'macd_cross') {
      if (Number(fastPeriod) >= Number(slowPeriod)) errors.slowPeriod = text.fastLessThanSlow;
      else formLevel = requiredBarsError('MACD', Number(slowPeriod) + Number(signalPeriod) + 1);
    }
    if (Object.keys(errors).length === 0 && alertType === 'kdj_cross') {
      formLevel = requiredBarsError('KDJ', Number(period) + Number(kPeriod) + Number(dPeriod) + 1);
    }
    return { errors, formLevel };
  };

  const handleScopeChange = (value: string) => {
    const nextScope = value as AlertTargetScope;
    const nextType = defaultAlertTypeForScope(nextScope);
    setTargetScope(nextScope);
    setAlertType(nextType);
    setPortfolioTarget('all');
    setMarketRegion('us');
    resetParameters(nextType);
    setFormError(null);
    setFieldErrors({});
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const { errors, formLevel } = validateForm();
    setFieldErrors(errors);
    const firstInvalid = FORM_FIELD_ORDER.find((field) => errors[field]);
    if (firstInvalid) {
      setFormError(null);
      // Focus the first invalid field instead of leaving it on the page body.
      document.getElementById(fieldId(firstInvalid))?.focus();
      return;
    }
    if (formLevel) {
      setFormError(formLevel);
      return;
    }

    let resolvedTarget = target.trim();
    if (targetScope === 'single_symbol') {
      resolvedTarget = validateStockCode(target, language).normalized;
    } else if (targetScope === 'watchlist') {
      resolvedTarget = 'default';
    } else if (targetScope === 'market') {
      resolvedTarget = marketRegion;
    } else {
      resolvedTarget = portfolioTarget;
    }

    const parameters = buildParameters();

    setFormError(null);
    const submitted = await onSubmit({
      name: name.trim() || undefined,
      targetScope,
      target: resolvedTarget,
      alertType,
      parameters,
      severity,
      enabled,
    });
    if (submitted === false) return;
    setName('');
    setTarget('');
    setPortfolioTarget('all');
    setMarketRegion('us');
    setPrice('');
    setChangePct('');
    setMultiplier('');
    setWindow('20');
    setPeriod('12');
    setThreshold('');
    setFastPeriod('12');
    setSlowPeriod('26');
    setSignalPeriod('9');
    setKPeriod('3');
    setDPeriod('3');
    setMarketLightStatuses(['red', 'yellow']);
    setMinDrop('10');
    resetParameters(alertType);
    setEnabled(true);
  };

  const renderTargetControl = () => {
    if (targetScope === 'single_symbol') {
      return (
        <Input
          label={text.targetCode}
          value={target}
          {...fieldProps('target')}
          onChange={(event) => updateField('target', event.target.value, setTarget)}
          placeholder="AAPL / HK00700 / 2330.TW"
          disabled={isSubmitting}
        />
      );
    }
    if (targetScope === 'watchlist') {
      return (
        <Input
          label={text.target}
          value="default"
          onChange={() => undefined}
          disabled
        />
      );
    }
    if (targetScope === 'market') {
      return (
        <Select
          label={text.marketRegion}
          value={marketRegion}
          options={ALERT_MARKET_REGION_OPTIONS[language]}
          disabled={isSubmitting}
          onChange={(value) => setMarketRegion(value as MarketRegion)}
        />
      );
    }
    return (
      <div className="space-y-2">
        <Select
          label={text.account}
          value={portfolioTarget}
          options={portfolioTargetOptions}
          disabled={isSubmitting}
          onChange={setPortfolioTarget}
        />
        {accountsError ? <p role="alert" className="text-xs text-warning">{accountsError}</p> : null}
      </div>
    );
  };

  return (
    <DeskPanel title={text.cardTitle}>
      <form
        id={formDomId}
        className="space-y-4 px-4 pb-4 [&_input]:rounded-[var(--radius)] [&_select]:rounded-[var(--radius)]"
        noValidate onSubmit={(event) => void handleSubmit(event)}>
        <div className="grid gap-4 md:grid-cols-2">
          <Input
            label={text.ruleName}
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder={text.ruleNamePlaceholder}
            disabled={isSubmitting}
          />
          <Select
            label={text.targetScope}
            value={targetScope}
            options={ALERT_TARGET_SCOPE_OPTIONS[language]}
            disabled={isSubmitting}
            onChange={handleScopeChange}
          />
          {renderTargetControl()}
          <Select
            label={text.ruleType}
            value={alertType}
            options={alertTypeOptions}
            disabled={isSubmitting}
            onChange={(value) => {
              const nextType = value as AlertType;
              setAlertType(nextType);
              resetParameters(nextType);
              setFieldErrors({});
              setFormError(null);
            }}
          />
          <Select
            label={text.severity}
            value={severity}
            options={ALERT_SEVERITY_OPTIONS[language]}
            disabled={isSubmitting}
            onChange={(value) => setSeverity(value as AlertSeverity)}
          />
        </div>

        {alertType === 'price_cross' ? (
          <div className="grid gap-4 md:grid-cols-2">
            <Select
              label={text.direction}
              value={priceDirection}
              options={ALERT_PRICE_DIRECTION_OPTIONS[language]}
              disabled={isSubmitting}
              onChange={(value) => setPriceDirection(value as 'above' | 'below')}
            />
            <Input
              label={text.priceThreshold}
              type="number"
              min="0"
              step="0.0001"
              value={price}
              {...fieldProps('price')}
              onChange={(event) => updateField('price', event.target.value, setPrice)}
              disabled={isSubmitting}
            />
          </div>
        ) : null}

        {alertType === 'price_change_percent' ? (
          <div className="grid gap-4 md:grid-cols-2">
            <Select
              label={text.direction}
              value={changeDirection}
              options={ALERT_CHANGE_DIRECTION_OPTIONS[language]}
              disabled={isSubmitting}
              onChange={(value) => setChangeDirection(value as 'up' | 'down')}
            />
            <Input
              label={text.changePctThreshold}
              type="number"
              min="0"
              step="0.01"
              value={changePct}
              {...fieldProps('changePct')}
              onChange={(event) => updateField('changePct', event.target.value, setChangePct)}
              disabled={isSubmitting}
            />
          </div>
        ) : null}

        {alertType === 'volume_spike' ? (
          <Input
            label={text.volumeMultiplier}
            type="number"
            min="0"
            step="0.01"
            value={multiplier}
            {...fieldProps('multiplier')}
              onChange={(event) => updateField('multiplier', event.target.value, setMultiplier)}
            disabled={isSubmitting}
          />
        ) : null}

        {alertType === 'ma_price_cross' ? (
          <div className="grid gap-4 md:grid-cols-2">
            <Select
              label={text.maDirection}
              value={thresholdDirection}
              options={ALERT_THRESHOLD_DIRECTION_OPTIONS[language]}
              disabled={isSubmitting}
              onChange={(value) => setThresholdDirection(value as 'above' | 'below')}
            />
            <Input
              label={text.maWindow}
              type="number"
              min="2"
              max="250"
              step="1"
              value={window}
              {...fieldProps('window')}
              onChange={(event) => updateField('window', event.target.value, setWindow)}
              disabled={isSubmitting}
            />
          </div>
        ) : null}

        {alertType === 'rsi_threshold' ? (
          <div className="grid gap-4 md:grid-cols-3">
            <Select
              label={text.thresholdDirection}
              value={thresholdDirection}
              options={ALERT_THRESHOLD_DIRECTION_OPTIONS[language]}
              disabled={isSubmitting}
              onChange={(value) => setThresholdDirection(value as 'above' | 'below')}
            />
            <Input
              label={text.rsiPeriod}
              type="number"
              min="2"
              max="250"
              step="1"
              value={period}
              {...fieldProps('period')}
              onChange={(event) => updateField('period', event.target.value, setPeriod)}
              disabled={isSubmitting}
            />
            <Input
              label={text.rsiThreshold}
              type="number"
              min="0"
              max="100"
              step="0.01"
              value={threshold}
              {...fieldProps('threshold')}
              onChange={(event) => updateField('threshold', event.target.value, setThreshold)}
              disabled={isSubmitting}
            />
          </div>
        ) : null}

        {alertType === 'macd_cross' ? (
          <div className="grid gap-4 md:grid-cols-4">
            <Select
              label={text.crossDirection}
              value={crossDirection}
              options={ALERT_CROSS_DIRECTION_OPTIONS[language]}
              disabled={isSubmitting}
              onChange={(value) => setCrossDirection(value as 'bullish_cross' | 'bearish_cross')}
            />
            <Input
              label={text.fastPeriod}
              type="number"
              min="2"
              max="250"
              step="1"
              value={fastPeriod}
              {...fieldProps('fastPeriod')}
              onChange={(event) => updateField('fastPeriod', event.target.value, setFastPeriod)}
              disabled={isSubmitting}
            />
            <Input
              label={text.slowPeriod}
              type="number"
              min="2"
              max="250"
              step="1"
              value={slowPeriod}
              {...fieldProps('slowPeriod')}
              onChange={(event) => updateField('slowPeriod', event.target.value, setSlowPeriod)}
              disabled={isSubmitting}
            />
            <Input
              label={text.signalPeriod}
              type="number"
              min="2"
              max="250"
              step="1"
              value={signalPeriod}
              {...fieldProps('signalPeriod')}
              onChange={(event) => updateField('signalPeriod', event.target.value, setSignalPeriod)}
              disabled={isSubmitting}
            />
          </div>
        ) : null}

        {alertType === 'kdj_cross' ? (
          <div className="grid gap-4 md:grid-cols-4">
            <Select
              label={text.crossDirection}
              value={crossDirection}
              options={ALERT_CROSS_DIRECTION_OPTIONS[language]}
              disabled={isSubmitting}
              onChange={(value) => setCrossDirection(value as 'bullish_cross' | 'bearish_cross')}
            />
            <Input
              label={text.kdjPeriod}
              type="number"
              min="2"
              max="250"
              step="1"
              value={period}
              {...fieldProps('period')}
              onChange={(event) => updateField('period', event.target.value, setPeriod)}
              disabled={isSubmitting}
            />
            <Input
              label={text.kPeriod}
              type="number"
              min="2"
              max="250"
              step="1"
              value={kPeriod}
              {...fieldProps('kPeriod')}
              onChange={(event) => updateField('kPeriod', event.target.value, setKPeriod)}
              disabled={isSubmitting}
            />
            <Input
              label={text.dPeriod}
              type="number"
              min="2"
              max="250"
              step="1"
              value={dPeriod}
              {...fieldProps('dPeriod')}
              onChange={(event) => updateField('dPeriod', event.target.value, setDPeriod)}
              disabled={isSubmitting}
            />
          </div>
        ) : null}

        {alertType === 'cci_threshold' ? (
          <div className="grid gap-4 md:grid-cols-3">
            <Select
              label={text.thresholdDirection}
              value={thresholdDirection}
              options={ALERT_THRESHOLD_DIRECTION_OPTIONS[language]}
              disabled={isSubmitting}
              onChange={(value) => setThresholdDirection(value as 'above' | 'below')}
            />
            <Input
              label={text.cciPeriod}
              type="number"
              min="2"
              max="250"
              step="1"
              value={period}
              {...fieldProps('period')}
              onChange={(event) => updateField('period', event.target.value, setPeriod)}
              disabled={isSubmitting}
            />
            <Input
              label={text.cciThreshold}
              type="number"
              step="0.01"
              value={threshold}
              {...fieldProps('threshold')}
              onChange={(event) => updateField('threshold', event.target.value, setThreshold)}
              disabled={isSubmitting}
            />
          </div>
        ) : null}

        {alertType === 'portfolio_stop_loss' ? (
          <Select
            label={text.stopLossMode}
            value={stopLossMode}
            options={ALERT_STOP_LOSS_MODE_OPTIONS[language]}
            disabled={isSubmitting}
            onChange={(value) => setStopLossMode(value as PortfolioStopLossMode)}
          />
        ) : null}

        {alertType === 'market_light_status' ? (
          <div
            role="group"
            id={fieldId('marketLightStatuses')}
            tabIndex={-1}
            aria-labelledby={`${fieldId('marketLightStatuses')}-label`}
            aria-invalid={fieldErrors.marketLightStatuses ? true : undefined}
            aria-describedby={fieldErrors.marketLightStatuses ? `${fieldId('marketLightStatuses')}-error` : undefined}
            className="space-y-2"
          >
            <div id={`${fieldId('marketLightStatuses')}-label`} className="text-sm font-medium text-foreground">{text.triggerStatus}</div>
            <div className="grid gap-3 sm:grid-cols-2">
              {ALERT_MARKET_LIGHT_STATUS_OPTIONS[language].map((option) => (
                <Checkbox
                  key={option.value}
                  label={option.label}
                  checked={marketLightStatuses.includes(option.value)}
                  disabled={isSubmitting}
                  onChange={() => toggleMarketLightStatus(option.value)}
                />
              ))}
            </div>
            {fieldErrors.marketLightStatuses ? (
              <p id={`${fieldId('marketLightStatuses')}-error`} role="alert" className="text-xs text-danger">
                {fieldErrors.marketLightStatuses}
              </p>
            ) : null}
          </div>
        ) : null}

        {alertType === 'market_light_score_drop' ? (
          <Input
            label={text.scoreDropThreshold}
            type="number"
            min="0"
            max="100"
            step="1"
            value={minDrop}
            {...fieldProps('minDrop')}
              onChange={(event) => updateField('minDrop', event.target.value, setMinDrop)}
            disabled={isSubmitting}
          />
        ) : null}

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Checkbox
            label={text.enableAfterCreate}
            checked={enabled}
            onChange={(event) => setEnabled(event.target.checked)}
            disabled={isSubmitting}
          />
          <Button type="submit" className="rounded-[var(--radius)]" isLoading={isSubmitting} loadingText={text.creating}>
            {text.create}
          </Button>
        </div>
        {formError ? <p role="alert" className="text-sm text-danger">{formError}</p> : null}
        {typeof submitError === 'function' ? submitError(retrySubmit) : submitError}
      </form>
    </DeskPanel>
  );
};
