import type React from 'react';
import { useEffect } from 'react';
import { Home } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button, EmptyState } from '../components/common';
import { useUiLanguage } from '../contexts/UiLanguageContext';

const NotFoundPage: React.FC = () => {
  const navigate = useNavigate();
  const { t } = useUiLanguage();

  useEffect(() => {
    document.title = t('notFound.pageTitle');
  }, [t]);

  return (
    <div className="max-w-xl">
      <EmptyState
        variant="desk"
        data-testid="not-found-page"
        titleAs="h1"
        title={t('notFound.title')}
        description={t('notFound.description')}
        action={(
          <Button type="button" variant="secondary" className="rounded-[var(--radius)]" onClick={() => navigate('/')}>
            <Home className="h-4 w-4" aria-hidden="true" />
            {t('notFound.backHome')}
          </Button>
        )}
      />
    </div>
  );
};

export default NotFoundPage;
