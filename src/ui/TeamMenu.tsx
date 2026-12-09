import { useCallback, useEffect, useState } from 'react';
import { useGame } from '@/game/store';
import { loadPartyInfo, saveMemberState, swapPartySlots, type PartyMemberInfo } from '@/data/party';
import { loadBag, saveItemQuantity, type Bag } from '@/data/battleData';
import { ITEMS, MATERIALS } from '@/battle/items';
import { typeColor, typeLabel } from '@/data/typeInfo';
import { Portrait } from '@/ui/Portrait';
import { MAX_ACTIVE } from '@/data/types';
import { useT, type TextKey } from '@/i18n';

const STAT_LABELS: [keyof PartyMemberInfo['stats'], TextKey][] = [
  ['hp', 'stat.hp'],
  ['attack', 'stat.attack'],
  ['defense', 'stat.defense'],
  ['spAttack', 'stat.spAttack'],
  ['spDefense', 'stat.spDefense'],
  ['speed', 'stat.speed'],
];

const isTyping = (t: EventTarget | null) =>
  t instanceof HTMLElement && (t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName));

/** Botón «Equipo» del mapa y el menú con los 4 activos y la reserva. Esc lo abre y lo cierra. */
export function TeamMenu() {
  const open = useGame((s) => s.teamOpen);
  const setOpen = useGame((s) => s.setTeamOpen);
  const saveId = useGame((s) => s.saveId);
  const t = useT();

  const [party, setParty] = useState<PartyMemberInfo[] | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [bag, setBag] = useState<Bag>({});
  /** Objeto de curación elegido: el siguiente miembro que se toque lo recibe. */
  const [item, setItem] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!saveId) return;
    try {
      const [info, items] = await Promise.all([loadPartyInfo(saveId), loadBag(saveId).catch(() => ({}) as Bag)]);
      setParty(info);
      setBag(items);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }, [saveId]);

  // Cada vez que se abre se recarga (los niveles cambian tras los combates)
  useEffect(() => {
    if (!open) return;
    setSelected(null);
    setItem(null);
    setParty(null);
    void reload();
  }, [open, reload]);

  // Esc abre y cierra; al salir del mapa el menú se cierra
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== 'Escape' || isTyping(e.target)) return;
      setOpen(!useGame.getState().teamOpen);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      setOpen(false);
    };
  }, [setOpen]);

  /** Usa el objeto elegido sobre un miembro: solo sirve si le falta vida, está debilitado (Revivir) o tiene el estado que cura. */
  const applyItem = async (member: PartyMemberInfo) => {
    const def = ITEMS.find((i) => i.id === item);
    if (!def || !saveId || (bag[def.id] ?? 0) <= 0) return;
    const max = member.stats.hp;
    let next: { hp: number; status: PartyMemberInfo['status'] } | null = null;
    if (def.kind === 'revive' && member.hp === 0) {
      next = { hp: Math.max(1, Math.floor((max * def.amount) / 100)), status: null };
    } else if (def.kind === 'heal' && member.hp > 0 && member.hp < max) {
      next = { hp: Math.min(max, member.hp + def.amount), status: member.status };
    } else if (def.kind === 'cure' && member.hp > 0 && member.status && (def.cures === 'all' || def.cures === member.status)) {
      next = { hp: member.hp, status: null };
    }
    if (!next) return;
    const { hp, status } = next;
    const left = bag[def.id] - 1;
    setBusy(true);
    setParty((p) => p && p.map((m) => (m.id === member.id ? { ...m, hp, status } : m)));
    setBag((b) => ({ ...b, [def.id]: left }));
    if (left <= 0) setItem(null);
    try {
      await Promise.all([saveMemberState(member.id, { hp, status }), saveItemQuantity(saveId, def.id, left)]);
    } catch (e) {
      setError(t('team.saveError', { error: e instanceof Error ? e.message : String(e) }));
      await reload();
    } finally {
      setBusy(false);
    }
  };

  const pick = async (member: PartyMemberInfo) => {
    if (busy || !party) return;
    if (item) return void applyItem(member);
    if (!selected) return setSelected(member.id);
    if (selected === member.id) return setSelected(null);

    const other = party.find((m) => m.id === selected)!;
    // Se intercambia en pantalla al instante y se guarda; si falla se recarga el orden real
    setParty(
      party
        .map((m) => (m.id === other.id ? { ...m, slot: member.slot } : m.id === member.id ? { ...m, slot: other.slot } : m))
        .sort((a, b) => a.slot - b.slot),
    );
    setSelected(null);
    setBusy(true);
    try {
      await swapPartySlots(other.id, member.id);
    } catch (e) {
      setError(t('team.saveError', { error: e instanceof Error ? e.message : String(e) }));
      await reload();
    } finally {
      setBusy(false);
    }
  };

  const active = party?.slice(0, MAX_ACTIVE) ?? [];
  const reserve = party?.slice(MAX_ACTIVE) ?? [];
  const detail = party?.find((m) => m.id === selected) ?? party?.[0] ?? null;

  return (
    <>
      <button type="button" className="team-button" onClick={() => setOpen(!open)} aria-expanded={open}>
        {t('team.button')} <kbd>Esc</kbd>
      </button>

      {open && (
        <div className="team" role="dialog" aria-label={t('team.button')}>
          <div className="team__panel">
            <header className="team__header">
              <h2>{t('team.title')}</h2>
              <button type="button" className="team__close" onClick={() => setOpen(false)} aria-label={t('common.close')}>✕</button>
            </header>

            {error && <p className="quiz__msg quiz__msg--error" role="alert">{error}</p>}
            {!party && !error && <p>{t('common.loading')}</p>}

            {party && (
              <div className="team__body">
                <div className="team__lists">
                  <Section title={t('team.active')} members={active} selected={selected} onPick={pick} />
                  <Section title={t('team.reserve')} members={reserve} selected={selected} onPick={pick} empty={t('team.noReserve')} />
                  <h3 className="team__section">{t('team.items')}</h3>
                  <div className="team__items">
                    {ITEMS.filter((i) => (bag[i.id] ?? 0) > 0).map((i) => (
                      <button
                        key={i.id}
                        type="button"
                        className={`team__item ${item === i.id ? 'team__item--on' : ''}`}
                        onClick={() => {
                          setSelected(null);
                          setItem(item === i.id ? null : i.id);
                        }}
                      >
                        {t(`item.${i.id}` as TextKey)} ×{bag[i.id]}
                        <small>{t(`item.${i.id}.desc` as TextKey)}</small>
                      </button>
                    ))}
                    {ITEMS.every((i) => (bag[i.id] ?? 0) <= 0) && <p className="team__empty">{t('team.noItems')}</p>}
                  </div>
                  {MATERIALS.some((m) => (bag[m.id] ?? 0) > 0) && (
                    <>
                      <h3 className="team__section">{t('team.materials')}</h3>
                      <div className="team__items">
                        {MATERIALS.filter((m) => (bag[m.id] ?? 0) > 0).map((m) => (
                          <span key={m.id} className="team__item team__item--static">{t(`item.${m.id}` as TextKey)} ×{bag[m.id]}</span>
                        ))}
                      </div>
                    </>
                  )}
                  <p className="team__hint">
                    {item ? t('team.hintItem') : selected ? t('team.hintSwap') : t('team.hintPick')}
                  </p>
                </div>

                {detail && <Detail member={detail} />}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}

function Section({
  title,
  members,
  selected,
  onPick,
  empty,
}: {
  title: string;
  members: PartyMemberInfo[];
  selected: string | null;
  onPick: (m: PartyMemberInfo) => void;
  empty?: string;
}) {
  const t = useT();
  return (
    <section>
      <h3 className="team__section">{title}</h3>
      {members.length === 0 && empty && <p className="team__empty">{empty}</p>}
      <div className="team__grid">
        {members.map((m) => (
          <button
            key={m.id}
            type="button"
            className={`team__card ${selected === m.id ? 'team__card--selected' : ''}`}
            onClick={() => onPick(m)}
          >
            <Portrait speciesId={m.speciesId} size={48} hp={m.hp} maxHp={m.stats.hp} status={m.status} />
            <span className="team__name">{m.name}</span>
            <span className="team__lv">
              {t('level.short', { level: m.level })} · {m.hp === 0 ? t('team.fainted') : t('battle.hpShort', { hp: m.hp, max: m.stats.hp })}
              {m.status && <span className={`badge badge--${m.status}`}>{t(`battle.badge.${m.status}`)}</span>}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}

function Detail({ member }: { member: PartyMemberInfo }) {
  const t = useT();
  const span = Math.max(1, member.expNext - member.expThis);
  const pct = Math.min(100, Math.round(((member.exp - member.expThis) / span) * 100));
  return (
    <aside className="team__detail">
      <Portrait speciesId={member.speciesId} size={96} hp={member.hp} maxHp={member.stats.hp} status={member.status} />
      <h3>{member.name} <span>{t('level.short', { level: member.level })}</span></h3>
      <div className="team__types">
        {member.types.map((t) => (
          <span key={t} className="chip" style={{ background: typeColor(t) }}>{typeLabel(t)}</span>
        ))}
      </div>
      <dl className="team__stats">
        {STAT_LABELS.map(([key, label]) => (
          <div key={key}>
            <dt>{t(label)}</dt>
            <dd>{member.stats[key]}</dd>
          </div>
        ))}
      </dl>
      <div className="team__exp">
        <div className="hp__row"><span>{t('team.exp')}</span><span>{member.exp - member.expThis}/{span}</span></div>
        <div className="hp__bar"><div className="hp__fill hp__fill--ok" style={{ width: `${pct}%`, background: '#4aa8ff' }} /></div>
      </div>
    </aside>
  );
}
