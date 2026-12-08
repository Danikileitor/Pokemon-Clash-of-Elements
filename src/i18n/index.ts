import { create } from 'zustand';
import { es, type TextKey } from '@/i18n/es';
import { en } from '@/i18n/en';

export type Lang = 'es' | 'en';
export const LANGS: { code: Lang; label: string }[] = [
  { code: 'es', label: 'Español' },
  { code: 'en', label: 'English' },
];

const STORAGE_KEY = 'coe.lang';
const dictionaries: Record<Lang, Record<TextKey, string>> = { es, en };

/** Idioma guardado; si no hay, el del navegador (español si empieza por «es», inglés en otro caso). */
function initialLang(): Lang {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'es' || saved === 'en') return saved;
  } catch {
    /* sin almacenamiento */
  }
  return (navigator.language || 'es').toLowerCase().startsWith('es') ? 'es' : 'en';
}

interface LangState {
  lang: Lang;
  setLang: (lang: Lang) => void;
}

export const useLang = create<LangState>((set) => ({
  lang: initialLang(),
  setLang: (lang) => {
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      /* la elección dura solo esta sesión */
    }
    document.documentElement.lang = lang;
    set({ lang });
  },
}));

document.documentElement.lang = useLang.getState().lang;

export type Params = Record<string, string | number>;

function format(template: string, params?: Params) {
  return params ? template.replace(/\{(\w+)\}/g, (m, k) => (k in params ? String(params[k]) : m)) : template;
}

/** Traduce al idioma actual (úsese fuera de componentes; dentro, `useT` re-renderiza al cambiar de idioma). */
export function t(key: TextKey, params?: Params): string {
  return format(dictionaries[useLang.getState().lang][key], params);
}

/** Función de traducción ligada al idioma actual; el componente se actualiza al cambiarlo. */
export function useT() {
  const lang = useLang((s) => s.lang);
  return (key: TextKey, params?: Params) => format(dictionaries[lang][key], params);
}

export type { TextKey };
