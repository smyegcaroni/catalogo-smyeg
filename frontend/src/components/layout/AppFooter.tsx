import { useTranslation } from 'react-i18next';

export function AppFooter() {
  const { t } = useTranslation();

  return (
    <footer className="py-3 text-center text-xs text-muted-foreground">
      <nav aria-label={t('appName')} className="flex items-center justify-center flex-wrap gap-x-1.5">
        <a
          href="https://caroni.org.ve"
          target="_blank"
          rel="noopener noreferrer"
          className="hover:text-foreground transition-colors pointer-coarse:inline-flex pointer-coarse:min-h-11 pointer-coarse:min-w-11 pointer-coarse:items-center pointer-coarse:justify-center"
        >
          {t('footer.projectCaroni')}
        </a>
        <span aria-hidden="true">·</span>
        <span className="readout text-muted-foreground">v{__APP_VERSION__}</span>
      </nav>
    </footer>
  );
}
