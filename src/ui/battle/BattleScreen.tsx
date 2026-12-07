import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  MAX_TEAM,
  PLAYER_ACTIVE,
  autoReplace,
  createBattle,
  liveActive,
  liveReserve,
  replaceFainted,
  resolveTurn,
  type Action,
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

/** Lo que se ve de cada Pokémon: se actualiza poco a poco mientras se reproducen los sucesos. */
interface Mon {
  speciesId: number;
  name: string;
  level: number;
  hp: number;
  maxHp: number;
}
type View = Record<Side, Mon[]>;

const toMon = (c: Combatant): Mon => ({ speciesId: c.speciesId, name: c.name, level: c.level, hp: c.hp, maxHp: c.stats.hp });
const snapshot = (s: BattleState): View => ({ player: s.teams.player.map(toMon), enemy: s.teams.enemy.map(toMon) });

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const STEP_MS = 750;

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

  const battle = useRef<BattleState | null>(null);
  const chart = useRef<Effectiveness | null>(null);
  const [view, setView] = useState<View | null>(null);
  const viewRef = useRef<View | null>(null);
  const [phase, setPhase] = useState<Phase>({ kind: 'loading' });
  const [message, setMessage] = useState('');
  const [fx, setFx] = useState<{ side: Side; slot: number; kind: 'attack' | 'hit'; n: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Órdenes elegidas en este turno, y reservas ya usadas para cambiar
  const pending = useRef<Action[]>([]);
  const commandOrder = useRef<number[]>([]);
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

  const say = useCallback(async (text: string, ms = STEP_MS) => {
    setMessage(text);
    await wait(ms);
  }, []);

  const label = (side: Side, name: string) => (side === 'enemy' ? `${name} salvaje` : name);

  // ---------- Preparación ----------
  useEffect(() => {
    alive.current = true;
    (async () => {
      try {
        if (!enemiesInput || !saveId) throw new Error('Falta el equipo o los rivales.');
        const [party, typeChart] = await Promise.all([loadPlayerParty(saveId), loadTypeChart()]);
        if (!alive.current) return;
        chart.current = typeChart;
        rows.current = party.rows;
        battle.current = createBattle(party.combatants, enemiesInput);
        setViewBoth(snapshot(battle.current));
        const names = enemiesInput.map((e) => e.name);
        setPhase({ kind: 'busy' });
        await say(
          names.length === 1 ? `¡Ha aparecido un ${names[0]} salvaje!` : `¡Han aparecido ${names.length} Pokémon salvajes!`,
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
    commandOrder.current = liveActive(s, 'player');
    const first = commandOrder.current[0];
    setMessage('');
    setPhase({ kind: 'menu', slot: first });
  };

  /** Pasa al siguiente Pokémon que debe recibir orden; si no queda ninguno, juega el turno. */
  const nextCommand = (doneSlot: number) => {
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
    setPhase({ kind: 'menu', slot: order[i - 1] });
  };

  const chooseMove = (slot: number, moveIndex: number) => {
    const s = battle.current!;
    const targets = liveActive(s, 'enemy');
    const move = s.teams.player[slot].moves[moveIndex];
    // Los de estado no necesitan objetivo; con un solo enemigo vivo tampoco se pregunta
    if (targets.length === 1 || (move && move.category === 'status')) {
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
    switch (ev.type) {
      case 'move':
        flash(ev.side, ev.slot, 'attack');
        return say(`¡${label(ev.side, v[ev.side][ev.slot].name)} usó ${ev.move}!`);
      case 'miss':
        return say('¡Pero falló!', 650);
      case 'noPp':
        return say('¡No le quedan PP a ese movimiento!', 650);
      case 'status':
        return say('Pero no pasó nada…', 650);
      case 'noEffect':
        return say(`No afecta a ${label(ev.side, v[ev.side][ev.slot].name)}…`, 900);
      case 'damage': {
        flash(ev.side, ev.slot, 'hit');
        patchView((n) => (n[ev.side][ev.slot].hp = ev.hp));
        await wait(500);
        if (ev.crit) await say('¡Golpe crítico!', 600);
        if (ev.effectiveness > 1) await say('¡Es muy eficaz!', 650);
        else if (ev.effectiveness < 1) await say('No es muy eficaz…', 650);
        return;
      }
      case 'faint':
        return say(`¡${label(ev.side, ev.name)} se ha debilitado!`, 900);
      case 'switch':
        patchView((n) => {
          const t = n[ev.side];
          [t[ev.slot], t[ev.with]] = [t[ev.with], t[ev.slot]];
        });
        if (ev.side === 'player') {
          const r = rows.current;
          [r[ev.slot], r[ev.with]] = [r[ev.with], r[ev.slot]];
        }
        return say(ev.side === 'player' ? `¡${ev.from}, vuelve! ¡Adelante, ${ev.to}!` : `El rival cambia a ${ev.to}.`, 900);
      default:
        return;
    }
  };

  const playTurn = async () => {
    const s = battle.current!;
    setPhase({ kind: 'busy' });
    const events = resolveTurn(s, pending.current, chart.current!, Math.random);
    for (const ev of events) {
      if (!alive.current) return;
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
      setMessage('Todo tu equipo se ha debilitado…');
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
    await say('¡Has ganado el combate!', 1000);

    const defeated = s.teams.enemy.filter((e) => e.hp === 0);
    const sharers = [...Array(s.active.player).keys()].filter((i) => s.teams.player[i]?.hp > 0 && rows.current[i]);
    const each = expShare(expForDefeated(defeated.map((e) => e.level)), sharers.length);
    const changed: PartyRow[] = [];
    for (const i of sharers) {
      const name = viewRef.current!.player[i].name;
      const result = applyExp(rows.current[i].level, rows.current[i].exp, each);
      await say(`¡${name} gana ${each} puntos de experiencia!`, 900);
      if (result.gained > 0) {
        patchView((n) => (n.player[i].level = result.level));
        await say(`¡${name} sube al nivel ${result.level}!`, 1100);
      }
      rows.current[i] = { ...rows.current[i], level: result.level, exp: result.exp };
      changed.push(rows.current[i]);
    }
    try {
      await savePartyProgress(changed);
    } catch (e) {
      console.error('[Combate] No se pudo guardar el progreso:', e);
      await say('(No se ha podido guardar el progreso del equipo.)', 1200);
    }

    offers.current = defeated.filter(() => Math.random() < RECRUIT_CHANCE);
    await nextOffer();
  };

  /** Pasa por los rivales que piden unirse; con el equipo lleno solo se avisa. */
  const nextOffer = async () => {
    for (;;) {
      const o = offers.current.shift();
      if (!o) {
        setMessage('¡Has ganado el combate!');
        setPhase({ kind: 'over', won: true });
        return;
      }
      if (rows.current.length >= MAX_TEAM) {
        await say(`${o.name} quería unirse, pero tu equipo está completo.`, 1400);
        continue;
      }
      offer.current = o;
      setMessage(`¡${o.name} (Nv. ${o.level}) quiere unirse a tu equipo!`);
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
          row.slot < PLAYER_ACTIVE ? `¡${o.name} se ha unido a tu equipo!` : `¡${o.name} se ha unido a tu equipo, en la reserva!`,
          1300,
        );
      } catch (e) {
        await say(`No se pudo reclutar: ${e instanceof Error ? e.message : String(e)}`, 1800);
      }
    } else {
      await say(`${o.name} se marcha tranquilamente.`, 1000);
    }
    await nextOffer();
  };

  /** Si algún activo del jugador cayó y queda reserva, pide quién lo sustituye. */
  const askReplacement = () => {
    const s = battle.current!;
    const fallen = [...Array(s.active.player).keys()].find((i) => s.teams.player[i].hp === 0);
    if (fallen !== undefined && liveReserve(s, 'player').length > 0) {
      setMessage('Elige a quién sacar al combate.');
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
    await say('¡Has huido sin problemas!', 900);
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
        <button onClick={endBattle}>Volver al mapa</button>
      </main>
    );
  }
  if (!view || !s) return <main className="battle battle--center"><p>Preparando el combate…</p></main>;

  const FxClass = (side: Side, slot: number) =>
    fx && fx.side === side && fx.slot === slot ? `fx-${fx.kind}-${side}` : '';

  return (
    <main className={`battle ${enemyCards.length > 4 ? 'battle--crowd' : ''}`}>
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
        <div className="battle__message" aria-live="polite">{message || ' '}</div>
        <div className="battle__menu">
          {phase.kind === 'menu' && (
            <>
              <p className="battle__ask">¿Qué hará {view.player[phase.slot].name}?</p>
              <button onClick={() => setPhase({ kind: 'moves', slot: phase.slot })}>Atacar</button>
              <button
                onClick={() => setPhase({ kind: 'switch', slot: phase.slot })}
                disabled={availableReserve(s, pending.current).length === 0}
              >
                Cambiar
              </button>
              <button className="secondary" onClick={flee}>Huir</button>
              {commandOrder.current.indexOf(phase.slot) > 0 && (
                <button className="secondary" onClick={() => back(phase.slot)}>← Anterior</button>
              )}
            </>
          )}

          {phase.kind === 'moves' && (
            <>
              <p className="battle__ask">Elige un movimiento</p>
              <div className="battle__moves">
                {s.teams.player[phase.slot].moves.map((mv, i) => (
                  <button key={mv.id} disabled={mv.pp <= 0} onClick={() => chooseMove(phase.slot, i)}>
                    <span>{mv.name}</span>
                    <small>{mv.type} · {mv.power ? `Pot. ${mv.power}` : 'Estado'} · PP {mv.pp}/{mv.maxPp}</small>
                  </button>
                ))}
                {s.teams.player[phase.slot].moves.every((m) => m.pp <= 0) && (
                  <button onClick={() => chooseMove(phase.slot, -1)}>Forcejeo</button>
                )}
              </div>
              <button className="secondary" onClick={() => setPhase({ kind: 'menu', slot: phase.slot })}>Volver</button>
            </>
          )}

          {phase.kind === 'target' && (
            <>
              <p className="battle__ask">Toca al rival al que atacar</p>
              <button className="secondary" onClick={() => setPhase({ kind: 'moves', slot: phase.slot })}>Volver</button>
            </>
          )}

          {(phase.kind === 'switch' || phase.kind === 'replace') && (
            <>
              <p className="battle__ask">{phase.kind === 'switch' ? 'Cambiar por…' : 'Elige a quién sacar'}</p>
              <div className="battle__moves">
                {availableReserve(s, phase.kind === 'switch' ? pending.current : []).map((i) => {
                  const m = view.player[i];
                  return (
                    <button
                      key={i}
                      onClick={() => (phase.kind === 'switch' ? chooseSwitch(phase.slot, i) : void chooseReplacement(phase.slot, i))}
                    >
                      <span>{m.name} Nv. {m.level}</span>
                      <small>PS {m.hp}/{m.maxHp}</small>
                    </button>
                  );
                })}
              </div>
              {phase.kind === 'switch' && (
                <button className="secondary" onClick={() => setPhase({ kind: 'menu', slot: phase.slot })}>Volver</button>
              )}
            </>
          )}

          {phase.kind === 'recruit' && (
            <>
              <button onClick={() => void answerOffer(true)}>¡Bienvenido al equipo!</button>
              <button className="secondary" onClick={() => void answerOffer(false)}>Dejar que se marche</button>
            </>
          )}

          {phase.kind === 'over' && <button onClick={endBattle}>Continuar</button>}
        </div>
      </section>
    </main>
  );
}

/** Reservas vivas que aún no se han elegido para cambiar en este turno. */
function availableReserve(s: BattleState, pending: Action[]): number[] {
  const used = new Set(pending.filter((a) => a.kind === 'switch').map((a) => (a as { with: number }).with));
  return liveReserve(s, 'player').filter((i) => !used.has(i));
}

function HpPlate({ mon }: { mon: Mon }) {
  const pct = Math.max(0, Math.round((mon.hp / mon.maxHp) * 100));
  const tone = pct > 50 ? 'ok' : pct > 20 ? 'warn' : 'low';
  return (
    <div className="hp">
      <div className="hp__row">
        <span className="hp__name">{mon.name}</span>
        <span className="hp__lv">Nv. {mon.level}</span>
      </div>
      <div className="hp__bar" role="progressbar" aria-valuenow={mon.hp} aria-valuemin={0} aria-valuemax={mon.maxHp}>
        <div className={`hp__fill hp__fill--${tone}`} style={{ width: `${pct}%` }} />
      </div>
      <div className="hp__num">{mon.hp}/{mon.maxHp}</div>
    </div>
  );
}
