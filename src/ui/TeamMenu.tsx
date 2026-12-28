import { isImplementedAbility } from '@/battle/abilities';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useGame } from '@/game/store';
import { useStory } from '@/game/story';
import { countEmbers, EMBERS, emberFlag } from '@/story/embers';
import { ECO_GUARDIANS, ecoCount, ecoFlag } from '@/story/ecos';
import { wantsTouchControls } from '@/game/touch';
import { dialogueActive } from '@/game/dialogue';
import { cleanNickname, loadPartyInfo, NICKNAME_MAX, releaseMember, saveMoveOrder, saveNickname, swapPartySlots, type PartyMemberInfo } from '@/data/party';
import { loadBag, loadItemEvolutionOptions, loadMemberMoves, type Bag, type EvolutionOption } from '@/data/battleData';
import { equipItem, evolveOnServer, useItemOn } from '@/data/itemsServer';
import type { BattleMove } from '@/battle/engine';
import { EVOLUTION_ITEMS, HELD_ITEMS, ITEMS, MATERIALS } from '@/battle/items';
import { FRIENDSHIP_MAX } from '@/battle/evolution';
import { EvolutionScreen } from '@/ui/battle/EvolutionScreen';
import { typeColor, typeLabel } from '@/data/typeInfo';
import { Portrait } from '@/ui/Portrait';
import { MAX_ACTIVE, MAX_PARTY } from '@/data/types';
import { useLang, useT, type TextKey } from '@/i18n';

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
  const money = useGame((s) => s.money);
  const storyFlags = useStory((s) => s.flags);
  const t = useT();
  const lang = useLang((s) => s.lang);

  const [party, setParty] = useState<PartyMemberInfo[] | null>(null);
  /** Pokémon cuyos datos se ven (pinchar solo selecciona). */
  const [selected, setSelected] = useState<string | null>(null);
  /** Modo «cambiar de puesto»: el siguiente Pokémon que se toque intercambia su hueco con el seleccionado. */
  const [swapping, setSwapping] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** Aviso informativo (p. ej. «X vuelve a la naturaleza»). */
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [bag, setBag] = useState<Bag>({});
  /** Evolución en curso provocada por un objeto evolutivo (muestra la pantalla de evolución). */
  const [evolving, setEvolving] = useState<{ member: PartyMemberInfo; itemId: string; options: EvolutionOption[] } | null>(null);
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
    setSwapping(false);
    setNotice(null);
    setItem(null);
    setParty(null);
    void reload();
  }, [open, reload]);

  // Los nombres de especies y habilidades se leen ya traducidos: al cambiar de idioma con el menú abierto se recargan
  const lastLang = useRef(lang);
  useEffect(() => {
    if (lastLang.current === lang) return;
    lastLang.current = lang;
    if (open) void reload();
  }, [lang, open, reload]);

  // Esc abre y cierra; al salir del mapa el menú se cierra
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== 'Escape' || e.defaultPrevented || isTyping(e.target) || dialogueActive() || useGame.getState().shopOpen || useGame.getState().mapOpen) return;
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
    const evo = EVOLUTION_ITEMS.find((i) => i.id === item);
    if (evo && saveId && (bag[evo.id] ?? 0) > 0) {
      // Piedra o Cable Enlace: si el Pokémon evoluciona con él, empieza la evolución (el objeto se gasta al completarla)
      if (member.hp <= 0) return;
      setBusy(true);
      try {
        const options = await loadItemEvolutionOptions(member.speciesId, evo.id);
        if (options.length === 0) setNotice(t('team.noEvo', { name: member.name }));
        else setEvolving({ member, itemId: evo.id, options });
      } catch (e) {
        setError(t('team.saveError', { error: e instanceof Error ? e.message : String(e) }));
      } finally {
        setBusy(false);
      }
      return;
    }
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
    // Se ve al instante (vista previa) y el servidor confirma el resultado real
    setParty((p) => p && p.map((m) => (m.id === member.id ? { ...m, hp, status } : m)));
    setBag((b) => ({ ...b, [def.id]: left }));
    if (left <= 0) setItem(null);
    try {
      const res = await useItemOn(member.id, def.id);
      setParty((p) => p && p.map((m) => (m.id === member.id ? { ...m, hp: res.hp, status: res.status } : m)));
      setBag((b) => ({ ...b, [def.id]: res.quantity }));
    } catch (e) {
      setError(t('team.saveError', { error: e instanceof Error ? e.message : String(e) }));
      await reload();
    } finally {
      setBusy(false);
    }
  };

  /** Cambia el mote de un miembro (vacío = vuelve al nombre de su especie). */
  const rename = async (member: PartyMemberInfo, raw: string) => {
    setBusy(true);
    try {
      const saved = await saveNickname(member.id, raw);
      const name = saved ?? member.speciesName;
      setParty((p) => p && p.map((m) => (m.id === member.id ? { ...m, nickname: saved, name } : m)));
      // Si es el Pokémon inicial, también cambia cómo te llaman en la historia
      if (member.speciesId === useGame.getState().starterId) useGame.getState().setHeroName(name);
    } catch (e) {
      setError(t('team.saveError', { error: e instanceof Error ? e.message : String(e) }));
    } finally {
      setBusy(false);
    }
  };

  const pick = async (member: PartyMemberInfo) => {
    if (busy || !party) return;
    if (item) return void applyItem(member);
    // Pinchar solo selecciona (para ver sus datos); el intercambio es una acción aparte
    if (!swapping || !selected) return setSelected(member.id);
    if (selected === member.id) return setSwapping(false);

    const other = party.find((m) => m.id === selected)!;
    // Se intercambia en pantalla al instante y se guarda; si falla se recarga el orden real
    setParty(
      party
        .map((m) => (m.id === other.id ? { ...m, slot: member.slot } : m.id === member.id ? { ...m, slot: other.slot } : m))
        .sort((a, b) => a.slot - b.slot),
    );
    setSwapping(false);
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

  /** Libera a un miembro del equipo. */
  const release = async (member: PartyMemberInfo) => {
    if (busy) return;
    setBusy(true);
    try {
      await releaseMember(member.id);
      setSelected(null);
      setSwapping(false);
      setNotice(t('team.released', { name: member.name }));
      await reload(); // los huecos se recolocan y el objeto equipado vuelve a la mochila
    } catch (e) {
      setError(t('team.saveError', { error: e instanceof Error ? e.message : String(e) }));
    } finally {
      setBusy(false);
    }
  };

  /** Equipa un objeto (o quita el actual con null): el anterior vuelve a la mochila y todo se guarda. */
  const equip = async (member: PartyMemberInfo, itemId: string | null) => {
    if (!saveId || busy) return;
    if (itemId && (bag[itemId] ?? 0) <= 0) return;
    const old = member.heldItem;
    if (old === itemId) return;
    const nextBag = { ...bag };
    if (itemId) nextBag[itemId] = (nextBag[itemId] ?? 0) - 1;
    if (old) nextBag[old] = (nextBag[old] ?? 0) + 1;
    setBusy(true);
    setBag(nextBag);
    setParty((p) => p && p.map((m) => (m.id === member.id ? { ...m, heldItem: itemId } : m)));
    try {
      const res = await equipItem(member.id, itemId);
      setBag((b) => ({ ...b, ...res.items }));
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
      <button type="button" className={open ? 'team-button team-button--open' : 'team-button'} onClick={() => setOpen(!open)} aria-expanded={open}>
        {t('team.button')} {!wantsTouchControls() && <kbd>Esc</kbd>}
      </button>

      {evolving && saveId && (
        <EvolutionScreen
          name={evolving.member.name}
          fromId={evolving.member.speciesId}
          options={evolving.options}
          perform={async (to) => {
            const m = evolving.member;
            // El servidor comprueba que la evolución es posible y gasta el objeto al completarla
            const res = await evolveOnServer(m.id, to.id, evolving.itemId);
            setBag((b) => ({ ...b, ...res.items }));
            if ((res.items[evolving.itemId] ?? 0) <= 0) setItem(null);
          }}
          onDone={() => {
            setEvolving(null);
            void reload();
          }}
        />
      )}

      {open && (
        <div className="team" role="dialog" aria-label={t('team.button')}>
          <div className="team__panel">
            <header className="team__header">
              <h2>{t('team.title')}</h2>
              <button type="button" className="team__close" onClick={() => setOpen(false)} aria-label={t('common.close')}>✕</button>
            </header>

            {error && <p className="quiz__msg quiz__msg--error" role="alert">{error}</p>}
            {notice && !error && <p className="team__notice" role="status">{notice}</p>}
            {!party && !error && <p>{t('common.loading')}</p>}

            {party && (
              <div className="team__body">
                <div className="team__lists">
                  <Section title={t('team.active')} max={MAX_ACTIVE} members={active} selected={selected} swapping={swapping} onPick={pick} />
                  <Section title={t('team.reserve')} max={MAX_PARTY - MAX_ACTIVE} members={reserve} selected={selected} swapping={swapping} onPick={pick} empty={t('team.noReserve')} />
                  <h3 className="team__section">{t('team.embers')} <span className="count-badge">{countEmbers(storyFlags)}/{EMBERS.length}</span></h3>
                  <ul className="embers">
                    {EMBERS.map((e) => {
                      const has = !!storyFlags[emberFlag(e.id)];
                      return (
                        <li
                          key={e.id}
                          className={`ember ${has ? 'ember--on' : ''}`}
                          style={{ ['--ember' as string]: e.color }}
                          title={has ? `${e.name[lang]} · ${e.guardian[lang]}` : t('team.emberLocked')}
                        >
                          <span className="ember__gem" aria-hidden="true" />
                          <span className="ember__name">{has ? e.name[lang] : '???'}</span>
                        </li>
                      );
                    })}
                  </ul>
                  {ecoCount(storyFlags) > 0 && (
                    <>
                      <h3 className="team__section">{t('team.echoes')} <span className="count-badge">{ecoCount(storyFlags)}/{ECO_GUARDIANS.length}</span></h3>
                      <ul className="embers embers--echoes">
                        {EMBERS.filter((e) => (ECO_GUARDIANS as readonly string[]).includes(e.id)).map((e) => {
                          const has = !!storyFlags[ecoFlag(e.id as (typeof ECO_GUARDIANS)[number])];
                          return (
                            <li
                              key={e.id}
                              className={`ember ${has ? 'ember--on' : ''}`}
                              style={{ ['--ember' as string]: e.color }}
                              title={has ? e.guardian[lang] : t('team.echoLocked')}
                            >
                              <span className="ember__gem" aria-hidden="true" />
                              <span className="ember__name">{has ? e.guardian[lang] : '???'}</span>
                            </li>
                          );
                        })}
                      </ul>
                    </>
                  )}
                  <h3 className="team__section">{t('team.items')} <span className="count-badge">{t('shop.money')}: {money}</span></h3>
                  <div className="team__items">
                    {[...ITEMS, ...EVOLUTION_ITEMS].filter((i) => (bag[i.id] ?? 0) > 0).map((i) => (
                      <button
                        key={i.id}
                        type="button"
                        className={`team__item ${item === i.id ? 'team__item--on' : ''}`}
                        onClick={() => {
                          setSwapping(false);
                          setItem(item === i.id ? null : i.id);
                        }}
                      >
                        {t(`item.${i.id}` as TextKey)} ×{bag[i.id]}
                        <small>{t(`item.${i.id}.desc` as TextKey)}</small>
                      </button>
                    ))}
                    {[...ITEMS, ...EVOLUTION_ITEMS].every((i) => (bag[i.id] ?? 0) <= 0) && <p className="team__empty">{t('team.noItems')}</p>}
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
                    {item ? t('team.hintItem') : swapping && detail ? t('team.hintSwapPick', { name: detail.name }) : t('team.hintBrowse')}
                  </p>
                </div>

                {detail && (
                  <Detail
                    key={detail.id}
                    member={detail}
                    bag={bag}
                    swapping={swapping}
                    onSwap={() => {
                      setItem(null);
                      setSelected(detail.id);
                      setSwapping(!swapping);
                    }}
                    onEquip={(id) => void equip(detail, id)}
                    onRelease={() => void release(detail)}
                    onMoveOrder={(order) => setParty((p) => p && p.map((m) => (m.id === detail.id ? { ...m, moveOrder: order } : m)))}
                    onlyOne={party.length <= 1}
                    onRename={(name) => void rename(detail, name)}
                  />
                )}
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
  max,
  members,
  selected,
  swapping,
  onPick,
  empty,
}: {
  title: string;
  /** Plazas de la sección (para mostrar «ocupadas/plazas»). */
  max: number;
  members: PartyMemberInfo[];
  selected: string | null;
  swapping: boolean;
  onPick: (m: PartyMemberInfo) => void;
  empty?: string;
}) {
  const t = useT();
  return (
    <section>
      <h3 className="team__section">{title} <span className="count-badge">{members.length}/{max}</span></h3>
      {members.length === 0 && empty && <p className="team__empty">{empty}</p>}
      <div className="team__grid">
        {members.map((m) => (
          <button
            key={m.id}
            type="button"
            className={`team__card ${selected === m.id ? (swapping ? 'team__card--selected team__card--swapping' : 'team__card--selected') : ''}`}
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

function Detail({
  member,
  bag,
  swapping,
  onSwap,
  onEquip,
  onRelease,
  onMoveOrder,
  onlyOne,
  onRename,
}: {
  member: PartyMemberInfo;
  bag: Bag;
  swapping: boolean;
  onSwap: () => void;
  onEquip: (itemId: string | null) => void;
  onRelease: () => void;
  onMoveOrder: (order: number[]) => void;
  /** Es el último Pokémon del equipo. */
  onlyOne: boolean;
  onRename: (name: string) => void;
}) {
  const t = useT();
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [page, setPage] = useState<'info' | 'moves'>('info');
  const protectedReason = member.isStarter ? t('team.releaseStarter') : member.storyLocked ? t('team.releaseStory') : onlyOne ? t('team.releaseLast') : null;
  const [draft, setDraft] = useState(member.nickname ?? '');
  const commit = () => {
    setEditing(false);
    if ((cleanNickname(draft) ?? null) !== member.nickname) onRename(draft);
  };
  const span = Math.max(1, member.expNext - member.expThis);
  const hpPct = Math.round((member.hp / Math.max(1, member.stats.hp)) * 100);
  const hpTone = hpPct > 50 ? 'ok' : hpPct > 20 ? 'warn' : 'low';
  const pct = Math.min(100, Math.round(((member.exp - member.expThis) / span) * 100));
  return (
    <aside className="team__detail">
      <div className="team__tabs" role="tablist">
        {(['info', 'moves'] as const).map((p) => (
          <button key={p} type="button" role="tab" aria-selected={page === p} className={page === p ? 'team__tab team__tab--on' : 'team__tab'} onClick={() => setPage(p)}>
            {t(p === 'info' ? 'team.tab.info' : 'team.tab.moves')}
          </button>
        ))}
      </div>
      {page === 'moves' ? <MovesPage member={member} onOrder={onMoveOrder} /> : (
      <>
      <Portrait speciesId={member.speciesId} size={96} hp={member.hp} maxHp={member.stats.hp} status={member.status} />
      {editing ? (
        <form
          className="team__rename"
          onSubmit={(e) => {
            e.preventDefault();
            commit();
          }}
        >
          <input
            value={draft}
            maxLength={NICKNAME_MAX}
            autoFocus
            placeholder={member.speciesName}
            aria-label={t('team.nickPlaceholder')}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.code === 'Escape') {
                setDraft(member.nickname ?? '');
                setEditing(false);
              }
            }}
          />
          <button type="submit">{t('team.save')}</button>
        </form>
      ) : (
        <h3>
          {member.name} <span>{t('level.short', { level: member.level })}</span>
          <button type="button" className="team__edit" title={t('team.rename')} aria-label={t('team.rename')} onClick={() => setEditing(true)}>✎</button>
        </h3>
      )}
      {member.nickname && !editing && <p className="team__species">{member.speciesName}</p>}
      <div className="team__types">
        {member.types.map((t) => (
          <span key={t} className="chip" style={{ background: typeColor(t) }}>{typeLabel(t)}</span>
        ))}
      </div>
      <div className="team__hp">
        <div className="hp__row"><span>{t('team.hp')}</span><span>{member.hp}/{member.stats.hp}</span></div>
        <div className="hp__bar"><div className={`hp__fill hp__fill--${hpTone}`} style={{ width: `${hpPct}%` }} /></div>
      </div>
      <dl className="team__stats">
        {STAT_LABELS.map(([key, label]) => (
          <div key={key}>
            <dt>{t(label)}</dt>
            <dd>{member.stats[key]}</dd>
          </div>
        ))}
      </dl>
      <div className="team__extra">
        <div className="team__friend">
          <b>{t('team.friendship')}</b> <span>{member.friendship}/{FRIENDSHIP_MAX}</span>
          <div className="hp__bar"><div className="hp__fill" style={{ width: `${Math.round((member.friendship / FRIENDSHIP_MAX) * 100)}%`, background: '#ff7ab0' }} /></div>
        </div>
        <div className="team__ability">
          <b>{t('team.ability')}</b> {member.ability ? member.ability.name : t('team.noAbility')}
          {member.ability && (
            isImplementedAbility(member.ability.slug)
              ? <span className="badge badge--ability" title={t('team.abilityActiveHint')}>{t('team.abilityActive')}</span>
              : <span className="badge badge--ability-off" title={t('team.abilityInertHint')}>{t('team.abilityInert')}</span>
          )}
          {member.ability?.desc && <small>{member.ability.desc}</small>}
        </div>
        <div className="team__held">
          <b>{t('team.held')}</b>{' '}
          {member.heldItem ? (
            <>
              {t(`item.${member.heldItem}` as TextKey)}
              <button type="button" className="team__mini" onClick={() => onEquip(null)}>{t('team.unequip')}</button>
              <small>{t(`item.${member.heldItem}.desc` as TextKey)}</small>
            </>
          ) : (
            t('team.noHeld')
          )}
          {HELD_ITEMS.some((i) => (bag[i.id] ?? 0) > 0) ? (
            <div className="team__equip">
              <span>{t('team.equipPick')}</span>
              {HELD_ITEMS.filter((i) => (bag[i.id] ?? 0) > 0 && i.id !== member.heldItem).map((i) => (
                <button key={i.id} type="button" className="team__mini" title={t(`item.${i.id}.desc` as TextKey)} onClick={() => onEquip(i.id)}>
                  {t(`item.${i.id}` as TextKey)} ×{bag[i.id]}
                </button>
              ))}
            </div>
          ) : (
            !member.heldItem && <small>{t('team.noHeldInBag')}</small>
          )}
        </div>
      </div>
      <div className="team__exp">
        <div className="hp__row"><span>{t('team.exp')}</span><span>{member.exp - member.expThis}/{span}</span></div>
        <div className="hp__bar"><div className="hp__fill hp__fill--ok" style={{ width: `${pct}%`, background: '#4aa8ff' }} /></div>
      </div>
      </>
      )}
      <button type="button" className="team__swap" onClick={onSwap}>{swapping ? t('team.swapCancel') : t('team.swap')}</button>
      {protectedReason ? (
        <p className="team__protected">{protectedReason}</p>
      ) : confirming ? (
        <div className="team__confirm" role="alertdialog">
          <p>{t('team.releaseAsk', { name: member.name })}</p>
          <div>
            <button type="button" className="team__danger" onClick={onRelease}>{t('team.releaseConfirm')}</button>
            <button type="button" className="team__mini" onClick={() => setConfirming(false)}>{t('team.releaseCancel')}</button>
          </div>
        </div>
      ) : (
        <button type="button" className="team__release" onClick={() => setConfirming(true)}>{t('team.release')}</button>
      )}
    </aside>
  );
}

/** Página «Movimientos»: los que usa en combate, con sus datos, y flechas para cambiarles el orden. */
function MovesPage({ member, onOrder }: { member: PartyMemberInfo; onOrder: (order: number[]) => void }) {
  const t = useT();
  const [moves, setMoves] = useState<BattleMove[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadMemberMoves(member.speciesId, member.level, member.moveOrder)
      .then((m) => !cancelled && setMoves(m))
      .catch((e) => !cancelled && setError(e instanceof Error ? e.message : String(e)));
    return () => {
      cancelled = true;
    };
    // Solo al abrir la página: el orden se mantiene en el estado local mientras se reordena
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [member.id, member.speciesId, member.level]);

  const move = async (from: number, to: number) => {
    if (!moves || to < 0 || to >= moves.length) return;
    const next = [...moves];
    [next[from], next[to]] = [next[to], next[from]];
    setMoves(next);
    const order = next.map((m) => m.id);
    onOrder(order);
    try {
      await saveMoveOrder(member.id, order);
    } catch (e) {
      setError(t('team.saveError', { error: e instanceof Error ? e.message : String(e) }));
    }
  };

  if (error) return <p className="quiz__msg quiz__msg--error">{error}</p>;
  if (!moves) return <p>{t('common.loading')}</p>;
  if (moves.length === 0) return <p className="team__empty">{t('moves.none')}</p>;
  return (
    <div className="team__moves">
      <p className="team__movehint">{t('moves.hint')}</p>
      <ol>
        {moves.map((m, i) => (
          <li key={m.id}>
            <div className="team__moveinfo">
              <span className="team__movename">{m.name}</span>
              <span className="chip" style={{ background: typeColor(m.type) }}>{typeLabel(m.type)}</span>
              <small>
                {t(`moves.cat.${m.category}` as TextKey)} · {t('moves.power')} {m.power ?? '—'} · {t('moves.accuracy')} {m.accuracy ?? '—'} · {t('moves.pp')} {m.maxPp}
              </small>
            </div>
            <div className="team__movebtns">
              <button type="button" title={t('moves.up')} aria-label={t('moves.up')} disabled={i === 0} onClick={() => void move(i, i - 1)}>▲</button>
              <button type="button" title={t('moves.down')} aria-label={t('moves.down')} disabled={i === moves.length - 1} onClick={() => void move(i, i + 1)}>▼</button>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
