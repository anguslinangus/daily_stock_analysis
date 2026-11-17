import type React from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useUiLanguage } from '../../contexts/UiLanguageContext';
import { ConfirmDialog } from '../common/ConfirmDialog';

type LogoutConfirmDialogProps = {
  isOpen: boolean;
  onCancel: () => void;
  /** Runs right before logout starts (e.g. to close a navigation surface). */
  onConfirmed?: () => void;
};

/**
 * Shared logout confirmation used by the desktop rail and the phone 「更多」 sheet. On the settings
 * route it warns that unsaved drafts are discarded.
 */
export const LogoutConfirmDialog: React.FC<LogoutConfirmDialogProps> = ({ isOpen, onCancel, onConfirmed }) => {
  const { logout } = useAuth();
  const location = useLocation();
  const { t } = useUiLanguage();

  return (
    <ConfirmDialog
      isOpen={isOpen}
      title={t('layout.logoutTitle')}
      message={t(/^\/settings\/?$/.test(location.pathname) ? 'layout.logoutSettingsMessage' : 'layout.logoutMessage')}
      confirmText={t('layout.logoutConfirm')}
      cancelText={t('common.cancel')}
      isDanger
      onConfirm={() => {
        onConfirmed?.();
        void logout();
      }}
      onCancel={onCancel}
    />
  );
};
