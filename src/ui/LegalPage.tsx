import { useEffect } from 'react';
import { getLegalDoc, type DocKind, type Lang } from '@/legal/content';
import { LEGAL, legalIsIncomplete } from '@/legal/config';

/** Rutas públicas de los textos legales (se sirven sin iniciar sesión). */
export const LEGAL_ROUTES: Record<string, { kind: DocKind; lang: Lang }> = {
  '/privacidad': { kind: 'privacy', lang: 'es' },
  '/privacy': { kind: 'privacy', lang: 'en' },
  '/condiciones': { kind: 'terms', lang: 'es' },
  '/terms': { kind: 'terms', lang: 'en' },
};

export const legalPath = (kind: DocKind, lang: Lang) =>
  Object.entries(LEGAL_ROUTES).find(([, r]) => r.kind === kind && r.lang === lang)![0];

/** Devuelve la ruta legal que corresponde a la URL actual (o null si no es una página legal). */
export function matchLegalRoute(pathname: string) {
  const clean = pathname.replace(/\/+$/, '') || '/';
  return LEGAL_ROUTES[clean.toLowerCase()] ?? null;
}

const LABELS: Record<Lang, { home: string; privacy: string; terms: string; otherLang: string; incomplete: string }> = {
  es: {
    home: 'Volver al juego',
    privacy: 'Política de privacidad',
    terms: 'Condiciones del servicio',
    otherLang: 'English',
    incomplete:
      'Faltan los datos del responsable (VITE_LEGAL_OWNER_NAME y VITE_LEGAL_CONTACT_EMAIL). Configúralos antes de publicar.',
  },
  en: {
    home: 'Back to the game',
    privacy: 'Privacy Policy',
    terms: 'Terms of Service',
    otherLang: 'Español',
    incomplete:
      'The controller details are missing (VITE_LEGAL_OWNER_NAME and VITE_LEGAL_CONTACT_EMAIL). Set them before publishing.',
  },
};

export function LegalPage({ kind, lang }: { kind: DocKind; lang: Lang }) {
  const doc = getLegalDoc(kind, lang);
  const t = LABELS[lang];
  const otherLang: Lang = lang === 'es' ? 'en' : 'es';
  const otherKind: DocKind = kind === 'privacy' ? 'terms' : 'privacy';

  useEffect(() => {
    const previous = document.title;
    document.title = `${doc.title} · ${LEGAL.siteName}`;
    document.documentElement.lang = lang;
    return () => {
      document.title = previous;
      document.documentElement.lang = 'es';
    };
  }, [doc.title, lang]);

  return (
    <div className="legal">
      <article className="legal__page">
        <nav className="legal__nav" aria-label={doc.title}>
          <a href="/">{t.home}</a>
          <a href={legalPath(kind, otherLang)} hrefLang={otherLang} lang={otherLang}>
            {t.otherLang}
          </a>
        </nav>

        {legalIsIncomplete && import.meta.env.DEV && (
          <p className="quiz__msg quiz__msg--error" role="alert">{t.incomplete}</p>
        )}

        <h1>{doc.title}</h1>
        <p className="legal__meta">
          {LEGAL.siteName} · {doc.updatedLabel}: {LEGAL.lastUpdated}
        </p>
        <p>{doc.intro}</p>

        {doc.sections.map((s) => (
          <section key={s.heading}>
            <h2>{s.heading}</h2>
            {s.paragraphs?.map((p, i) => <p key={i}>{p}</p>)}
            {s.list && (
              <ul>
                {s.list.map((item, i) => <li key={i}>{item}</li>)}
              </ul>
            )}
            {s.after?.map((p, i) => <p key={`a${i}`}>{p}</p>)}
          </section>
        ))}

        <footer className="legal__footer">
          <a href={legalPath(otherKind, lang)}>{otherKind === 'privacy' ? t.privacy : t.terms}</a>
          <a href="/">{t.home}</a>
        </footer>
      </article>
    </div>
  );
}
