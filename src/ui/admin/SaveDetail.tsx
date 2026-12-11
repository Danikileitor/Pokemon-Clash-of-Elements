import { useEffect, useMemo, useState } from 'react';
import { useT } from '@/i18n';
import type { TextKey } from '@/i18n';
import { localName, type NameSet } from '@/data/names';
import {
  addMember, deleteSave, healMember, loadSaveDetail, removeItem, removeMember, setItem, updateMember, updateSave,
  type AdminItem, type AdminMember, type AdminSaveDetail,
} from '@/data/adminSaves';
import { ZONES } from '@/world/zones';
import { ALL_ITEMS, HELD_ITEMS } from '@/battle/items';
import { cleanNickname } from '@/data/party';
import { parseFlags, parseIntIn } from '@/ui/admin/saveEdit';

const STATUSES = ['paralysis', 'burn', 'poison', 'sleep', 'freeze'] as const;
const ERR: Record<'nan' | 'integer' | 'range', TextKey> = { nan: 'admin.err.nan', integer: 'admin.err.integer', range: 'admin.err.range' };

interface Props {
  id: string;
  names: Map<number, NameSet>;
  onBack: () => void;
  onDeleted: () => void;
}

type Msg = { kind: 'ok' | 'error'; text: string } | null;

/** Detalle de una partida: datos, banderas de la historia, equipo, mochila y borrado. Cada cambio queda en el registro. */
export function SaveDetail({ id, names, onBack, onDeleted }: Props) {
  const t = useT();
  const [data, setData] = useState<{ save: AdminSaveDetail; team: AdminMember[]; bag: AdminItem[] } | null>(null);
  const [msg, setMsg] = useState<Msg>(null);
  const [busy, setBusy] = useState(false);

  const reload = async () => {
    setData(await loadSaveDetail(id));
  };
  useEffect(() => {
    reload().catch((e) => setMsg({ kind: 'error', text: e instanceof Error ? e.message : String(e) }));
  }, [id]);

  /** Ejecuta una acción, muestra el resultado y recarga el detalle. */
  const run = async (action: () => Promise<string | void>) => {
    setBusy(true);
    setMsg(null);
    try {
      const text = await action();
      await reload();
      setMsg({ kind: 'ok', text: text || t('admin.saved') });
    } catch (e) {
      setMsg({ kind: 'error', text: e instanceof Error ? e.message : String(e) });
    } finally {
      setBusy(false);
    }
  };
  const fail = (text: string) => setMsg({ kind: 'error', text });

  if (!data) return <>{msg ? <p className="admin__msg admin__msg--error">{msg.text}</p> : <p>{t('common.loading')}</p>}<button type="button" onClick={onBack}>{t('admin.saves.back')}</button></>;
  const { save, team, bag } = data;
  const speciesName = (sid: number) => (names.get(sid) ? localName(names.get(sid)!) : `#${sid}`);

  return (
    <div className="admin__detail">
      <button type="button" className="secondary" onClick={onBack}>{t('admin.saves.back')}</button>
      <h2>{save.username ?? '—'} · {save.player_name}</h2>
      <p className="admin__hint">{t('admin.saves.created', { date: new Date(save.created_at).toLocaleString() })} · <code>{save.id}</code></p>
      {msg && <p className={msg.kind === 'ok' ? 'admin__msg admin__msg--ok' : 'admin__msg admin__msg--error'} role="status">{msg.text}</p>}

      <SaveForm save={save} busy={busy} fail={fail} t={t} onSave={(after) => run(async () => {
        const changed = await updateSave(save.id, { player_name: save.player_name, money: save.money, zone_id: save.zone_id, story_flags: save.story_flags }, after);
        return changed.length ? undefined : t('admin.nochange');
      })} />

      <h3>{t('admin.team')}</h3>
      {team.length === 0 && <p className="admin__hint">{t('admin.team.empty')}</p>}
      {team.map((m) => (
        <MemberRow key={m.id} m={m} label={`${m.slot + 1}. ${speciesName(m.species_id)}`} busy={busy} fail={fail} t={t}
          onSave={(after) => run(async () => {
            const changed = await updateMember(save.id, m.id, m, after);
            return changed.length ? undefined : t('admin.nochange');
          })}
          onHeal={() => run(() => healMember(save.id, m))}
          onRemove={() => { if (window.confirm(t('admin.team.confirmRemove', { name: speciesName(m.species_id) }))) void run(() => removeMember(save.id, m)); }}
        />
      ))}
      {team.length < 8 && <AddMember names={names} busy={busy} fail={fail} t={t} onAdd={(sid, lv) => run(() => addMember(save.id, team, sid, lv))} />}

      <h3>{t('admin.bag')}</h3>
      <BagEditor bag={bag} busy={busy} fail={fail} t={t}
        onSet={(item, q, prev) => run(() => setItem(save.id, item, q, prev))}
        onRemove={(item, prev) => run(() => removeItem(save.id, item, prev))} />

      <DeleteSave save={save} busy={busy} t={t} onDelete={async () => {
        setBusy(true);
        try {
          await deleteSave(save);
          onDeleted();
        } catch (e) {
          fail(e instanceof Error ? e.message : String(e));
          setBusy(false);
        }
      }} />
    </div>
  );
}

type T = ReturnType<typeof useT>;

function SaveForm({ save, busy, fail, t, onSave }: { save: AdminSaveDetail; busy: boolean; fail: (s: string) => void; t: T; onSave: (a: { player_name: string; money: number; zone_id: string; story_flags: Record<string, boolean> }) => void }) {
  const [name, setName] = useState(save.player_name);
  const [money, setMoney] = useState(String(save.money));
  const [zone, setZone] = useState(save.zone_id);
  const [flags, setFlags] = useState(JSON.stringify(save.story_flags, null, 2));
  useEffect(() => {
    setName(save.player_name); setMoney(String(save.money)); setZone(save.zone_id); setFlags(JSON.stringify(save.story_flags, null, 2));
  }, [save]);

  const submit = () => {
    const clean = cleanNickname(name);
    if (!clean) return fail(t('admin.err.name'));
    const m = parseIntIn(money, 0, 1_000_000_000);
    if (!m.ok) return fail(t(ERR[m.error], { name: t('admin.saves.money'), min: 0, max: 1_000_000_000 }));
    const f = parseFlags(flags);
    if (!f.ok) return fail(t(f.error === 'json' ? 'admin.err.json' : 'admin.err.flags'));
    onSave({ player_name: clean, money: m.value, zone_id: zone, story_flags: f.value });
  };

  return (
    <section className="admin__card">
      <label>{t('admin.saves.player')}<input value={name} maxLength={16} disabled={busy} onChange={(e) => setName(e.target.value)} /></label>
      <label>{t('admin.saves.money')}<input inputMode="numeric" value={money} disabled={busy} onChange={(e) => setMoney(e.target.value)} /></label>
      <label>{t('admin.saves.zone')}
        <select value={zone} disabled={busy} onChange={(e) => setZone(e.target.value)}>
          {!(zone in ZONES) && <option value={zone}>{zone}</option>}
          {Object.values(ZONES).map((z) => <option key={z.id} value={z.id}>{z.id}</option>)}
        </select>
      </label>
      <label className="admin__wide">{t('admin.saves.flags')}
        <textarea rows={6} spellCheck={false} value={flags} disabled={busy} onChange={(e) => setFlags(e.target.value)} />
      </label>
      <div className="admin__wide"><button type="button" disabled={busy} onClick={submit}>{t('admin.settings.save')}</button></div>
    </section>
  );
}

function MemberRow({ m, label, busy, fail, t, onSave, onHeal, onRemove }: { m: AdminMember; label: string; busy: boolean; fail: (s: string) => void; t: T; onSave: (a: Pick<AdminMember, 'nickname' | 'level' | 'exp' | 'current_hp' | 'status' | 'held_item' | 'friendship' | 'story_locked' | 'is_starter'>) => void; onHeal: () => void; onRemove: () => void }) {
  const [f, setF] = useState({ nickname: m.nickname ?? '', level: String(m.level), exp: String(m.exp), hp: String(m.current_hp), status: m.status ?? '', held: m.held_item ?? '', friendship: String(m.friendship), locked: m.story_locked, starter: m.is_starter });
  useEffect(() => {
    setF({ nickname: m.nickname ?? '', level: String(m.level), exp: String(m.exp), hp: String(m.current_hp), status: m.status ?? '', held: m.held_item ?? '', friendship: String(m.friendship), locked: m.story_locked, starter: m.is_starter });
  }, [m]);
  const set = (k: keyof typeof f, v: string | boolean) => setF((x) => ({ ...x, [k]: v }));

  const submit = () => {
    const nick = f.nickname.trim() === '' ? null : cleanNickname(f.nickname);
    const level = parseIntIn(f.level, 1, 100);
    const exp = parseIntIn(f.exp, 0, 2_000_000_000);
    const hp = parseIntIn(f.hp, 0, 10_000);
    const fr = parseIntIn(f.friendship, 0, 255);
    const bad = [['admin.member.level', level, 1, 100], ['admin.member.exp', exp, 0, 2_000_000_000], ['admin.member.hp', hp, 0, 10_000], ['admin.member.friendship', fr, 0, 255]] as const;
    for (const [key, r, min, max] of bad) if (!r.ok) return fail(t(ERR[r.error], { name: t(key), min, max }));
    if (!level.ok || !exp.ok || !hp.ok || !fr.ok) return;
    onSave({ nickname: nick, level: level.value, exp: exp.value, current_hp: hp.value, status: f.status || null, held_item: f.held || null, friendship: fr.value, story_locked: f.locked, is_starter: f.starter });
  };

  return (
    <section className="admin__card admin__member">
      <h4>{label} {m.is_starter && '⭐'} {m.story_locked && '🔒'}</h4>
      <label>{t('admin.member.nickname')}<input value={f.nickname} maxLength={16} disabled={busy} onChange={(e) => set('nickname', e.target.value)} /></label>
      <label>{t('admin.member.level')}<input inputMode="numeric" value={f.level} disabled={busy} onChange={(e) => set('level', e.target.value)} /></label>
      <label>{t('admin.member.exp')}<input inputMode="numeric" value={f.exp} disabled={busy} onChange={(e) => set('exp', e.target.value)} /></label>
      <label>{t('admin.member.hp')}<input inputMode="numeric" value={f.hp} disabled={busy} onChange={(e) => set('hp', e.target.value)} /></label>
      <label>{t('admin.member.status')}
        <select value={f.status} disabled={busy} onChange={(e) => set('status', e.target.value)}>
          <option value="">—</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </label>
      <label>{t('admin.member.held')}
        <select value={f.held} disabled={busy} onChange={(e) => set('held', e.target.value)}>
          <option value="">—</option>
          {HELD_ITEMS.map((i) => <option key={i.id} value={i.id}>{t(`item.${i.id}` as TextKey)}</option>)}
        </select>
      </label>
      <label>{t('admin.member.friendship')}<input inputMode="numeric" value={f.friendship} disabled={busy} onChange={(e) => set('friendship', e.target.value)} /></label>
      <label className="admin__check"><input type="checkbox" checked={f.starter} disabled={busy} onChange={(e) => set('starter', e.target.checked)} />{t('admin.member.starter')}</label>
      <label className="admin__check"><input type="checkbox" checked={f.locked} disabled={busy} onChange={(e) => set('locked', e.target.checked)} />{t('admin.member.locked')}</label>
      <div className="admin__wide admin__buttons">
        <button type="button" disabled={busy} onClick={submit}>{t('admin.settings.save')}</button>
        <button type="button" className="secondary" disabled={busy} onClick={onHeal}>{t('admin.member.heal')}</button>
        <button type="button" className="danger" disabled={busy} onClick={onRemove}>{t('admin.member.remove')}</button>
      </div>
    </section>
  );
}

function AddMember({ names, busy, fail, t, onAdd }: { names: Map<number, NameSet>; busy: boolean; fail: (s: string) => void; t: T; onAdd: (speciesId: number, level: number) => void }) {
  const [q, setQ] = useState('');
  const [species, setSpecies] = useState<number | null>(null);
  const [level, setLevel] = useState('5');
  const matches = useMemo(() => {
    const text = q.trim().toLowerCase();
    if (!text) return [];
    return [...names.entries()]
      .filter(([sid, n]) => String(sid) === text || localName(n).toLowerCase().includes(text) || n.name.includes(text))
      .slice(0, 12);
  }, [q, names]);

  const submit = () => {
    if (species === null) return fail(t('admin.err.species'));
    const lv = parseIntIn(level, 1, 100);
    if (!lv.ok) return fail(t(ERR[lv.error], { name: t('admin.member.level'), min: 1, max: 100 }));
    onAdd(species, lv.value);
    setQ(''); setSpecies(null);
  };

  return (
    <section className="admin__card admin__add">
      <h4>{t('admin.team.add')}</h4>
      <label>{t('admin.team.species')}<input value={q} disabled={busy} placeholder={t('admin.team.speciesHint')} onChange={(e) => { setQ(e.target.value); setSpecies(null); }} /></label>
      <label>{t('admin.member.level')}<input inputMode="numeric" value={level} disabled={busy} onChange={(e) => setLevel(e.target.value)} /></label>
      {matches.length > 0 && species === null && (
        <ul className="admin__picks">
          {matches.map(([sid, n]) => (
            <li key={sid}><button type="button" className="secondary" onClick={() => { setSpecies(sid); setQ(`${localName(n)} (#${sid})`); }}>{localName(n)} · #{sid}</button></li>
          ))}
        </ul>
      )}
      <div className="admin__wide"><button type="button" disabled={busy || species === null} onClick={submit}>{t('admin.team.addBtn')}</button></div>
    </section>
  );
}

function BagEditor({ bag, busy, fail, t, onSet, onRemove }: { bag: AdminItem[]; busy: boolean; fail: (s: string) => void; t: T; onSet: (item: string, qty: number, prev: number | null) => void; onRemove: (item: string, prev: number) => void }) {
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [newItem, setNewItem] = useState(ALL_ITEMS[0].id);
  const [newQty, setNewQty] = useState('1');
  useEffect(() => setDrafts({}), [bag]);
  const have = new Map(bag.map((b) => [b.item_id, b.quantity]));
  const itemName = (id: string) => (ALL_ITEMS.some((i) => i.id === id) ? t(`item.${id}` as TextKey) : id);

  const commit = (item: string, raw: string) => {
    const q = parseIntIn(raw, 0, 9999);
    if (!q.ok) return fail(t(ERR[q.error], { name: itemName(item), min: 0, max: 9999 }));
    onSet(item, q.value, have.get(item) ?? null);
  };

  return (
    <section className="admin__card">
      {bag.length === 0 && <p className="admin__hint">{t('admin.bag.empty')}</p>}
      {bag.map((b) => (
        <div key={b.item_id} className="admin__bagrow">
          <span>{itemName(b.item_id)} <code>{b.item_id}</code></span>
          <input inputMode="numeric" aria-label={itemName(b.item_id)} value={drafts[b.item_id] ?? String(b.quantity)} disabled={busy} onChange={(e) => setDrafts((d) => ({ ...d, [b.item_id]: e.target.value }))} />
          <button type="button" disabled={busy || (drafts[b.item_id] ?? String(b.quantity)) === String(b.quantity)} onClick={() => commit(b.item_id, drafts[b.item_id] ?? '')}>{t('admin.settings.save')}</button>
          <button type="button" className="danger" disabled={busy} onClick={() => onRemove(b.item_id, b.quantity)}>{t('admin.member.remove')}</button>
        </div>
      ))}
      <div className="admin__bagrow admin__bagrow--new">
        <select value={newItem} disabled={busy} onChange={(e) => setNewItem(e.target.value)} aria-label={t('admin.bag.item')}>
          {ALL_ITEMS.map((i) => <option key={i.id} value={i.id}>{t(`item.${i.id}` as TextKey)}</option>)}
        </select>
        <input inputMode="numeric" value={newQty} disabled={busy} aria-label={t('admin.bag.qty')} onChange={(e) => setNewQty(e.target.value)} />
        <button type="button" disabled={busy} onClick={() => commit(newItem, newQty)}>{t('admin.bag.set')}</button>
      </div>
    </section>
  );
}

function DeleteSave({ save, busy, t, onDelete }: { save: AdminSaveDetail; busy: boolean; t: T; onDelete: () => void }) {
  const [typed, setTyped] = useState('');
  const word = save.username ?? save.player_name;
  return (
    <section className="admin__card admin__danger">
      <h3>{t('admin.delete.title')}</h3>
      <p className="admin__hint">{t('admin.delete.warn', { name: word })}</p>
      <input value={typed} disabled={busy} placeholder={word} aria-label={t('admin.delete.title')} onChange={(e) => setTyped(e.target.value)} />
      <button type="button" className="danger" disabled={busy || typed !== word} onClick={onDelete}>{t('admin.delete.btn')}</button>
    </section>
  );
}
