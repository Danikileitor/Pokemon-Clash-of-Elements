/**
 * Combates con ticket: el servidor decide los rivales y calcula las recompensas (funciones `start_wild_encounter`,
 * `start_duel`, `claim_battle` y `recruit_from_ticket` en Supabase). El cliente solo cuenta cómo acabó el combate.
 */
import { supabase } from '@/lib/supabase';
import type { PartyRow } from '@/data/battleData';
import type { Ailment } from '@/battle/engine';

function client() {
  if (!supabase) throw new Error('Supabase no está configurado.');
  return supabase;
}

export interface TicketEnemy {
  speciesId: number;
  level: number;
  /** Solo en duelos de jefe: movimientos (slugs de PokéAPI), habilidad y objeto fijados por el servidor. */
  moves?: string[];
  ability?: string;
  heldItem?: string;
  /** Rival de jefe: se muestra más grande y con su propia presentación. */
  boss?: boolean;
}

export interface BattleTicket {
  id: string;
  enemies: TicketEnemy[];
}

interface RawEnemy {
  species_id: number;
  level: number;
  moves?: string[];
  ability?: string;
  held_item?: string;
  boss?: boolean;
}

export const toEnemies = (list: RawEnemy[]): TicketEnemy[] =>
  list.map((e) => ({
    speciesId: e.species_id,
    level: e.level,
    ...(e.moves ? { moves: e.moves } : {}),
    ...(e.ability ? { ability: e.ability } : {}),
    ...(e.held_item ? { heldItem: e.held_item } : {}),
    ...(e.boss ? { boss: true } : {}),
  }));

function parseTicket(data: unknown): BattleTicket {
  const d = data as { ticket: string; enemies: RawEnemy[] } | null;
  if (!d?.ticket || !Array.isArray(d.enemies)) throw new Error('Respuesta de combate no válida.');
  return { id: d.ticket, enemies: toEnemies(d.enemies) };
}

/** Pide un encuentro salvaje para la partida (el servidor elige especies y niveles según la zona). */
export async function startWildTicket(saveId: string): Promise<BattleTicket> {
  const { data, error } = await client().rpc('start_wild_encounter', { p_save: saveId });
  if (error) throw new Error(error.message);
  return parseTicket(data);
}

/** Pide un duelo guionizado (los rivales los fija el servidor). */
export async function startDuelTicket(saveId: string, duelId: string): Promise<BattleTicket> {
  const { data, error } = await client().rpc('start_duel', { p_save: saveId, p_duel: duelId });
  if (error) throw new Error(error.message);
  return parseTicket(data);
}

export type BattleOutcome = 'win' | 'loss' | 'flee';

/** Cómo acabó cada miembro del equipo. `shares`: seguía en pie en el campo y se reparte la experiencia. */
export interface TeamReport {
  id: string;
  hp: number;
  status: Ailment | null;
  heldItem: string | null;
  shares: boolean;
}

export interface MemberResult {
  id: string;
  levelBefore: number;
  level: number;
  expGain: number;
  hp: number;
  status: Ailment | null;
  friendship: number;
}

export interface RecruitOffer {
  /** Posición en la lista del servidor (se usa para reclutar). */
  index: number;
  speciesId: number;
  level: number;
}

export interface ClaimResult {
  outcome: BattleOutcome;
  /** Si se pagaron recompensas (un duelo solo paga la primera vez). */
  rewarded: boolean;
  moneyEarned: number;
  /** Esquirlas totales tras el combate. */
  money: number;
  members: MemberResult[];
  loot: Record<string, number>;
  offers: RecruitOffer[];
}

interface RawClaim {
  outcome: BattleOutcome;
  rewarded: boolean;
  money_earned: number;
  money: number;
  members: { id: string; level_before: number; level: number; exp_gain: number; hp: number; status: Ailment | null; friendship: number }[];
  loot: Record<string, number>;
  offers: { species_id: number; level: number; taken: boolean }[];
}

/** Cobra el combate: el servidor calcula experiencia, niveles, amistad, esquirlas, botín y posibles reclutas. */
export async function claimBattle(ticket: string, outcome: BattleOutcome, team: TeamReport[], itemsUsed: Record<string, number>): Promise<ClaimResult> {
  const { data, error } = await client().rpc('claim_battle', {
    p_ticket: ticket,
    p_outcome: outcome,
    p_team: team.map((m) => ({ id: m.id, hp: m.hp, status: m.status, held_item: m.heldItem, shares: m.shares })),
    p_items_used: itemsUsed,
  });
  if (error) throw new Error(error.message);
  const d = data as RawClaim;
  return {
    outcome: d.outcome,
    rewarded: d.rewarded,
    moneyEarned: d.money_earned,
    money: d.money,
    members: d.members.map((m) => ({ id: m.id, levelBefore: m.level_before, level: m.level, expGain: m.exp_gain, hp: m.hp, status: m.status, friendship: m.friendship })),
    loot: d.loot ?? {},
    offers: d.offers.map((o, index) => ({ index, speciesId: o.species_id, level: o.level })),
  };
}

/** Recluta a uno de los que pidieron unirse. Con el equipo lleno hay que indicar a quién se libera. */
export async function recruitFromTicket(ticket: string, offerIndex: number, releaseId?: string): Promise<{ id: string; slot: number }> {
  const { data, error } = await client().rpc('recruit_from_ticket', { p_ticket: ticket, p_offer: offerIndex, p_release: releaseId ?? null });
  if (error) throw new Error(error.message);
  return data as { id: string; slot: number };
}

/** Vuelve a leer el equipo guardado (sin cargar movimientos ni estadísticas), para sincronizar tras cobrar. */
export async function fetchPartyRows(saveId: string): Promise<PartyRow[]> {
  const { data, error } = await client()
    .from('party_members')
    .select('id, slot, species_id, level, exp, current_hp, status, nickname, held_item, friendship')
    .eq('save_id', saveId)
    .order('slot');
  if (error) throw new Error(error.message);
  return data.map((m) => ({
    id: m.id,
    slot: m.slot,
    speciesId: m.species_id,
    level: m.level,
    exp: m.exp,
    hp: m.current_hp,
    status: (m.status as Ailment | null) ?? null,
    nickname: m.nickname,
    heldItem: m.held_item as string | null,
    friendship: m.friendship,
  }));
}
