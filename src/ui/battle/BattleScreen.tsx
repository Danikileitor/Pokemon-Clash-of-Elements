import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  MAX_TEAM,
  PLAYER_ACTIVE,
  autoReplace,
  chooseEnemyActions,
  createBattle,
  liveActive,
  liveReserve,
  needsTarget,
  replaceFainted,
  resolveTurn,
  turnOrder,
  type Action,
  type Ailment,
  type BattleEvent,
  type BattleState,
  type Combatant,
  type Effectiveness,
  type Side,
} from '@/battle/engine';
import { applyExp, expForDefeated, expShare, RECRUIT_CHANCE } from '@/battle/progress';
import { loadPlayerParty, loadTypeChart, recruitToParty, savePartyProgress, type PartyRow } from '@/data/battleData';
import { useGame } from '@/game/store';
import { SpriteCanvas } from '@/ui/battle/SpriteCanvas';
import { useT } from '@/i18n';
import { typeLabel } from '@/data/typeInfo';
import { portraitUrl } from '@/lib/sprites';
import type { TextKey } from '@/i18n';

/** Lo que se ve de cada Pokémon: se actualiza poco a poco mientras se reproducen los sucesos. */
interface Mon {
  speciesId: number;
  name: string;
  level: number;
  hp: number;
  maxHp: number;
  status: Ailment | null;
  confused: boolean;
}
type View = Record<Side, Mon[]>;

const toMon = (c: Combatant): Mon => ({ speciesId: c.speciesId, name: c.name, level: c.level, hp: c.hp, maxHp: c.stats.hp, status: c.status, confused: c.confusion > 0 });
const snapshot = (s: BattleState): View => ({ player: s.teams.player.map(toMon), enemy: s.teams.enemy.map(toMon) });

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const STEP_MS = 750;

interface LogEntry {
  text: string;
  kind: 'line' | 'turn' | 'detail';
}

type Phase =
  | { kind: 'loading' }
  | { kind: 'busy' } // se está reproduciendo un mensaje o un turno
  | { kind: 'menu'; slot: number }
  | { kind: 'moves'; slot: number }
  | { kind: 'target'; slot: number; moveIndex: number }
  | { kind: 'switch'; slot: number } // elegir de la reserva para cambiar
  | { kind: 'replace'; slot: number } // sustituir a un debilitado
  | { kind: 'recruit'; name: string; level: number } // un rival derrotado pide unirse
  | { kind: 'over'; won: boolean };

export function BattleScreen() {
  const enemiesInput = useGame((s) => s.enemies);
  const saveId = useGame((s) => s.saveId);
  const endBattle = useGame((s) => s.endBattle);
  const t = useT();
  const tRef = useRef(t);
  tRef.current = t; // los procesos largos (turnos, mensajes) usan siempre el idioma actual

  const battle = useRef<BattleState | null>(null);
  const chart = useRef<Effectiveness | null>(null);
  const [view, setView] = useState<View | null>(null);
  const viewRef = useRef<View | null>(null);
  const [phase, setPhase] = useState<Phase>({ kind: 'loading' });
  const [message, setMessage] = useState('');
  /** Historial completo del combate. */
  const [log, setLog] = useState<LogEntry[]>([]);
  const [historyOpen, setHistoryOpen] = useState(false);
  const addLog = useCallback((text: string, kind: LogEntry['kind'] = 'line') => setLog((l) => [...l, { text, kind }]), []);
  const [fx, setFx] = useState<{ side: Side; slot: number; kind: 'attack' | 'hit'; n: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Órdenes elegidas en este turno, y reservas ya usadas para cambiar
  const pending = useRef<Action[]>([]);
  const commandOrder = useRef<number[]>([]);
  /** Lo que hará el enemigo este turno (se decide al empezar la ronda para poder mostrar el orden). */
  const enemyPlan = useRef<Action[]>([]);
  /** Barra de orden de turnos: quién actúa y en qué orden; `current` es quien está actuando ahora. */
  const [order, setOrder] = useState<{ list: { side: Side; slot: number }[]; current: string | null; done: string[] }>({ list: [], current: null, done: [] });
  const refreshOrder = () => {
    const st = battle.current;
    if (st) setOrder({ list: turnOrder(st, pending.current, enemyPlan.current), current: null, done: [] });
  };
  const alive = useRef(true);
  /** Datos guardados de cada miembro, en el mismo orden que el equipo del motor (se reordena con los cambios). */
  const rows = useRef<PartyRow[]>([]);
  const offers = useRef<Combatant[]>([]);
  const offer = useRef<Combatant | null>(null);

  const setViewBoth = (v: View) => {
    viewRef.current = v;
    setView(v);
  };
  const patchView = (fn: (v: View) => void) => {
    const v = viewRef.current;
    if (!v) return;
    const next: View = { player: v.player.map((m) => ({ ...m })), enemy: v.enemy.map((m) => ({ ...m })) };
    fn(next);
    setViewBoth(next);
  };

  /** Muestra un mensaje, lo anota en el historial y espera un momento. */
  const say = useCallback(
    async (text: string, ms = STEP_MS) => {
      setMessage(text);
      addLog(text);
      await wait(ms);
    },
    [addLog],
  );

  const label = (side: Side, name: string) => (side === 'enemy' ? tRef.current('battle.wild', { name }) : name);

  // ---------- Preparación ----------
  useEffect(() => {
    alive.current = true;
    (async () => {
      try {
        if (!enemiesInput || !saveId) throw new Error(tRef.current('battle.missingData'));
        const [party, typeChart] = await Promise.all([loadPlayerParty(saveId), loadTypeChart()]);
        if (!alive.current) return;
        chart.current = typeChart;
        rows.current = party.rows;
        battle.current = createBattle(party.combatants, enemiesInput);
        setViewBoth(snapshot(battle.current));
        const names = enemiesInput.map((e) => e.name);
        setPhase({ kind: 'busy' });
        await say(
          names.length === 1
            ? tRef.current('battle.appearedOne', { name: names[0] })
            : tRef.current('battle.appearedMany', { n: names.length }),
          1400,
        );
        if (alive.current) beginCommands();
      } catch (e) {
        if (alive.current) setError(e instanceof Error ? e.message : String(e));
      }
    })();
    return () => {
      alive.current = false;
    };
    // Solo al montar el combate
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ---------- Elección de órdenes ----------
  const beginCommands = () => {
    const s = battle.current!;
    pending.current = [];
    enemyPlan.current = chooseEnemyActions(s, chart.current!, Math.random);
    refreshOrder();
    commandOrder.current = liveActive(s, 'player');
    const first = commandOrder.current[0];
    setMessage('');
    setPhase({ kind: 'menu', slot: first });
  };

  /** Pasa al siguiente Pokémon que debe recibir orden; si no queda ninguno, juega el turno. */
  const nextCommand = (doneSlot: number) => {
    refreshOrder();
    const order = commandOrder.current;
    const next = order[order.indexOf(doneSlot) + 1];
    if (next === undefined) void playTurn();
    else setPhase({ kind: 'menu', slot: next });
  };

  /** Deshace la orden anterior y vuelve a su menú. */
  const back = (slot: number) => {
    const order = commandOrder.current;
    const i = order.indexOf(slot);
    if (i <= 0) {
      setPhase({ kind: 'menu', slot });
      return;
    }
    pending.current = pending.current.filter((a) => a.slot !== order[i - 1]);
    refreshOrder();
    setPhase({ kind: 'menu', slot: order[i - 1] });
  };

  const chooseMove = (slot: number, moveIndex: number) => {
    const s = battle.current!;
    const targets = liveActive(s, 'enemy');
    const move = s.teams.player[slot].moves[moveIndex];
    // Los que no apuntan a un rival concreto no piden objetivo; con un solo enemigo vivo tampoco se pregunta
    if (targets.length === 1 || (move && !needsTarget(move))) {
      pending.current.push({ kind: 'move', slot, moveIndex, target: { side: 'enemy', slot: targets[0] } });
      nextCommand(slot);
    } else {
      setPhase({ kind: 'target', slot, moveIndex });
    }
  };

  const chooseTarget = (slot: number, moveIndex: number, targetSlot: number) => {
    pending.current.push({ kind: 'move', slot, moveIndex, target: { side: 'enemy', slot: targetSlot } });
    nextCommand(slot);
  };

  const chooseSwitch = (slot: number, withSlot: number) => {
    pending.current.push({ kind: 'switch', slot, with: withSlot });
    nextCommand(slot);
  };

  // ---------- Reproducción del turno ----------
  const flash = (side: Side, slot: number, kind: 'attack' | 'hit') => setFx({ side, slot, kind, n: Math.random() });

  const showEvent = async (ev: BattleEvent) => {
    const v = viewRef.current!;
    const T = tRef.current;
    const who = (side: Side, slot: number) => label(side, v[side][slot].name);
    switch (ev.type) {
      case 'turn':
        addLog(T('battle.turn', { n: ev.turn }), 'turn');
        return;
      case 'move':
        flash(ev.side, ev.slot, 'attack');
        return say(T('battle.used', { who: who(ev.side, ev.slot), move: ev.move === 'struggle' ? T('battle.struggle') : ev.move }));
      case 'miss':
        return say(T('battle.missed'), 650);
      case 'noPp':
        return say(T('battle.noPp'), 650);
      case 'status':
        return say(T('battle.nothing'), 650);
      case 'noEffect':
        return say(T('battle.noEffect', { who: who(ev.side, ev.slot) }), 900);
      case 'damage': {
        flash(ev.side, ev.slot, 'hit');
        patchView((n) => (n[ev.side][ev.slot].hp = ev.hp));
        addLog(T('battle.damage', { who: who(ev.side, ev.slot), amount: ev.amount, hp: ev.hp, max: v[ev.side][ev.slot].maxHp }), 'detail');
        await wait(500);
        if (ev.crit) await say(T('battle.crit'), 600);
        if (ev.effectiveness > 1) await say(T('battle.superEffective'), 650);
        else if (ev.effectiveness < 1) await say(T('battle.notEffective'), 650);
        return;
      }
      case 'failed':
        return say(T('battle.failedEffect'), 700);
      case 'ailment':
        patchView((n) => (n[ev.side][ev.slot].status = ev.ailment));
        return say(T(`battle.ailment.${ev.ailment}`, { who: who(ev.side, ev.slot) }), 900);
      case 'cured':
        patchView((n) => (n[ev.side][ev.slot].status = null));
        return say(T(`battle.cured.${ev.ailment}`, { who: who(ev.side, ev.slot) }), 800);
      case 'confused':
        patchView((n) => (n[ev.side][ev.slot].confused = true));
        return say(T('battle.confused', { who: who(ev.side, ev.slot) }), 800);
      case 'confusionEnd':
        patchView((n) => (n[ev.side][ev.slot].confused = false));
        return say(T('battle.confusionEnd', { who: who(ev.side, ev.slot) }), 800);
      case 'confusionHit':
        flash(ev.side, ev.slot, 'hit');
        patchView((n) => (n[ev.side][ev.slot].hp = ev.hp));
        return say(T('battle.confusionHit', { who: who(ev.side, ev.slot), amount: ev.amount }), 900);
      case 'cantMove':
        return say(T(`battle.cantMove.${ev.reason}`, { who: who(ev.side, ev.slot) }), 900);
      case 'statusDamage':
        flash(ev.side, ev.slot, 'hit');
        patchView((n) => (n[ev.side][ev.slot].hp = ev.hp));
        return say(T(`battle.statusDamage.${ev.ailment}`, { who: who(ev.side, ev.slot), amount: ev.amount }), 800);
      case 'stat': {
        const size = Math.min(3, Math.abs(ev.change));
        return say(T(`battle.stat.${ev.change > 0 ? 'up' : 'down'}${size}` as TextKey, { who: who(ev.side, ev.slot), stat: T(`battle.statName.${ev.stat}`) }), 800);
      }
      case 'statLimit':
        return say(T(ev.up ? 'battle.stat.maxUp' : 'battle.stat.maxDown', { who: who(ev.side, ev.slot), stat: T(`battle.statName.${ev.stat}`) }), 800);
      case 'heal':
        patchView((n) => (n[ev.side][ev.slot].hp = ev.hp));
        return say(T('battle.heal', { who: who(ev.side, ev.slot), amount: ev.amount }), 800);
      case 'recoil':
        flash(ev.side, ev.slot, 'hit');
        patchView((n) => (n[ev.side][ev.slot].hp = ev.hp));
        return say(T('battle.recoil', { who: who(ev.side, ev.slot), amount: ev.amount }), 800);
      case 'hits':
        return say(T('battle.hits', { n: ev.count }), 700);
      case 'faint':
        return say(T('battle.fainted', { who: label(ev.side, ev.name) }), 900);
      case 'switch':
        patchView((n) => {
          const team = n[ev.side];
          [team[ev.slot], team[ev.with]] = [team[ev.with], team[ev.slot]];
          team[ev.with].confused = false;
        });
        if (ev.side === 'player') {
          const r = rows.current;
          [r[ev.slot], r[ev.with]] = [r[ev.with], r[ev.slot]];
        }
        return say(ev.side === 'player' ? T('battle.switchPlayer', { from: ev.from, to: ev.to }) : T('battle.switchEnemy', { to: ev.to }), 900);
      default:
        return;
    }
  };

  const playTurn = async () => {
    const s = battle.current!;
    setPhase({ kind: 'busy' });
    const list = turnOrder(s, pending.current, enemyPlan.current);
    setOrder({ list, current: null, done: [] });
    const events = resolveTurn(s, pending.current, chart.current!, Math.random, enemyPlan.current);
    for (const ev of events) {
      if (!alive.current) return;
      // Marca en la barra quién está actuando
      if ('side' in ev && (ev.type === 'move' || ev.type === 'cantMove' || ev.type === 'switch' || ev.type === 'noPp' || ev.type === 'confusionHit')) {
        const key = `${ev.side}:${ev.slot}`;
        setOrder((o) => ({ ...o, current: key, done: o.current && o.current !== key ? [...o.done, o.current] : o.done }));
      }
      await showEvent(ev);
    }
    if (!alive.current) return;
    await afterTurn();
  };

  /** Tras un turno: fin del combate, sustituciones o siguiente ronda. */
  const afterTurn = async () => {
    const s = battle.current!;
    if (s.winner === 'player') {
      await rewards();
      return;
    }
    if (s.winner) {
      setMessage(tRef.current('battle.lost'));
      addLog(tRef.current('battle.lost'));
      setPhase({ kind: 'over', won: false });
      return;
    }
    for (const ev of autoReplace(s, 'enemy')) await showEvent(ev);
    askReplacement();
  };

  /** Victoria: experiencia para los activos que siguen en pie y, después, posibles reclutas. */
  const rewards = async () => {
    const s = battle.current!;
    setPhase({ kind: 'busy' });
    await say(tRef.current('battle.won'), 1000);

    const defeated = s.teams.enemy.filter((e) => e.hp === 0);
    const sharers = [...Array(s.active.player).keys()].filter((i) => s.teams.player[i]?.hp > 0 && rows.current[i]);
    const each = expShare(expForDefeated(defeated.map((e) => e.level)), sharers.length);
    const changed: PartyRow[] = [];
    for (const i of sharers) {
      const name = viewRef.current!.player[i].name;
      const result = applyExp(rows.current[i].level, rows.current[i].exp, each);
      await say(tRef.current('battle.gainExp', { name, n: each }), 900);
      if (result.gained > 0) {
        patchView((n) => (n.player[i].level = result.level));
        await say(tRef.current('battle.levelUp', { name, level: result.level }), 1100);
      }
      rows.current[i] = { ...rows.current[i], level: result.level, exp: result.exp };
      changed.push(rows.current[i]);
    }
    try {
      await savePartyProgress(changed);
    } catch (e) {
      console.error('[Combate] No se pudo guardar el progreso:', e);
      await say(tRef.current('battle.saveFailed'), 1200);
    }

    offers.current = defeated.filter(() => Math.random() < RECRUIT_CHANCE);
    await nextOffer();
  };

  /** Pasa por los rivales que piden unirse; con el equipo lleno solo se avisa. */
  const nextOffer = async () => {
    for (;;) {
      const o = offers.current.shift();
      if (!o) {
        setMessage(tRef.current('battle.won'));
        setPhase({ kind: 'over', won: true });
        return;
      }
      if (rows.current.length >= MAX_TEAM) {
        await say(tRef.current('battle.recruitFull', { name: o.name }), 1400);
        continue;
      }
      offer.current = o;
      const ask = tRef.current('battle.recruitAsk', { name: o.name, level: o.level });
      setMessage(ask);
      addLog(ask);
      setPhase({ kind: 'recruit', name: o.name, level: o.level });
      return;
    }
  };

  const answerOffer = async (accept: boolean) => {
    const o = offer.current;
    if (!o || !saveId) return;
    setPhase({ kind: 'busy' });
    if (accept) {
      try {
        const row = await recruitToParty(saveId, rows.current, o.speciesId, o.level);
        rows.current.push(row);
        await say(
          row.slot < PLAYER_ACTIVE ? tRef.current('battle.recruited', { name: o.name }) : tRef.current('battle.recruitedReserve', { name: o.name }),
          1300,
        );
      } catch (e) {
        await say(tRef.current('battle.recruitFailed', { error: e instanceof Error ? e.message : String(e) }), 1800);
      }
    } else {
      await say(tRef.current('battle.leaves', { name: o.name }), 1000);
    }
    await nextOffer();
  };

  /** Si algún activo del jugador cayó y queda reserva, pide quién lo sustituye. */
  const askReplacement = () => {
    const s = battle.current!;
    const fallen = [...Array(s.active.player).keys()].find((i) => s.teams.player[i].hp === 0);
    if (fallen !== undefined && liveReserve(s, 'player').length > 0) {
      setMessage(tRef.current('battle.pickWhoEntersMsg'));
      setPhase({ kind: 'replace', slot: fallen });
    } else {
      beginCommands();
    }
  };

  const chooseReplacement = async (slot: number, withSlot: number) => {
    const s = battle.current!;
    const ev = replaceFainted(s, 'player', slot, withSlot);
    if (!ev) return;
    setPhase({ kind: 'busy' });
    await showEvent(ev);
    askReplacement();
  };

  const flee = async () => {
    setPhase({ kind: 'busy' });
    await say(tRef.current('battle.fled'), 900);
    endBattle();
  };

  // ---------- Pintado ----------
  const s = battle.current;
  // Los rivales van a la derecha: una columna con 1-2, dos columnas con más
  const enemyCols = view && view.enemy.length > 2 ? 2 : 1;
  const activeSlot = phase.kind === 'menu' || phase.kind === 'moves' || phase.kind === 'target' || phase.kind === 'switch' ? phase.slot : null;
  const targeting = phase.kind === 'target';

  const playerCards = useMemo(() => (view ? view.player.slice(0, Math.min(PLAYER_ACTIVE, view.player.length)) : []), [view]);
  const enemyCards = view ? view.enemy.slice(0, s?.active.enemy ?? view.enemy.length) : [];

  if (error) {
    return (
      <main className="battle battle--center">
        <p className="quiz__msg quiz__msg--error">{error}</p>
        <button onClick={endBattle}>{t('battle.backToMap')}</button>
      </main>
    );
  }
  if (!view || !s) return <main className="battle battle--center"><p>{t('battle.preparing')}</p></main>;

  const FxClass = (side: Side, slot: number) =>
    fx && fx.side === side && fx.slot === slot ? `fx-${fx.kind}-${side}` : '';

  return (
    <main className={`battle ${enemyCards.length > 4 ? 'battle--crowd' : ''}`}>
      <ol className="battle__order" aria-label={t('battle.order')}>
        {order.list.map((o) => {
          const m = view[o.side][o.slot];
          if (!m) return null;
          const key = `${o.side}:${o.slot}`;
          const cls = [
            'orderchip',
            `orderchip--${o.side}`,
            order.current === key ? 'orderchip--now' : '',
            order.done.includes(key) ? 'orderchip--done' : '',
            m.hp === 0 ? 'orderchip--fainted' : '',
          ].join(' ');
          return (
            <li key={key} className={cls} title={label(o.side, m.name)}>
              <img src={portraitUrl(m.speciesId)} alt="" width={40} height={40} draggable={false} />
            </li>
          );
        })}
      </ol>
      <section className="battle__field">
        <div className="battle__enemies" style={{ gridTemplateColumns: `repeat(${enemyCols}, minmax(0, 1fr))` }}>
          {enemyCards.map((m, i) => (
            <button
              key={`e${i}`}
              type="button"
              className={`mon mon--enemy ${m.hp === 0 ? 'mon--fainted' : ''} ${targeting && m.hp > 0 ? 'mon--targetable' : ''}`}
              disabled={!(targeting && m.hp > 0)}
              onClick={() => phase.kind === 'target' && chooseTarget(phase.slot, phase.moveIndex, i)}
            >
              <div className={`mon__sprite ${FxClass('enemy', i)}`} key={fx?.side === 'enemy' && fx.slot === i ? fx.n : 'x'}>
                <SpriteCanvas dexId={m.speciesId} direction={6} scale={enemyCards.length > 4 ? 1 : 2} />
              </div>
              <HpPlate mon={m} />
            </button>
          ))}
        </div>

        <div className="battle__players">
          {playerCards.map((m, i) => (
            <div
              key={`p${i}`}
              className={`mon mon--player ${m.hp === 0 ? 'mon--fainted' : ''} ${activeSlot === i ? 'mon--acting' : ''}`}
            >
              <div className={`mon__sprite ${FxClass('player', i)}`} key={fx?.side === 'player' && fx.slot === i ? fx.n : 'x'}>
                <SpriteCanvas dexId={m.speciesId} direction={2} scale={2} />
              </div>
              <HpPlate mon={m} />
            </div>
          ))}
        </div>
      </section>

      <section className="battle__panel">
        <div className="battle__menu">
          {phase.kind === 'menu' && (
            <>
              <p className="battle__ask">{t('battle.whatWillDo', { name: view.player[phase.slot].name })}</p>
              <button onClick={() => setPhase({ kind: 'moves', slot: phase.slot })}>{t('battle.attack')}</button>
              <button
                onClick={() => setPhase({ kind: 'switch', slot: phase.slot })}
                disabled={availableReserve(s, pending.current).length === 0}
              >
                {t('battle.switch')}
              </button>
              <button className="secondary" onClick={flee}>{t('battle.flee')}</button>
              {commandOrder.current.indexOf(phase.slot) > 0 && (
                <button className="secondary" onClick={() => back(phase.slot)}>{t('battle.previous')}</button>
              )}
            </>
          )}

          {phase.kind === 'moves' && (
            <>
              <p className="battle__ask">{t('battle.pickMove')}</p>
              <div className="battle__moves">
                {s.teams.player[phase.slot].moves.map((mv, i) => (
                  <button key={mv.id} disabled={mv.pp <= 0} onClick={() => chooseMove(phase.slot, i)}>
                    <span>{mv.name}</span>
                    <small>{typeLabel(mv.type)} · {mv.power ? t('battle.power', { n: mv.power }) : t('battle.status')} · {t('battle.pp', { n: mv.pp, max: mv.maxPp })}</small>
                  </button>
                ))}
                {s.teams.player[phase.slot].moves.every((m) => m.pp <= 0) && (
                  <button onClick={() => chooseMove(phase.slot, -1)}>{t('battle.struggle')}</button>
                )}
              </div>
              <button className="secondary" onClick={() => setPhase({ kind: 'menu', slot: phase.slot })}>{t('common.back')}</button>
            </>
          )}

          {phase.kind === 'target' && (
            <>
              <p className="battle__ask">{t('battle.tapTarget')}</p>
              <button className="secondary" onClick={() => setPhase({ kind: 'moves', slot: phase.slot })}>{t('common.back')}</button>
            </>
          )}

          {(phase.kind === 'switch' || phase.kind === 'replace') && (
            <>
              <p className="battle__ask">{phase.kind === 'switch' ? t('battle.switchFor') : t('battle.pickWhoEnters')}</p>
              <div className="battle__moves">
                {availableReserve(s, phase.kind === 'switch' ? pending.current : []).map((i) => {
                  const m = view.player[i];
                  return (
                    <button
                      key={i}
                      onClick={() => (phase.kind === 'switch' ? chooseSwitch(phase.slot, i) : void chooseReplacement(phase.slot, i))}
                    >
                      <span>{m.name} {t('level.short', { level: m.level })}</span>
                      <small>{t('battle.hpShort', { hp: m.hp, max: m.maxHp })}</small>
                    </button>
                  );
                })}
              </div>
              {phase.kind === 'switch' && (
                <button className="secondary" onClick={() => setPhase({ kind: 'menu', slot: phase.slot })}>{t('common.back')}</button>
              )}
            </>
          )}

          {phase.kind === 'recruit' && (
            <>
              <button onClick={() => void answerOffer(true)}>{t('battle.welcome')}</button>
              <button className="secondary" onClick={() => void answerOffer(false)}>{t('battle.letGo')}</button>
            </>
          )}

          {phase.kind === 'over' && <button onClick={endBattle}>{t('common.continue')}</button>}
        </div>

        <div className="battle__team" aria-label={t('battle.team')}>
          {view.player.map((m, i) => (
            <div
              key={i}
              className={`teamchip ${i === activeSlot ? 'teamchip--turn' : ''} ${i >= s.active.player ? 'teamchip--reserve' : ''} ${m.hp === 0 ? 'teamchip--fainted' : ''}`}
              title={`${m.name} ${t('level.short', { level: m.level })} · ${t('battle.hpShort', { hp: m.hp, max: m.maxHp })}`}
            >
              <img src={portraitUrl(m.speciesId)} alt="" width={48} height={48} draggable={false} />
              <span className="teamchip__hp"><i style={{ width: `${(m.hp / m.maxHp) * 100}%` }} /></span>
            </div>
          ))}
        </div>

        <div className="battle__message" aria-live="polite">
          {message || ' '}
          <button type="button" className="battle__history-btn" onClick={() => setHistoryOpen(true)}>
            {t('battle.history')}
          </button>
        </div>
      </section>

      {historyOpen && <History log={log} onClose={() => setHistoryOpen(false)} />}
    </main>
  );
}

/** Panel con todo lo ocurrido en el combate, del primer mensaje al último. */
function History({ log, onClose }: { log: LogEntry[]; onClose: () => void }) {
  const t = useT();
  const end = useRef<HTMLLIElement>(null);
  useEffect(() => {
    // Sin devolver nada: el valor de scrollIntoView se interpretaría como función de limpieza
    end.current?.scrollIntoView({ block: 'end' });
  }, [log.length]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="battle__history" role="dialog" aria-label={t('battle.historyTitle')}>
      <div className="battle__history-box">
        <header>
          <h2>{t('battle.historyTitle')}</h2>
          <button type="button" onClick={onClose} aria-label={t('common.close')}>✕</button>
        </header>
        <ol>
          {log.length === 0 && <li className="detail">{t('battle.historyEmpty')}</li>}
          {log.map((e, i) => (
            <li key={i} className={e.kind === 'turn' ? 'turn' : e.kind === 'detail' ? 'detail' : ''}>{e.text}</li>
          ))}
          <li ref={end} aria-hidden="true" />
        </ol>
      </div>
    </div>
  );
}

/** Reservas vivas que aún no se han elegido para cambiar en este turno. */
function availableReserve(s: BattleState, pending: Action[]): number[] {
  const used = new Set(pending.filter((a) => a.kind === 'switch').map((a) => (a as { with: number }).with));
  return liveReserve(s, 'player').filter((i) => !used.has(i));
}

function HpPlate({ mon }: { mon: Mon }) {
  const t = useT();
  const pct = Math.max(0, Math.round((mon.hp / mon.maxHp) * 100));
  const tone = pct > 50 ? 'ok' : pct > 20 ? 'warn' : 'low';
  return (
    <div className="hp">
      <div className="hp__row">
        <span className="hp__name">{mon.name}</span>
        <span className="hp__lv">{t('level.short', { level: mon.level })}</span>
      </div>
      <div className="hp__bar" role="progressbar" aria-valuenow={mon.hp} aria-valuemin={0} aria-valuemax={mon.maxHp}>
        <div className={`hp__fill hp__fill--${tone}`} style={{ width: `${pct}%` }} />
      </div>
      <div className="hp__num">{mon.hp}/{mon.maxHp}</div>
      {mon.hp > 0 && (mon.status || mon.confused) && (
        <div className="hp__badges">
          {mon.status && <span className={`badge badge--${mon.status}`}>{t(`battle.badge.${mon.status}`)}</span>}
          {mon.confused && <span className="badge badge--confusion">{t('battle.badge.confusion')}</span>}
        </div>
      )}
    </div>
  );
}
