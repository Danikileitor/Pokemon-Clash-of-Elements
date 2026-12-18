import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { WeatherLayer } from './WeatherLayer';
import { WEATHER_ICON, type Weather } from '@/battle/weather';
import type { Cue } from '@/game/sfx';
import {
  MAX_TEAM,
  PLAYER_ACTIVE,
  autoReplace,
  chooseEnemyAction,
  endRound,
  enterAll,
  entryEvents,
  itemUsable,
  performAction,
  startRound,
  createBattle,
  liveActive,
  liveReserve,
  needsTarget,
  replaceFainted,
  type Action,
  type Ailment,
  type BattleEvent,
  type BattleState,
  type Combatant,
  type Effectiveness,
  type Side,
} from '@/battle/engine';
import { ITEMS, itemById } from '@/battle/items';
import { AILMENT_FX, TYPE_FX, aura, burst, projectile, type Point } from '@/ui/battle/effects';
import { sfx } from '@/game/sfx';
import { playCry, preloadCries } from '@/game/cries';
import { loadBag, loadEvolutionOptions, loadCombatants, maxHpAt, type EvolutionOption, loadPlayerParty, loadTypeChart, type Bag, type PartyRow } from '@/data/battleData';
import { evolveOnServer } from '@/data/itemsServer';
import { claimBattle, fetchPartyRows, recruitFromTicket, type BattleOutcome, type ClaimResult, type TeamReport } from '@/data/battles';
import { finishDuel } from '@/game/duel';
import { useGame } from '@/game/store';
import { ZONES } from '@/world/zones';
import { SpriteCanvas } from '@/ui/battle/SpriteCanvas';
import { useLang, useT } from '@/i18n';
import { typeLabel } from '@/data/typeInfo';
import { Portrait } from '@/ui/Portrait';
import { GUARDIAN_AIDS, GUARDIAN_ELEMENT, GUARDIAN_SPECIES, type AidKind, type GuardianId } from '@/battle/aidDefs';
import { ReleasePicker } from '@/ui/battle/ReleasePicker';
import { hasReleasable, removeAndCompact } from '@/battle/recruit';
import { loadPartyInfo, type PartyMemberInfo } from '@/data/party';
import { EvolutionScreen } from '@/ui/battle/EvolutionScreen';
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
  /** Nombre de su habilidad (solo se enseña en los Pokémon del jugador). */
  ability: string | null;
  /** Rival de jefe (un Guardián). */
  boss: boolean;
}
type View = Record<Side, Mon[]>;

/** Sonido con el que empieza cada clima. */
const WEATHER_CUE: Record<Weather, Cue> = { sun: 'weatherSun', rain: 'weatherRain', sand: 'weatherSand', hail: 'weatherHail', snow: 'weatherSnow' };
const toMon = (c: Combatant, own: boolean): Mon => ({ speciesId: c.speciesId, name: c.name, level: c.level, hp: c.hp, maxHp: c.stats.hp, status: c.status, confused: c.confusion > 0, ability: own && c.ability ? (c.abilityName ?? c.ability) : null, boss: !!c.boss });
const snapshot = (s: BattleState): View => ({ player: s.teams.player.map((c) => toMon(c, true)), enemy: s.teams.enemy.map((c) => toMon(c, false)) });

const fxColor = (type: string) => TYPE_FX[type]?.colors[0] ?? '#ffffff';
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
  | { kind: 'items'; slot: number } // elegir un objeto de la mochila
  | { kind: 'itemTarget'; slot: number; itemId: string } // elegir a quién se lo das
  | { kind: 'replace'; slot: number } // sustituir a un debilitado
  | { kind: 'recruit'; name: string; level: number; full?: boolean } // un rival derrotado pide unirse (full: no hay sitio)
  | { kind: 'release'; name: string; level: number; speciesId: number } // elige a quién liberar para hacerle sitio
  | { kind: 'over'; won: boolean };

export function BattleScreen() {
  const enemiesInput = useGame((s) => s.enemies);
  const saveId = useGame((s) => s.saveId);
  const ticket = useGame((s) => s.ticket);
  const endBattle = useGame((s) => s.endBattle);
  const duel = useGame((s) => s.duel);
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
  const fxLayer = useRef<HTMLDivElement>(null);
  /** Clima que se ve en el campo y rondas que le quedan (lo mueven los sucesos `weather`). */
  const [weatherView, setWeatherState] = useState<{ kind: Weather; turns: number | null } | null>(null);
  const weatherRef = useRef<{ kind: Weather; turns: number | null } | null>(null);
  const setWeatherView = (w: { kind: Weather; turns: number | null } | null) => {
    weatherRef.current = w;
    setWeatherState(w);
  };
  /** Tipo del último movimiento lanzado: da color al estallido de su golpe. */
  const lastMove = useRef<{ type: string }>({ type: 'normal' });
  const [aidBanner, setAidBanner] = useState<{ guardian: GuardianId; kind: AidKind } | null>(null);
  const [fx, setFx] = useState<{ side: Side; slot: number; kind: 'attack' | 'hit'; n: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Ronda en curso: orden de actuación y por quién va. Cada Pokémon elige y actúa cuando le toca.
  const queue = useRef<{ side: Side; slot: number }[]>([]);
  const qIndex = useRef(-1);
  /** Barra de orden de turnos: `current` es quien actúa ahora y `done` los que ya han actuado en esta ronda. */
  const [order, setOrder] = useState<{ list: { side: Side; slot: number }[]; current: string | null; done: string[] }>({ list: [], current: null, done: [] });
  /** Mochila: cantidad de cada objeto. */
  const bag = useRef<Bag>({});
  const [bagView, setBagView] = useState<Bag>({});
  const alive = useRef(true);
  /** Datos guardados de cada miembro, en el mismo orden que el equipo del motor (se reordena con los cambios). */
  const rows = useRef<PartyRow[]>([]);
  /** Rivales que piden unirse (tal y como los sorteó el servidor al cobrar el combate). */
  const offers = useRef<{ index: number; c: Combatant }[]>([]);
  const offer = useRef<Combatant | null>(null);
  const offerIndex = useRef(0);
  /** Objetos gastados durante el combate: se descuentan de la mochila al cobrar. */
  const itemsUsed = useRef<Record<string, number>>({});
  /** Posiciones del equipo que han subido de nivel en este combate (pueden evolucionar al terminar). */
  const leveled = useRef(new Set<number>());
  const [evolving, setEvolving] = useState<{ name: string; fromId: number; options: EvolutionOption[]; perform: (to: EvolutionOption) => Promise<void>; done: () => void } | null>(null);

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

  // En un duelo el rival no es «salvaje»
  const label = (side: Side, name: string) => (side === 'enemy' && !useGame.getState().duel ? tRef.current('battle.wild', { name }) : name);

  // ---------- Preparación ----------
  useEffect(() => {
    alive.current = true;
    (async () => {
      try {
        if (!enemiesInput || !saveId) throw new Error(tRef.current('battle.missingData'));
        const [party, typeChart, items] = await Promise.all([
          loadPlayerParty(saveId),
          loadTypeChart(),
          loadBag(saveId).catch((e) => {
            console.error('[Combate] No se pudo cargar la mochila:', e);
            return {} as Bag;
          }),
        ]);
        if (!alive.current) return;
        chart.current = typeChart;
        bag.current = items;
        preloadCries([...party.combatants, ...enemiesInput].map((c) => c.speciesId));
        setBagView(items);
        rows.current = party.rows;
        // El clima del lugar (nieve en el Camino de Escarcha…) es el clima de partida del combate
        const zoneWeather = ZONES[useGame.getState().zoneId]?.weather ?? null;
        battle.current = createBattle(party.combatants, enemiesInput, { weather: zoneWeather, ...(useGame.getState().duel?.aids ? { aids: GUARDIAN_AIDS } : {}) });
        setViewBoth(snapshot(battle.current));
        if (zoneWeather) setWeatherView({ kind: zoneWeather, turns: null });
        const names = enemiesInput.map((e) => e.name);
        setPhase({ kind: 'busy' });
        const run = useGame.getState().duel;
        await say(
          run
            ? run.intro
              ? run.intro[useLang.getState().lang].replace(/\{hero\}/g, useGame.getState().heroName ?? '')
              : tRef.current('battle.duelStart', { name: names[0] })
            : names.length === 1
              ? tRef.current('battle.appearedOne', { name: names[0] })
              : tRef.current('battle.appearedMany', { n: names.length }),
          run?.intro ? 2200 : 1400,
        );
        // Si algún activo llega caído de combates anteriores, entra la reserva en su lugar
        const s = battle.current;
        if (alive.current && liveActive(s, 'player').length === 0 && liveReserve(s, 'player').length === 0) {
          s.teams.player.forEach((c) => (c.hp = c.stats.hp)); // equipo entero caído: recuperación total
          setViewBoth(snapshot(s));
        }
        if (zoneWeather && alive.current) {
          sfx.cue(WEATHER_CUE[zoneWeather]);
          await say(tRef.current(`battle.weather.base.${zoneWeather}` as TextKey), 1000);
        }
        // Entran los activos (Intimidación…) y después los suplentes de los caídos
        for (const ev of [...enterAll(s), ...autoReplace(s, 'player')]) {
          if (!alive.current) return;
          await showEvent(ev);
        }
        if (alive.current) beginRound();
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

  // ---------- Rondas: turno a turno ----------
  const keyOf = (o: { side: Side; slot: number }) => `${o.side}:${o.slot}`;

  /** Empieza una ronda: se fija el orden por velocidad y se va dando el turno a cada Pokémon. */
  const beginRound = () => {
    const s = battle.current!;
    const { events, order: list } = startRound(s);
    for (const ev of events) if (ev.type === 'turn') addLog(tRef.current('battle.turn', { n: ev.turn }), 'turn');
    queue.current = list;
    qIndex.current = -1;
    setOrder({ list, current: null, done: [] });
    void nextActor();
  };

  /** Pasa al siguiente Pokémon de la ronda: el enemigo actúa solo y al jugador se le pide la acción. */
  const nextActor = async () => {
    const s = battle.current!;
    for (;;) {
      if (!alive.current) return;
      if (s.winner) return afterTurn();
      qIndex.current += 1;
      const q = queue.current[qIndex.current];
      if (!q) {
        // Fin de la ronda: quemaduras y veneno
        setPhase({ kind: 'busy' });
        setOrder((o) => ({ ...o, current: null, done: queue.current.map(keyOf) }));
        for (const ev of endRound(s)) {
          if (!alive.current) return;
          await showEvent(ev);
        }
        return afterTurn();
      }
      if (s.teams[q.side][q.slot]?.hp <= 0) continue; // lo debilitaron antes de que le tocara
      const done = queue.current.slice(0, qIndex.current).map(keyOf);
      setOrder((o) => ({ ...o, current: keyOf(q), done }));
      playCry(s.teams[q.side][q.slot].speciesId); // el grito marca el comienzo de su turno
      if (q.side === 'player') {
        // el cuadro conserva el último mensaje: nunca se queda vacío
        setPhase({ kind: 'menu', slot: q.slot });
        return;
      }
      setPhase({ kind: 'busy' });
      await wait(550); // deja oír el grito antes de que actúe
      const action = chooseEnemyAction(s, q.slot, chart.current!, Math.random);
      if (action) await runAction('enemy', action);
    }
  };

  /** Resuelve la acción de un Pokémon y reproduce sus sucesos. */
  const runAction = async (side: Side, action: Action) => {
    const s = battle.current!;
    setPhase({ kind: 'busy' });
    const events: BattleEvent[] = [];
    performAction(s, side, action, chart.current!, Math.random, events);
    for (const ev of events) {
      if (!alive.current) return;
      await showEvent(ev);
    }
  };

  /** Acción elegida por el jugador: se resuelve ya y le toca al siguiente. */
  const act = async (action: Action) => {
    await runAction('player', action);
    if (alive.current) void nextActor();
  };

  const chooseMove = (slot: number, moveIndex: number) => {
    const s = battle.current!;
    const targets = liveActive(s, 'enemy');
    const move = s.teams.player[slot].moves[moveIndex];
    // Los que no apuntan a un rival concreto no piden objetivo; con un solo enemigo vivo tampoco se pregunta
    if (targets.length === 1 || (move && !needsTarget(move))) {
      void act({ kind: 'move', slot, moveIndex, target: { side: 'enemy', slot: targets[0] } });
    } else {
      setPhase({ kind: 'target', slot, moveIndex });
    }
  };

  const chooseTarget = (slot: number, moveIndex: number, targetSlot: number) => {
    void act({ kind: 'move', slot, moveIndex, target: { side: 'enemy', slot: targetSlot } });
  };

  const chooseSwitch = (slot: number, withSlot: number) => {
    void act({ kind: 'switch', slot, with: withSlot });
  };

  const chooseItem = (slot: number, itemId: string, target: number) => {
    const left = (bag.current[itemId] ?? 0) - 1;
    if (left < 0) return;
    bag.current = { ...bag.current, [itemId]: left };
    setBagView(bag.current);
    itemsUsed.current[itemId] = (itemsUsed.current[itemId] ?? 0) + 1;
    void act({ kind: 'item', slot, itemId, target });
  };

  // ---------- Reproducción del turno ----------
  /** Centro del sprite de un Pokémon, dentro de la capa de efectos. */
  const spot = (side: Side, slot: number): Point | null => {
    const layer = fxLayer.current;
    const el = layer?.parentElement?.querySelector(`[data-mon="${side}:${slot}"]`);
    if (!layer || !el) return null;
    const r = el.getBoundingClientRect();
    const l = layer.getBoundingClientRect();
    return { x: r.left - l.left + r.width / 2, y: r.top - l.top + r.height * 0.5 };
  };
  /** Efecto de aura (símbolo flotante) sobre un Pokémon. */
  const glow = (side: Side, slot: number, glyph: string, color: string, rise = -1) => {
    const at = spot(side, slot);
    if (fxLayer.current && at) void aura(fxLayer.current, at, glyph, color, rise);
  };
  /** Lanzamiento de un movimiento: proyectil hasta cada objetivo (los físicos solo embisten) o aura si es sobre sí mismo. */
  const cast = (ev: Extract<BattleEvent, { type: 'move' }>): Promise<unknown> => {
    const layer = fxLayer.current;
    const from = spot(ev.side, ev.slot);
    if (!layer || !from) return Promise.resolve();
    return Promise.all(
      ev.targets.map((t) => {
        const to = spot(t.side, t.slot);
        if (!to) return undefined;
        if (t.side === ev.side && t.slot === ev.slot) return aura(layer, to, '✦', fxColor(ev.moveType));
        return ev.category === 'physical' ? undefined : projectile(layer, from, to, ev.moveType);
      }),
    );
  };

  const flash = (side: Side, slot: number, kind: 'attack' | 'hit') => setFx({ side, slot, kind, n: Math.random() });

  const showEvent = async (ev: BattleEvent) => {
    const v = viewRef.current!;
    const T = tRef.current;
    const who = (side: Side, slot: number) => label(side, v[side][slot].name);
    switch (ev.type) {
      case 'turn':
        addLog(T('battle.turn', { n: ev.turn }), 'turn');
        return;
      case 'move': {
        lastMove.current = { type: ev.moveType };
        flash(ev.side, ev.slot, 'attack');
        sfx.cast(ev.moveType, ev.category);
        const casting = cast(ev);
        await say(T('battle.used', { who: who(ev.side, ev.slot), move: ev.move === 'struggle' ? T('battle.struggle') : ev.move }));
        await casting;
        return;
      }
      case 'miss':
        sfx.cue('miss');
        return say(T('battle.missed'), 650);
      case 'noPp':
        return say(T('battle.noPp'), 650);
      case 'status':
        return say(T('battle.nothing'), 650);
      case 'noEffect':
        return say(T('battle.noEffect', { who: who(ev.side, ev.slot) }), 900);
      case 'damage': {
        flash(ev.side, ev.slot, 'hit');
        sfx.hit(ev.effectiveness, ev.crit);
        {
          const at = spot(ev.side, ev.slot);
          if (fxLayer.current && at) void burst(fxLayer.current, at, lastMove.current.type, ev.effectiveness > 1 ? 1.5 : ev.effectiveness < 1 ? 0.6 : 1, ev.crit);
        }
        patchView((n) => (n[ev.side][ev.slot].hp = ev.hp));
        addLog(T('battle.damage', { who: who(ev.side, ev.slot), amount: ev.amount, hp: ev.hp, max: v[ev.side][ev.slot].maxHp }), 'detail');
        await wait(500);
        if (ev.crit) await say(T('battle.crit'), 600);
        if (ev.effectiveness > 1) await say(T('battle.superEffective'), 650);
        else if (ev.effectiveness < 1) await say(T('battle.notEffective'), 650);
        return;
      }
      case 'aid': {
        // Un Guardián exhausto ayuda al Eco: cartel con su retrato y, a continuación, los efectos de la ayuda
        lastMove.current = { type: GUARDIAN_ELEMENT[ev.guardian] };
        sfx.cue('aid');
        setAidBanner({ guardian: ev.guardian, kind: ev.kind });
        await say(T('battle.aid', { guardian: T(`aid.${ev.guardian}.name` as TextKey), title: T(`aid.${ev.kind}` as TextKey) }), 1800);
        setAidBanner(null);
        return;
      }
      case 'item': {
        sfx.cue('item');
        const item = itemById(ev.item);
        return say(T('battle.itemUsed', { who: who(ev.side, ev.slot), item: T(`item.${ev.item}` as TextKey) }), item ? 800 : 400);
      }
      case 'revive':
        sfx.cue('revive');
        glow(ev.side, ev.slot, '✚', '#ffe27a');
        patchView((n) => (n[ev.side][ev.slot].hp = ev.hp));
        return say(T('battle.revived', { who: who(ev.side, ev.slot) }), 900);
      case 'failed':
        return say(T('battle.failedEffect'), 700);
      case 'ailment':
        sfx.cue('ailment');
        glow(ev.side, ev.slot, AILMENT_FX[ev.ailment].glyph, AILMENT_FX[ev.ailment].color);
        patchView((n) => (n[ev.side][ev.slot].status = ev.ailment));
        return say(T(`battle.ailment.${ev.ailment}`, { who: who(ev.side, ev.slot) }), 900);
      case 'cured':
        sfx.cue('cured');
        glow(ev.side, ev.slot, '✦', '#ffffff');
        patchView((n) => (n[ev.side][ev.slot].status = null));
        return say(T(`battle.cured.${ev.ailment}`, { who: who(ev.side, ev.slot) }), 800);
      case 'confused':
        sfx.cue('confused');
        glow(ev.side, ev.slot, AILMENT_FX.confusion.glyph, AILMENT_FX.confusion.color);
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
        sfx.cue('burnTick');
        flash(ev.side, ev.slot, 'hit');
        {
          const at = spot(ev.side, ev.slot);
          if (fxLayer.current && at) void burst(fxLayer.current, at, AILMENT_FX[ev.ailment].type, 0.6);
        }
        patchView((n) => (n[ev.side][ev.slot].hp = ev.hp));
        return say(T(`battle.statusDamage.${ev.ailment}`, { who: who(ev.side, ev.slot), amount: ev.amount }), 800);
      case 'stat': {
        sfx.cue(ev.change > 0 ? 'statUp' : 'statDown');
        glow(ev.side, ev.slot, ev.change > 0 ? '▲' : '▼', ev.change > 0 ? '#5ed17a' : '#ff6b6b', ev.change > 0 ? -1 : 1);
        const size = Math.min(3, Math.abs(ev.change));
        return say(T(`battle.stat.${ev.change > 0 ? 'up' : 'down'}${size}` as TextKey, { who: who(ev.side, ev.slot), stat: T(`battle.statName.${ev.stat}`) }), 800);
      }
      case 'statLimit':
        return say(T(ev.up ? 'battle.stat.maxUp' : 'battle.stat.maxDown', { who: who(ev.side, ev.slot), stat: T(`battle.statName.${ev.stat}`) }), 800);
      case 'heal':
        sfx.cue('heal');
        glow(ev.side, ev.slot, '+', '#5ed17a');
        patchView((n) => (n[ev.side][ev.slot].hp = ev.hp));
        return say(T('battle.heal', { who: who(ev.side, ev.slot), amount: ev.amount }), 800);
      case 'recoil':
        flash(ev.side, ev.slot, 'hit');
        patchView((n) => (n[ev.side][ev.slot].hp = ev.hp));
        return say(T('battle.recoil', { who: who(ev.side, ev.slot), amount: ev.amount }), 800);
      case 'weather': {
        if (ev.reason === 'start' && ev.weather) {
          sfx.cue(WEATHER_CUE[ev.weather]);
          setWeatherView({ kind: ev.weather, turns: ev.turns });
          return say(T(`battle.weather.start.${ev.weather}` as TextKey), 1000);
        }
        if (ev.reason === 'tick' && ev.weather) {
          setWeatherView({ kind: ev.weather, turns: Math.max(0, (ev.turns ?? 1) - 1) }); // las que quedan tras esta ronda
          return say(T(`battle.weather.tick.${ev.weather}` as TextKey), 700);
        }
        if (ev.reason === 'end') {
          const prev = weatherRef.current?.kind;
          setWeatherView(null);
          if (prev) return say(T(`battle.weather.end.${prev}` as TextKey), 900);
        }
        if (ev.reason === 'restore' && ev.weather) {
          // Se acaba el clima provocado y vuelve el del lugar
          sfx.cue(WEATHER_CUE[ev.weather]);
          setWeatherView({ kind: ev.weather, turns: null });
          return say(T(`battle.weather.restore.${ev.weather}` as TextKey), 1000);
        }
        return;
      }
      case 'weatherDamage':
        sfx.cue('burnTick');
        flash(ev.side, ev.slot, 'hit');
        patchView((n) => (n[ev.side][ev.slot].hp = ev.hp));
        return say(T(`battle.weatherDamage.${ev.weather}` as TextKey, { who: who(ev.side, ev.slot), amount: ev.amount }), 800);
      case 'ability':
        glow(ev.side, ev.slot, '✦', '#7ad7ff');
        return say(T(`battle.ability.${ev.reason}` as TextKey, { who: who(ev.side, ev.slot), ability: ev.name }), 900);
      case 'hits':
        return say(T('battle.hits', { n: ev.count }), 700);
      case 'faint':
        playCry(battle.current!.teams[ev.side][ev.slot].speciesId, { faint: true });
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

  /** Cómo ha acabado cada miembro del equipo (vida, estado y objeto equipado) para que el servidor lo guarde. */
  const reportTeam = (shares: Set<number>): TeamReport[] => {
    const st = battle.current!;
    return rows.current.map((r, i) => {
      const c = st.teams.player[i];
      return { id: r.id, hp: c ? c.hp : r.hp, status: c ? c.status : r.status, heldItem: c ? (c.heldItem ?? null) : r.heldItem, shares: shares.has(i) };
    });
  };

  /** Vuelve a leer el equipo ya guardado por el servidor, manteniendo el orden que tiene en el combate. */
  const syncRows = async () => {
    if (!saveId) return;
    try {
      const fresh = await fetchPartyRows(saveId);
      rows.current = rows.current.map((r) => fresh.find((f) => f.id === r.id) ?? r);
    } catch (e) {
      console.error('[Combate] No se pudo releer el equipo:', e);
    }
  };

  /**
   * Cobra el combate con su ticket: el servidor guarda el equipo y calcula las recompensas. Si falla (sin conexión,
   * ticket caducado…) se avisa y se devuelve null: el combate termina sin recompensas.
   */
  const claim = async (outcome: BattleOutcome, shares: Set<number> = new Set()): Promise<ClaimResult | null> => {
    if (!battle.current || !ticket) return null;
    try {
      const result = await claimBattle(ticket, outcome, reportTeam(shares), itemsUsed.current);
      itemsUsed.current = {};
      return result;
    } catch (e) {
      console.error('[Combate] No se pudo cobrar el combate:', e);
      await say(tRef.current('battle.saveFailed'), 1500);
      return null;
    }
  };

  /** Tras una ronda (o si alguien gana a mitad): fin del combate, sustituciones o siguiente ronda. */
  const afterTurn = async () => {
    const s = battle.current!;
    if (s.winner === 'player') {
      await rewards();
      return;
    }
    if (s.winner) {
      setPhase({ kind: 'busy' });
      await say(tRef.current('battle.lost'), 1500);
      await say(tRef.current('battle.blackout'), 1500);
      await claim('loss'); // el servidor cura a todo el equipo
      await syncRows();
      setPhase({ kind: 'over', won: false });
      return;
    }
    for (const ev of autoReplace(s, 'enemy')) await showEvent(ev);
    askReplacement();
  };

  /** Victoria: el servidor reparte la experiencia, las esquirlas y el botín; aquí se cuenta lo que pasó. */
  const rewards = async () => {
    const s = battle.current!;
    setPhase({ kind: 'busy' });
    await say(tRef.current('battle.won'), 1000);

    const sharers = [...Array(s.active.player).keys()].filter((i) => s.teams.player[i]?.hp > 0 && rows.current[i]);
    const result = await claim('win', new Set(sharers));
    if (!result) {
      setPhase({ kind: 'over', won: true });
      return;
    }

    for (const i of sharers) {
      const m = result.members.find((x) => x.id === rows.current[i].id);
      if (!m || m.expGain <= 0) continue;
      const name = viewRef.current!.player[i].name;
      await say(tRef.current('battle.gainExp', { name, n: m.expGain }), 900);
      if (m.level > m.levelBefore) {
        leveled.current.add(i);
        // Al subir de nivel los PS máximos aumentan; los PS actuales ya los calculó el servidor
        const c = s.teams.player[i];
        try {
          const bonus = (await maxHpAt(rows.current[i].speciesId, m.level)) - (await maxHpAt(rows.current[i].speciesId, m.levelBefore));
          c.stats.hp += bonus;
        } catch (e) {
          console.error('[Combate] No se pudo calcular los PS del nuevo nivel:', e);
        }
        c.hp = Math.min(c.stats.hp, m.hp);
        patchView((n) => {
          n.player[i].level = m.level;
          n.player[i].maxHp = c.stats.hp;
          n.player[i].hp = c.hp;
        });
        await say(tRef.current('battle.levelUp', { name, level: m.level }), 1100);
      }
    }
    await syncRows();

    // Esquirlas
    if (result.moneyEarned > 0) {
      useGame.getState().setMoney(result.money);
      await say(tRef.current('battle.money', { n: result.moneyEarned }), 800);
    }

    // Botín
    const found = Object.entries(result.loot);
    if (found.length > 0) {
      for (const [id, n] of found) bag.current = { ...bag.current, [id]: (bag.current[id] ?? 0) + n };
      setBagView(bag.current);
      await say(tRef.current('battle.loot'), 800);
      for (const [id, n] of found) await say(tRef.current('battle.lootItem', { n, item: tRef.current(`item.${id}` as TextKey) }), 900);
    }

    // Quién pide unirse lo ha sorteado el servidor (en un duelo nadie)
    try {
      const cs = await loadCombatants(result.offers.map((o) => ({ speciesId: o.speciesId, level: o.level })));
      offers.current = result.offers.map((o, k) => ({ index: o.index, c: cs[k] }));
    } catch (e) {
      console.error('[Combate] No se pudo preparar a los reclutas:', e);
      offers.current = [];
    }
    // Las evoluciones van antes de reclutar: usan los huecos tal y como estaban en el combate
    setPhase({ kind: 'busy' });
    await runEvolutions();
    await nextOffer();
  };

  /** Al terminar la victoria, los que han subido de nivel evolucionan si les toca (el jugador puede parar o elegir). */
  const runEvolutions = async () => {
    for (const i of [...leveled.current].sort((a, b) => a - b)) {
      const row = rows.current[i];
      if (!row || row.hp <= 0) continue;
      let options: EvolutionOption[] = [];
      try {
        options = await loadEvolutionOptions(row.speciesId, row.level, row.friendship);
      } catch (e) {
        console.error('[Combate] No se pudo comprobar la evolución:', e);
      }
      if (options.length === 0) continue;
      const name = viewRef.current?.player[i]?.name ?? '';
      await new Promise<void>((resolve) => {
        setEvolving({
          name,
          fromId: row.speciesId,
          options,
          perform: async (to) => {
            const { hp } = await evolveOnServer(row.id, to.id);
            rows.current[i] = { ...row, speciesId: to.id, hp };
            const c = battle.current?.teams.player[i];
            if (c) c.hp = hp;
          },
          done: () => {
            setEvolving(null);
            resolve();
          },
        });
      });
    }
    leveled.current.clear();
  };

  /** Pasa por los rivales que piden unirse; con el equipo lleno solo se avisa. */
  const nextOffer = async () => {
    for (;;) {
      const entry = offers.current.shift();
      const o = entry?.c;
      if (!entry || !o) {
        setPhase({ kind: 'busy' });
        setMessage(tRef.current('battle.won'));
        setPhase({ kind: 'over', won: true });
        return;
      }
      const full = rows.current.length >= MAX_TEAM;
      if (full) {
        // Con el equipo lleno solo se ofrece si hay alguien a quien liberar
        let canMakeRoom = false;
        try {
          canMakeRoom = !!saveId && hasReleasable(await loadPartyInfo(saveId));
        } catch (e) {
          console.error('[Combate] No se pudo comprobar a quién liberar:', e);
        }
        if (!canMakeRoom) {
          await say(tRef.current('battle.recruitFull', { name: o.name }), 1400);
          continue;
        }
      }
      offer.current = o;
      offerIndex.current = entry.index;
      const ask = tRef.current(full ? 'battle.recruitFullAsk' : 'battle.recruitAsk', { name: o.name, level: o.level });
      setMessage(ask);
      addLog(ask);
      setPhase({ kind: 'recruit', name: o.name, level: o.level, full });
      return;
    }
  };

  /** Con el equipo lleno: libera al elegido (su objeto vuelve a la mochila) y recluta al nuevo en la reserva. */
  const makeRoomAndRecruit = async (released: PartyMemberInfo) => {
    const o = offer.current;
    if (!o || !saveId || !ticket) return;
    setPhase({ kind: 'busy' });
    try {
      // El servidor libera al elegido (su objeto vuelve a la mochila) y recluta al nuevo en la reserva
      const res = await recruitFromTicket(ticket!, offerIndex.current, released.id);
      const fresh = await fetchPartyRows(saveId);
      rows.current = removeAndCompact(rows.current, released.id).map((r) => fresh.find((f) => f.id === r.id) ?? r);
      const added = fresh.find((f) => f.id === res.id);
      if (added) rows.current.push(added);
      bag.current = await loadBag(saveId);
      setBagView(bag.current);
      const msg = tRef.current('recruit.released', { released: released.name, name: o.name });
      await say(msg, 1800);
    } catch (e) {
      await say(tRef.current('battle.recruitFailed', { error: e instanceof Error ? e.message : String(e) }), 1800);
    }
    await nextOffer();
  };

  const answerOffer = async (accept: boolean) => {
    const o = offer.current;
    if (!o || !saveId || !ticket) return;
    if (accept && rows.current.length >= MAX_TEAM) {
      setPhase({ kind: 'release', name: o.name, level: o.level, speciesId: o.speciesId });
      return;
    }
    setPhase({ kind: 'busy' });
    if (accept) {
      try {
        const res = await recruitFromTicket(ticket, offerIndex.current);
        const row = (await fetchPartyRows(saveId)).find((f) => f.id === res.id);
        if (!row) throw new Error('No se encontró al nuevo miembro.');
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
      beginRound();
    }
  };

  const chooseReplacement = async (slot: number, withSlot: number) => {
    const s = battle.current!;
    const ev = replaceFainted(s, 'player', slot, withSlot);
    if (!ev) return;
    setPhase({ kind: 'busy' });
    for (const e of [ev, ...entryEvents(s, 'player', slot)]) await showEvent(e);
    askReplacement();
  };

  const flee = async () => {
    setPhase({ kind: 'busy' });
    await say(tRef.current('battle.fled'), 900);
    await claim('flee');
    endBattle();
  };

  // ---------- Pintado ----------
  const s = battle.current;
  // Los rivales van a la derecha: una columna con 1-2, dos columnas con más
  // Dos jefes a la vez (duelos dobles del Acto III) van lado a lado, un poco más pequeños, para que quepan en el campo.
  const doubleBoss = !!view && view.enemy.length === 2 && view.enemy.every((m) => m.boss);
  const enemyCols = view && (view.enemy.length > 2 || doubleBoss) ? 2 : 1;
  const activeSlot = order.current?.startsWith('player:') ? Number(order.current.slice(7)) : null;
  const targeting = phase.kind === 'target';

  const playerCards = useMemo(() => (view ? view.player.slice(0, Math.min(PLAYER_ACTIVE, view.player.length)) : []), [view]);
  const enemyCards = view ? view.enemy.slice(0, s?.active.enemy ?? view.enemy.length) : [];

  if (error) {
    return (
      <main className="battle battle--center">
        <p className="quiz__msg quiz__msg--error">{error}</p>
        <button onClick={() => { useGame.getState().setDuel(null); endBattle(); }}>{t('battle.backToMap')}</button>
      </main>
    );
  }
  if (!view || !s) return <main className="battle battle--center"><p>{t('battle.preparing')}</p></main>;

  const FxClass = (side: Side, slot: number) =>
    fx && fx.side === side && fx.slot === slot ? `fx-${fx.kind}-${side}` : '';

  return (
    <main className={`battle ${enemyCards.length > 4 ? 'battle--crowd' : ''} ${doubleBoss ? 'battle--double-boss' : ''}`}>
      {evolving && (
        <EvolutionScreen name={evolving.name} fromId={evolving.fromId} options={evolving.options} perform={evolving.perform} onDone={evolving.done} />
      )}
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
              <Portrait speciesId={m.speciesId} size={40} hp={m.hp} maxHp={m.maxHp} status={m.status} confused={m.confused} />
            </li>
          );
        })}
      </ol>
      <section className="battle__field">
        <WeatherLayer weather={weatherView?.kind ?? null} />
        {weatherView && (
          <div className={`weather-badge weather-badge--${weatherView.kind}`} role="status" title={weatherView.turns === null
            ? t('weather.hintBase', { name: t(`weather.${weatherView.kind}` as TextKey) })
            : t('weather.hint', { name: t(`weather.${weatherView.kind}` as TextKey), n: weatherView.turns })}>
            <span aria-hidden="true">{WEATHER_ICON[weatherView.kind]}</span> {t(`weather.${weatherView.kind}` as TextKey)}
            {weatherView.turns !== null && <span className="weather-badge__turns">{weatherView.turns}</span>}
          </div>
        )}
        <div className="battle__enemies" style={{ gridTemplateColumns: `repeat(${enemyCols}, minmax(0, 1fr))` }}>
          {enemyCards.map((m, i) => (
            <button
              key={`e${i}`}
              type="button"
              className={`mon mon--enemy ${m.boss ? 'mon--boss' : ''} ${m.hp === 0 ? 'mon--fainted' : ''} ${targeting && m.hp > 0 ? 'mon--targetable' : ''}`}
              disabled={!(targeting && m.hp > 0)}
              onClick={() => phase.kind === 'target' && chooseTarget(phase.slot, phase.moveIndex, i)}
            >
              <div data-mon={`enemy:${i}`} className={`mon__sprite ${FxClass('enemy', i)}`} key={fx?.side === 'enemy' && fx.slot === i ? fx.n : 'x'}>
                <SpriteCanvas dexId={m.speciesId} direction={6} scale={enemyCards.length > 4 ? 1 : m.boss && !doubleBoss ? 3 : 2} />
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
              <div data-mon={`player:${i}`} className={`mon__sprite ${FxClass('player', i)}`} key={fx?.side === 'player' && fx.slot === i ? fx.n : 'x'}>
                <SpriteCanvas dexId={m.speciesId} direction={2} scale={2} />
              </div>
              <HpPlate mon={m} />
            </div>
          ))}
        </div>
        {aidBanner && (
          <div className={`aid-banner aid-banner--${aidBanner.guardian}`} role="status">
            <Portrait speciesId={GUARDIAN_SPECIES[aidBanner.guardian]} size={64} emotion="Determined" />
            <div className="aid-banner__text">
              <strong>{t(`aid.${aidBanner.guardian}.name` as TextKey)}</strong>
              <span>{t(`aid.${aidBanner.kind}` as TextKey)}</span>
            </div>
          </div>
        )}
        <div className="fxlayer" ref={fxLayer} aria-hidden="true" />
      </section>

      <section className="battle__panel">
        <div className={phase.kind === 'menu' ? 'battle__menu battle__menu--main' : 'battle__menu'}>
          {phase.kind === 'menu' && (
            <>
              <p className="battle__ask">{t('battle.whatWillDo', { name: view.player[phase.slot].name })}</p>
              <button className="act-attack" onClick={() => setPhase({ kind: 'moves', slot: phase.slot })}>{t('battle.attack')}</button>
              <button
                className="act-switch"
                onClick={() => setPhase({ kind: 'switch', slot: phase.slot })}
                disabled={liveReserve(s, 'player').length === 0}
              >
                {t('battle.switch')}
              </button>
              <button className="act-items" onClick={() => setPhase({ kind: 'items', slot: phase.slot })}>{t('battle.items')}</button>
              {!duel && <button className="secondary" onClick={flee}>{t('battle.flee')}</button>}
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
                {liveReserve(s, 'player').map((i) => {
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

          {phase.kind === 'items' && (
            <>
              <p className="battle__ask">{t('battle.pickItem')}</p>
              <div className="battle__moves">
                {ITEMS.filter((it) => (bagView[it.id] ?? 0) > 0).map((it) => (
                  <button key={it.id} onClick={() => setPhase({ kind: 'itemTarget', slot: phase.slot, itemId: it.id })}>
                    <span>{t(`item.${it.id}` as TextKey)} ×{bagView[it.id]}</span>
                    <small>{t(`item.${it.id}.desc` as TextKey)}</small>
                  </button>
                ))}
              </div>
              {ITEMS.every((it) => (bagView[it.id] ?? 0) <= 0) && <p className="battle__ask">{t('battle.noItems')}</p>}
              <button className="secondary" onClick={() => setPhase({ kind: 'menu', slot: phase.slot })}>{t('common.back')}</button>
            </>
          )}

          {phase.kind === 'itemTarget' && (
            <>
              <p className="battle__ask">{t('battle.itemOn', { item: t(`item.${phase.itemId}` as TextKey) })}</p>
              <div className="battle__moves">
                {view.player.map((m, i) => {
                  const def = itemById(phase.itemId);
                  const ok = !!def && itemUsable(def, s.teams.player[i]);
                  return (
                    <button key={i} disabled={!ok} onClick={() => chooseItem(phase.slot, phase.itemId, i)}>
                      <span>{m.name} {t('level.short', { level: m.level })}</span>
                      <small>{t('battle.hpShort', { hp: m.hp, max: m.maxHp })}{m.status ? ` · ${t(`battle.badge.${m.status}`)}` : ''}</small>
                    </button>
                  );
                })}
              </div>
              <button className="secondary" onClick={() => setPhase({ kind: 'items', slot: phase.slot })}>{t('common.back')}</button>
            </>
          )}

          {phase.kind === 'recruit' && (
            <>
              <button onClick={() => void answerOffer(true)}>{phase.full ? t('battle.makeRoom') : t('battle.welcome')}</button>
              <button className="secondary" onClick={() => void answerOffer(false)}>{t('battle.letGo')}</button>
            </>
          )}

          {phase.kind === 'over' && (
            <button
              onClick={() => {
                const won = phase.won;
                endBattle();
                finishDuel(won);
              }}
            >
              {t('common.continue')}
            </button>
          )}
        </div>

        <div className="battle__team" aria-label={t('battle.team')}>
          {view.player.map((m, i) => (
            <div
              key={i}
              className={`teamchip ${i === activeSlot ? 'teamchip--turn' : ''} ${i >= s.active.player ? 'teamchip--reserve' : ''} ${m.hp === 0 ? 'teamchip--fainted' : ''}`}
              title={`${m.name} ${t('level.short', { level: m.level })} · ${t('battle.hpShort', { hp: m.hp, max: m.maxHp })}`}
            >
              <Portrait speciesId={m.speciesId} size={48} hp={m.hp} maxHp={m.maxHp} status={m.status} confused={m.confused} />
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

      {phase.kind === 'release' && saveId && (
        <ReleasePicker
          saveId={saveId}
          incoming={{ name: phase.name, level: phase.level, speciesId: phase.speciesId }}
          onPick={(m) => void makeRoomAndRecruit(m)}
          onCancel={() => {
            const o = offer.current;
            setPhase({ kind: 'busy' });
            void (async () => {
              if (o) await say(tRef.current('battle.leaves', { name: o.name }), 1000);
              await nextOffer();
            })();
          }}
        />
      )}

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
      {mon.ability && <div className="hp__ability" title={mon.ability}>✦ {mon.ability}</div>}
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
