import type React from 'react';
import { Button, InlineAlert } from '../common';
import { cn } from '../../utils/cn';

interface SettingsAlertProps {
  title: string;
  message: string;
  variant?: 'error' | 'success' | 'warning';
  presentation?: 'inline' | 'toast';
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
}

const variantMap: Record<NonNullable<SettingsAlertProps['variant']>, 'danger' | 'success' | 'warning'> = {
  error: 'danger',
  success: 'success',
  warning: 'warning',
};

// Toasts share one neutral floating surface; the variant's semantic colour comes from the alert's own tone styles.
const TOAST_PRESENTATION_STYLE = 'relative overflow-hidden bg-card/95 text-foreground shadow-soft-card-strong backdrop-blur-sm';

export const SettingsAlert: React.FC<SettingsAlertProps> = ({
  title,
  message,
  variant = 'error',
  presentation = 'inline',
  actionLabel,
  onAction,
  className = '',
}) => {
  const presentationClassName = presentation === 'toast' ? TOAST_PRESENTATION_STYLE : '';

  return (
    <InlineAlert
      title={title}
      message={message}
      variant={variantMap[variant]}
      className={cn(presentationClassName, className)}
      action={actionLabel && onAction ? (
        <Button
          type="button"
          variant="settings-secondary"
          size="xsm"
          onClick={onAction}
        >
          {actionLabel}
        </Button>
      ) : undefined}
    />
  );
};
