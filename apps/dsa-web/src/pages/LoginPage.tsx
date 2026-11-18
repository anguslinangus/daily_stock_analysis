import type React from 'react';
import { useState, useEffect } from 'react';
import { Lock, Loader2, ShieldCheck } from "lucide-react";
import { Button, Input } from '../components/common';
import { UiLanguageToggle } from '../components/i18n/UiLanguageToggle';
import { useNavigate, useSearchParams } from 'react-router-dom';
import type { ParsedApiError } from '../api/error';
import { isParsedApiError, localizeParsedApiError } from '../api/error';
import { useAuth } from '../hooks';
import { useUiLanguage } from '../contexts/UiLanguageContext';
import { SettingsAlert } from '../components/settings';
import { resolveLoginRedirect } from '../utils/loginRedirect';

const LoginPage: React.FC = () => {
  const { login, passwordSet, setupState } = useAuth();
  const { language, t } = useUiLanguage();
  const navigate = useNavigate();

  // Set page title
  useEffect(() => {
    document.title = t('login.pageTitle');
  }, [t]);
  const [searchParams] = useSearchParams();
  const redirect = resolveLoginRedirect(searchParams.get('redirect'));

  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | ParsedApiError | null>(null);

  const isFirstTime = setupState === 'no_password' || !passwordSet;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (isFirstTime && password !== passwordConfirm) {
      setError(t('login.passwordMismatch'));
      return;
    }
    setIsSubmitting(true);
    try {
      const result = await login(password, isFirstTime ? passwordConfirm : undefined);
      if (result.success) {
        navigate(redirect, { replace: true });
      } else {
        setError(result.error ?? t('login.loginFailed'));
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background py-12 font-sans">
      <div className="w-[calc(100%-32px)] min-[400px]:w-[360px]">
        <div className="mb-8 flex items-end justify-between gap-3">
          <div className="min-w-0">
            <p className="font-mono text-2xl font-semibold leading-8 text-foreground">DSA</p>
            <p className="text-sm text-secondary-text">{t('login.tagline')}</p>
          </div>
          <UiLanguageToggle />
        </div>

        <div className="rounded-[var(--radius)] border border-border bg-card p-6">
          <div className="mb-6">
            <h1 className="flex items-center gap-2 text-xl font-semibold text-foreground">
              {isFirstTime ? (
                <>
                  <ShieldCheck className="h-5 w-5 text-success" aria-hidden="true" />
                  <span>{t('login.setupTitle')}</span>
                </>
              ) : (
                <>
                  <Lock className="h-5 w-5 text-secondary-text" aria-hidden="true" />
                  <span>{t('login.adminLogin')}</span>
                </>
              )}
            </h1>
            <p className="mt-2 text-sm text-secondary-text">
              {isFirstTime
                ? t('login.setupDescription')
                : t('login.loginDescription')}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-4">
              <Input
                id="password"
                type="password"
                appearance="login"
                allowTogglePassword
                iconType="password"
                label={isFirstTime ? t('login.adminPassword') : t('login.loginPassword')}
                placeholder={isFirstTime ? t('login.setupPasswordPlaceholder') : t('login.loginPasswordPlaceholder')}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={isSubmitting}
                autoFocus
                autoComplete={isFirstTime ? 'new-password' : 'current-password'}
              />

              {isFirstTime && (
                <Input
                  id="passwordConfirm"
                  type="password"
                  appearance="login"
                  allowTogglePassword
                  iconType="password"
                  label={t('login.confirmPassword')}
                  placeholder={t('login.confirmPasswordPlaceholder')}
                  value={passwordConfirm}
                  onChange={(e) => setPasswordConfirm(e.target.value)}
                  disabled={isSubmitting}
                  autoComplete="new-password"
                />
              )}
            </div>

            {error && (
              <SettingsAlert
                title={isFirstTime ? t('login.setupFailed') : t('login.validationFailed')}
                message={isParsedApiError(error) ? localizeParsedApiError(error, language).message : error}
                variant="error"
                className="!border-[var(--login-error-border)] !bg-[var(--login-error-bg)] !text-[var(--login-error-text)]"
              />
            )}

            <Button
              type="submit"
              variant="primary"
              size="lg"
              className="h-11 w-full rounded-[var(--radius)] font-medium"
              disabled={isSubmitting}
            >
              <span className="flex items-center justify-center gap-2">
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 motion-safe:animate-spin" aria-hidden="true" />
                    <span>{isFirstTime ? t('login.setupSubmitting') : t('login.loginSubmitting')}</span>
                  </>
                ) : (
                  <span>{isFirstTime ? t('login.setupSubmit') : t('login.loginSubmit')}</span>
                )}
              </span>
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
