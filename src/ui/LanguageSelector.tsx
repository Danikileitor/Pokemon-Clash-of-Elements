import { LANGS, useLang, useT } from '@/i18n';

/** Selector de idioma fijo en la esquina superior derecha, junto al control de música. */
export function LanguageSelector() {
  const lang = useLang((s) => s.lang);
  const setLang = useLang((s) => s.setLang);
  const t = useT();
  return (
    <div className="lang" role="group" aria-label={t('lang.label')}>
      {LANGS.map((l) => (
        <button
          key={l.code}
          type="button"
          className={lang === l.code ? 'lang__btn lang__btn--on' : 'lang__btn'}
          aria-pressed={lang === l.code}
          lang={l.code}
          title={l.label}
          onClick={() => setLang(l.code)}
        >
          {l.code.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
