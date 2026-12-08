import { supabase } from '@/lib/supabase';
import { useLang, type Lang } from '@/i18n';

/** «thunder-shock» → «Thunder shock». Último recurso cuando aún no hay nombres oficiales cargados. */
export const prettyName = (slug: string) => {
  const s = slug.replace(/-/g, ' ');
  return s.charAt(0).toUpperCase() + s.slice(1);
};

export interface NameSet {
  name: string;
  name_es?: string | null;
  name_en?: string | null;
}

/** Nombre oficial en el idioma pedido (por defecto, el actual): es → en → identificador con formato. */
export function localName(row: NameSet, lang: Lang = useLang.getState().lang): string {
  const official = lang === 'es' ? (row.name_es ?? row.name_en) : row.name_en;
  return official ?? prettyName(row.name);
}

let speciesNames: Promise<Map<number, NameSet>> | null = null;

/** Nombres de todas las especies (se descargan una vez). */
export function loadSpeciesNames(): Promise<Map<number, NameSet>> {
  speciesNames ??= (async () => {
    if (!supabase) throw new Error('Supabase no está configurado.');
    // El servidor corta cada respuesta a 1000 filas: se lee por páginas
    const map = new Map<number, NameSet>();
    for (let from = 0; ; from += 1000) {
      const { data, error } = await supabase
        .from('species')
        .select('id, name, name_es, name_en')
        .order('id')
        .range(from, from + 999);
      if (error) throw new Error(error.message);
      for (const r of data) map.set(r.id, r as NameSet);
      if (data.length < 1000) return map;
    }
  })().catch((e) => {
    speciesNames = null;
    throw e;
  });
  return speciesNames;
}
