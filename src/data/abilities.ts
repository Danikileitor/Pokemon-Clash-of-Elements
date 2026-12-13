import { localName } from '@/data/names';
import { useLang } from '@/i18n';
import { pickAbilityIndex } from '@/battle/abilities';
import { supabase } from '@/lib/supabase';

/** Una habilidad lista para usar: su nombre de PokéAPI (el que identifica el efecto), el texto localizado y la descripción. */
export interface AbilityInfo {
  slug: string;
  name: string;
  desc: string | null;
}

interface AbilityRow {
  name: string;
  name_es: string | null;
  name_en: string | null;
  desc_es: string | null;
  desc_en: string | null;
}

/**
 * Habilidades normales de cada especie, por orden de hueco. Si las habilidades aún no se han cargado
 * (npm run seed:abilities) o la consulta falla, devuelve un mapa vacío en vez de romper el combate o el menú.
 */
export async function loadAbilityOptions(speciesIds: number[]): Promise<Map<number, AbilityInfo[]>> {
  const out = new Map<number, AbilityInfo[]>();
  if (speciesIds.length === 0 || !supabase) return out;
  const { data, error } = await supabase
    .from('species_abilities')
    .select('species_id, slot, abilities(name, name_es, name_en, desc_es, desc_en)')
    .in('species_id', [...new Set(speciesIds)])
    .eq('is_hidden', false)
    .order('slot');
  if (error || !data) return out;
  const lang = useLang.getState().lang;
  for (const row of data as unknown as { species_id: number; abilities: AbilityRow | null }[]) {
    if (!row.abilities) continue;
    const a = row.abilities;
    const list = out.get(row.species_id) ?? [];
    list.push({ slug: a.name, name: localName(a), desc: (lang === 'es' ? (a.desc_es ?? a.desc_en) : a.desc_en) ?? null });
    out.set(row.species_id, list);
  }
  return out;
}

/** La habilidad que le toca a un Pokémon concreto (`seed`: su identificador), o null si su especie no tiene datos. */
export function abilityFor(options: AbilityInfo[] | undefined, seed: string): AbilityInfo | null {
  if (!options || options.length === 0) return null;
  return options[pickAbilityIndex(seed, options.length)];
}
