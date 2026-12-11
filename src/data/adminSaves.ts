import { adminDb } from '@/lib/supabase';
import { logAdmin } from '@/data/admin';
import { maxHpAt, recruitToParty } from '@/data/battleData';
import { changesToPatch, diffFields } from '@/ui/admin/saveEdit';

function client() {
  if (!adminDb) throw new Error('Supabase no está configurado.');
  return adminDb;
}

export interface AdminSaveRow {
  id: string;
  user_id: string;
  username: string | null;
  player_name: string;
  starter_species_id: number | null;
  money: number;
  zone_id: string;
  created_at: string;
  updated_at: string;
}

export interface AdminSaveDetail extends AdminSaveRow {
  story_flags: Record<string, boolean>;
}

export interface AdminMember {
  id: string;
  slot: number;
  species_id: number;
  nickname: string | null;
  level: number;
  exp: number;
  current_hp: number;
  status: string | null;
  held_item: string | null;
  is_starter: boolean;
  story_locked: boolean;
  friendship: number;
}

export interface AdminItem {
  item_id: string;
  quantity: number;
}

const SAVE_COLS = 'id, user_id, player_name, starter_species_id, money, zone_id, created_at, updated_at';
const MEMBER_COLS = 'id, slot, species_id, nickname, level, exp, current_hp, status, held_item, is_starter, story_locked, friendship';
export const LIST_LIMIT = 300;

/** Las partidas de todos los jugadores (la base de datos solo lo permite a administradores) con su nombre de usuario. */
export async function listSaves(): Promise<AdminSaveRow[]> {
  const db = client();
  const { data, error } = await db.from('saves').select(SAVE_COLS).order('updated_at', { ascending: false }).limit(LIST_LIMIT);
  if (error) throw new Error(error.message);
  const ids = [...new Set(data.map((s) => s.user_id))];
  const names = new Map<string, string>();
  if (ids.length > 0) {
    const { data: profiles, error: e2 } = await db.from('profiles').select('id, username').in('id', ids);
    if (e2) throw new Error(e2.message);
    for (const p of profiles) names.set(p.id, p.username);
  }
  return data.map((s) => ({ ...s, username: names.get(s.user_id) ?? null })) as AdminSaveRow[];
}

export async function loadSaveDetail(id: string): Promise<{ save: AdminSaveDetail; team: AdminMember[]; bag: AdminItem[] }> {
  const db = client();
  const [save, team, bag] = await Promise.all([
    db.from('saves').select(`${SAVE_COLS}, story_flags`).eq('id', id).single(),
    db.from('party_members').select(MEMBER_COLS).eq('save_id', id).order('slot'),
    db.from('save_items').select('item_id, quantity').eq('save_id', id).order('item_id'),
  ]);
  if (save.error) throw new Error(save.error.message);
  if (team.error) throw new Error(team.error.message);
  if (bag.error) throw new Error(bag.error.message);
  const { data: profile } = await db.from('profiles').select('username').eq('id', save.data.user_id).maybeSingle();
  return {
    save: { ...(save.data as Omit<AdminSaveDetail, 'username'>), username: profile?.username ?? null, story_flags: (save.data.story_flags ?? {}) as Record<string, boolean> },
    team: team.data as AdminMember[],
    bag: bag.data as AdminItem[],
  };
}

type SaveFields = { player_name: string; money: number; zone_id: string; story_flags: Record<string, boolean> };

/** Guarda solo lo que ha cambiado de la partida y lo anota en el registro. Devuelve los campos cambiados. */
export async function updateSave(id: string, before: SaveFields, after: SaveFields): Promise<string[]> {
  const diff = diffFields(before, after);
  const keys = Object.keys(diff);
  if (keys.length === 0) return [];
  const { error } = await client().from('saves').update(changesToPatch(diff)).eq('id', id);
  if (error) throw new Error(error.message);
  await logAdmin('save.update', { type: 'save', id }, diff);
  return keys;
}

type MemberFields = Pick<AdminMember, 'nickname' | 'level' | 'exp' | 'current_hp' | 'status' | 'held_item' | 'friendship' | 'story_locked' | 'is_starter'>;

export async function updateMember(save: string, id: string, before: MemberFields, after: MemberFields): Promise<string[]> {
  const diff = diffFields(before, after);
  const keys = Object.keys(diff);
  if (keys.length === 0) return [];
  const { error } = await client().from('party_members').update(changesToPatch(diff)).eq('id', id);
  if (error) throw new Error(error.message);
  await logAdmin('member.update', { type: 'party_member', id }, { save, ...diff });
  return keys;
}

/** Cura a un miembro: PS al máximo y sin estado. */
export async function healMember(save: string, m: AdminMember): Promise<void> {
  const max = await maxHpAt(m.species_id, m.level);
  const { error } = await client().from('party_members').update({ current_hp: max, status: null }).eq('id', m.id);
  if (error) throw new Error(error.message);
  await logAdmin('member.heal', { type: 'party_member', id: m.id }, { save, hp: max });
}

/** Añade un Pokémon al primer hueco libre del equipo (como al reclutarlo). */
export async function addMember(save: string, team: AdminMember[], speciesId: number, level: number): Promise<void> {
  const row = await recruitToParty(save, team.map((t) => ({ slot: t.slot })) as never, speciesId, level, client());
  await logAdmin('member.add', { type: 'party_member', id: row.id }, { save, species_id: speciesId, level, slot: row.slot });
}

/** Quita a un miembro del equipo, también si es el inicial o de la historia (función solo para administradores). */
export async function removeMember(save: string, m: AdminMember): Promise<void> {
  const { error } = await client().rpc('admin_remove_party_member', { p_member: m.id });
  if (error) throw new Error(error.message);
  await logAdmin('member.remove', { type: 'party_member', id: m.id }, { save, species_id: m.species_id, level: m.level, slot: m.slot, nickname: m.nickname });
}

export async function setItem(save: string, itemId: string, quantity: number, previous: number | null): Promise<void> {
  const { error } = await client().from('save_items').upsert({ save_id: save, item_id: itemId, quantity }, { onConflict: 'save_id,item_id' });
  if (error) throw new Error(error.message);
  await logAdmin('item.set', { type: 'save', id: save }, { item_id: itemId, from: previous, to: quantity });
}

export async function removeItem(save: string, itemId: string, previous: number): Promise<void> {
  const { error } = await client().from('save_items').delete().eq('save_id', save).eq('item_id', itemId);
  if (error) throw new Error(error.message);
  await logAdmin('item.remove', { type: 'save', id: save }, { item_id: itemId, from: previous });
}

/** Borra la partida entera (equipo y mochila incluidos). Deja en el registro una copia de lo esencial. */
export async function deleteSave(s: AdminSaveRow): Promise<void> {
  const { error } = await client().from('saves').delete().eq('id', s.id);
  if (error) throw new Error(error.message);
  await logAdmin('save.delete', { type: 'save', id: s.id }, { user_id: s.user_id, username: s.username, player_name: s.player_name, money: s.money, zone_id: s.zone_id });
}
