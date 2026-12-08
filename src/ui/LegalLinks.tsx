import { useT } from '@/i18n';

/** Enlaces a los textos legales (visibles sin iniciar sesión, como exige la verificación de Google). */
export function LegalLinks() {
  const t = useT();
  return (
    <nav className="legal-links" aria-label={t('legal.nav')}>
      <a href={t('legal.privacyPath')}>{t('legal.privacy')}</a>
      <span aria-hidden="true">·</span>
      <a href={t('legal.termsPath')}>{t('legal.terms')}</a>
    </nav>
  );
}
