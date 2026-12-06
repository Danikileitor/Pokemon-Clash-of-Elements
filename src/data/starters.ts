import { supabase } from '@/lib/supabase';
import type { ElementType, StarterCandidate } from '@/data/types';

interface StarterRow {
  id: number;
  name: string;
  types: ElementType[];
  hp: number;
  attack: number;
  defense: number;
  sp_attack: number;
  sp_defense: number;
  speed: number;
}

/** Carga las especies que pueden ofrecerse como inicial (vista `starter_candidates`). */
export async function fetchStarterCandidates(): Promise<StarterCandidate[]> {
  if (!supabase) {
    throw new Error('Supabase no está configurado (faltan VITE_SUPABASE_URL y VITE_SUPABASE_PUBLISHABLE_KEY).');
  }
  const { data, error } = await supabase
    .from('starter_candidates')
    .select('id, name, types, hp, attack, defense, sp_attack, sp_defense, speed')
    .order('id');
  if (error) throw error;

  return (data as StarterRow[]).map((r) => ({
    id: r.id,
    name: r.name,
    types: r.types,
    stats: {
      hp: r.hp,
      attack: r.attack,
      defense: r.defense,
      spAttack: r.sp_attack,
      spDefense: r.sp_defense,
      speed: r.speed,
    },
  }));
}

/** "mr-mime" -> "Mr Mime" */
export const displayName = (name: string) =>
  name
    .split('-')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
