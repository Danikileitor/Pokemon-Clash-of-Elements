import { useEffect, useRef } from 'react';
import { Entity as PcEntity } from 'playcanvas';
import { useApp, useAppEvent } from '@playcanvas/react/hooks';
import { SpriteBillboard } from '@/engine/SpriteBillboard';
import { attachKeyboard, readMoveInput } from '@/game/input';
import { attachCameraOrbit, getYaw, orbitOffset, resetCameraNow, rotateInput, stepOrbit } from '@/game/cameraOrbit';
import { directionToward, stepActor, type Actor } from '@/game/movement';
import { tileAt, tileToWorld, type WorldMapData } from '@/world/map';
import { usePuzzle } from '@/game/puzzle';
import type { ZoneDef } from '@/world/zones';
import { traveling, travel } from '@/game/travel';
import { startGuardianRecruit } from '@/game/guardianRecruit';
import { healTeam } from '@/game/heal';
import { hasLostDuel, startDuel } from '@/game/duel';
import { useGame } from '@/game/store';
import { dialogueActive, playScript } from '@/game/dialogue';
import { useStory } from '@/game/story';
import { getSetting } from '@/game/settings';
import { graceSteps, useNearby, worldPosition } from '@/game/worldState';
import { activeNpcs } from '@/engine/Npcs';
import { activeObjects } from '@/engine/WorldObjects';
import { useChest, useSwitch } from '@/game/interact';
import { JUMP_FALLBACK_SECONDS } from '@/engine/SpriteBillboard';
import { encounterLoading, triggerWildEncounter } from '@/game/encounter';
import { triggerAction } from '@/world/triggerGate';

/** Cámara respecto al jugador (mira un poco hacia abajo, estilo RPG). */
const CAMERA_OFFSET = { x: 0, y: 5.5, z: 7 };
/** Inclinación de la cámara (grados): mira hacia abajo. Debe coincidir con la inicial de GameScene. */
const CAMERA_PITCH = -35;
/** Dirección en la que mira el jugador al aparecer: hacia la cámara. */
const FACING_DOWN = 0;
/** Cuánto sigue la cámara al jugador (mayor = más pegada). */
const CAMERA_STIFFNESS = 8;
/** Probabilidad de encuentro por cada casilla de hierba recorrida, y casillas de gracia tras un combate. */
/** Distancia (en casillas) a la que se puede hablar con un personaje, y a la que choca con él. */
const TALK_RANGE = 1.5;
const NPC_RADIUS = 0.7;
const OBJECT_RADIUS = 0.55;
const OBJECT_RANGE = 1.3;

interface Props {
  dexId: number;
  /** La zona en la que está (mapa, personajes, escenas y salidas). */
  zone: ZoneDef;
  /** El mapa tal como está ahora (con puertas abiertas y puentes tendidos por las pruebas resueltas). */
  map?: WorldMapData;
  cameraName?: string;
}

/**
 * El Pokémon que lleva el jugador por el mundo: lee el teclado, se mueve con colisiones
 * y arrastra a la cámara tras de sí.
 */
export function Player({ dexId, zone, map: liveMap, cameraName = 'MainCamera' }: Props) {
  const app = useApp();
  const zoneRef = useRef(zone);
  zoneRef.current = zone;
  const mapRef = useRef(liveMap ?? zone.map);
  mapRef.current = liveMap ?? zone.map;
  const spawn = tileToWorld(zone.map, zone.map.spawn.tx, zone.map.spawn.tz);
  // Tras un combate se vuelve al sitio donde se estaba.
  const resume = worldPosition.current;
  const actor = useRef<Actor>({
    x: resume?.x ?? spawn.x,
    z: resume?.z ?? spawn.z,
    direction: resume?.direction ?? FACING_DOWN,
    moving: false,
  });
  const cameraReady = useRef(false);
  const focus = useRef({ x: 0, z: 0 });
  const grass = useRef({ steps: resume?.grassSteps ?? graceSteps(), lastX: actor.current.x, lastZ: actor.current.z });

  // Si cambia la zona, aparece en la casilla de llegada que dejó el viaje (o en la de salida del mapa).
  const firstMap = useRef(true);
  const inExit = useRef(false);
  const lastTile = useRef({ tx: -1, tz: -1 });
  useEffect(() => {
    if (firstMap.current) {
      firstMap.current = false; // la primera vez se respeta la posición recuperada
      return;
    }
    const arrive = worldPosition.current;
    const p = arrive ?? tileToWorld(zone.map, zone.map.spawn.tx, zone.map.spawn.tz);
    Object.assign(actor.current, { x: p.x, z: p.z, moving: false, direction: arrive?.direction ?? FACING_DOWN });
    grass.current = { steps: arrive?.grassSteps ?? graceSteps(), lastX: p.x, lastZ: p.z };
    lastTile.current = { tx: -1, tz: -1 };
    inExit.current = false;
    cameraReady.current = false;
  }, [zone]);

  useEffect(() => attachKeyboard(), []);

  // Clic derecho: gira la cámara (y no sale el menú del navegador). Al empezar en el mundo, la cámara parte recta.
  useEffect(() => {
    resetCameraNow();
    return attachCameraOrbit({
      canOrbit: () => {
        const g = useGame.getState();
        return g.screen === 'world' && !g.teamOpen && !g.shopOpen && !g.mapOpen && !dialogueActive() && !traveling();
      },
      blockMenu: () => {
        const screen = useGame.getState().screen;
        return screen === 'world' || screen === 'battle';
      },
    });
  }, []);

  // Tecla E: hablar con quien esté cerca (se atiende en el siguiente frame)
  const wantsTalk = useRef(false);
  const wantsJump = useRef(false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target;
      const typing = el instanceof HTMLElement && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName));
      if (e.code === 'KeyE' && !e.repeat && !typing) wantsTalk.current = true;
      // Espacio salta (si el foco está en un botón, Espacio es para pulsarlo)
      if (e.code === 'Space' && !e.repeat && !typing && !(el instanceof HTMLButtonElement)) {
        e.preventDefault();
        wantsJump.current = true;
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  useEffect(() => () => useNearby.setState({ npcId: null, kind: 'talk' }), []);

  useAppEvent('update', (dt: number) => {
    // En combate o con el menú de equipo abierto el mundo está en pausa
    const game = useGame.getState();
    const { triggers, exits } = zoneRef.current;
    const map = mapRef.current;
    if (game.screen !== 'world' || game.teamOpen || game.shopOpen || game.mapOpen || dialogueActive() || traveling()) {
      wantsTalk.current = false;
      wantsJump.current = false;
      actor.current.moving = false;
      return;
    }

    // Salto: sin doble salto, los intentos mientras dura se ignoran
    const a = actor.current;
    if (a.jumpT != null) {
      a.jumpT += Math.min(dt, 0.05);
      if (a.jumpT >= (a.hopSeconds ?? JUMP_FALLBACK_SECONDS)) a.jumpT = null;
    } else if (wantsJump.current) {
      a.jumpT = 0;
    }
    wantsJump.current = false;
    // Un frame largo (pestaña en segundo plano) no debe atravesar paredes.
    const step = Math.min(dt, 0.05);
    const prev = { x: actor.current.x, z: actor.current.z };
    stepOrbit(step);
    // «Arriba» es alejarse de la cámara, esté como esté girada
    stepActor(map, actor.current, rotateInput(readMoveInput(), getYaw()), step);

    // Los personajes son sólidos: se desliza por un eje si el otro choca.
    const hitsNpc = (x: number, z: number) => activeNpcs.current.some((n) => Math.hypot(n.actor.x - x, n.actor.z - z) < NPC_RADIUS);
    if (hitsNpc(actor.current.x, actor.current.z)) {
      if (!hitsNpc(actor.current.x, prev.z)) actor.current.z = prev.z;
      else if (!hitsNpc(prev.x, actor.current.z)) actor.current.x = prev.x;
      else Object.assign(actor.current, prev);
    }

    // Cofres e interruptores: sólidos
    const hitsObject = (x: number, z: number) => activeObjects.current.some((o) => Math.hypot(o.x - x, o.z - z) < OBJECT_RADIUS);
    if (hitsObject(actor.current.x, actor.current.z)) {
      if (!hitsObject(actor.current.x, prev.z)) actor.current.z = prev.z;
      else if (!hitsObject(prev.x, actor.current.z)) actor.current.x = prev.x;
      else Object.assign(actor.current, prev);
    }

    // ¿Hay alguien al alcance? (aviso «E · Hablar»)
    let near: (typeof activeNpcs.current)[number] | null = null;
    let nearDist = TALK_RANGE;
    for (const n of activeNpcs.current) {
      const d = Math.hypot(n.actor.x - actor.current.x, n.actor.z - actor.current.z);
      if (d < nearDist) {
        near = n;
        nearDist = d;
      }
    }
    // ...o un objeto con el que interactuar (un cofre que ya está abierto no avisa)
    let nearObj: (typeof activeObjects.current)[number] | null = null;
    let objDist = OBJECT_RANGE;
    const openedNow = usePuzzle.getState().opened;
    for (const o of activeObjects.current) {
      if (o.def.kind === 'chest' && openedNow.includes(o.def.id)) continue;
      const d = Math.hypot(o.x - actor.current.x, o.z - actor.current.z);
      if (d < objDist) {
        nearObj = o;
        objDist = d;
      }
    }
    // Si hay las dos cosas, gana la más cercana
    const objWins = nearObj !== null && (!near || objDist < nearDist);
    const nextId = objWins ? nearObj!.def.id : (near?.def.id ?? null);
    const nextKind = objWins ? (nearObj!.def.kind === 'chest' ? 'chest' : 'switch') : 'talk';
    const cur = useNearby.getState();
    if (cur.npcId !== nextId || cur.kind !== nextKind) useNearby.setState({ npcId: nextId, kind: nextKind });
    if (wantsTalk.current) {
      wantsTalk.current = false;
      if (objWins && nearObj) {
        actor.current.moving = false;
        if (nearObj.def.kind === 'chest') void useChest(nearObj.def);
        else void useSwitch(nearObj.def, zoneRef.current);
        return;
      }
      if (near) {
        near.actor.direction = directionToward(actor.current.x - near.actor.x, actor.current.z - near.actor.z, near.actor.direction);
        actor.current.moving = false;
        const { def } = near;
        // Tras perder un duelo, el rival no repite su presentación: te anima y vuelve a retarte
        const before = def.duel?.(useStory.getState().flags);
        const script = before?.retry && hasLostDuel(before.id) ? before.retry : def.talk(useStory.getState().flags);
        void playScript(script).then(() => {
          if (def.opensShop) useGame.getState().setShopOpen(true);
          if (def.heals) void healTeam(def.heals);
          const duel = def.duel?.(useStory.getState().flags);
          if (duel) void startDuel(duel);
          const guardian = def.recruit?.(useStory.getState().flags);
          if (guardian) void startGuardianRecruit(guardian);
        });
        return;
      }
    }

    // Disparadores de escena: al entrar en una casilla nueva
    const tileX = Math.floor(actor.current.x + map.width / 2);
    const tileZ = Math.floor(actor.current.z + map.height / 2);
    if (tileX !== lastTile.current.tx || tileZ !== lastTile.current.tz) {
      lastTile.current = { tx: tileX, tz: tileZ };
      const flags = useStory.getState().flags;
      const inRect = (r: { tx0: number; tx1: number; tz0: number; tz1: number }) => tileX >= r.tx0 && tileX <= r.tx1 && tileZ >= r.tz0 && tileZ <= r.tz1;
      // Salidas: se viaja al entrar en ellas (si están cerradas, se avisa una vez por entrada)
      const exit = exits.find(inRect);
      if (exit && !inExit.current) {
        inExit.current = true;
        if (!exit.when || exit.when(flags)) {
          actor.current.moving = false;
          void travel(exit);
          return;
        }
        if (exit.blocked) {
          actor.current.moving = false;
          void playScript(exit.blocked);
          return;
        }
      } else if (!exit) inExit.current = false;
      const hit = triggers.find((t) => inRect(t) && t.when(flags));
      // Un disparador aplazado («Aún no») no vuelve a saltar mientras se siga dentro; al salir se rearma
      const action = triggerAction(!!hit, useStory.getState().postponed);
      if (action === 'play' && hit) {
        actor.current.moving = false;
        void playScript(typeof hit.script === 'function' ? hit.script(flags) : hit.script);
        return;
      }
      if (action === 'rearm') useStory.getState().setPostponed(false);
    }

    // Encuentros salvajes: cada casilla de hierba o nieve recorrida tiene una pequeña probabilidad
    const g = grass.current;
    const moved = Math.hypot(actor.current.x - g.lastX, actor.current.z - g.lastZ);
    g.lastX = actor.current.x;
    g.lastZ = actor.current.z;
    const groundTile = moved > 0 ? tileAt(map, actor.current.x, actor.current.z) : null;
    if (groundTile === 'grass' || groundTile === 'snow' || groundTile === 'dune' || groundTile === 'ruin') {
      const before = Math.floor(g.steps);
      g.steps += moved;
      if (Math.floor(g.steps) > before && g.steps >= 1 && !encounterLoading() && Math.random() < getSetting('encounter.chance')) {
        g.steps = graceSteps();
        worldPosition.current = { x: actor.current.x, z: actor.current.z, direction: actor.current.direction, grassSteps: g.steps };
        void triggerWildEncounter();
      }
    }
    worldPosition.current = { x: actor.current.x, z: actor.current.z, direction: actor.current.direction, grassSteps: g.steps };

    const camera = app.root.findByName(cameraName) as PcEntity | null;
    if (!camera) return;
    // La cámara sigue a un punto de enfoque que alcanza al jugador con suavizado (independiente de la tasa de refresco) y
    // gira alrededor de él: así el giro es exacto y no se arrastra detrás del jugador.
    const f = focus.current;
    if (!cameraReady.current) {
      f.x = actor.current.x;
      f.z = actor.current.z;
      cameraReady.current = true;
    } else {
      const k = 1 - Math.exp(-CAMERA_STIFFNESS * step);
      f.x += (actor.current.x - f.x) * k;
      f.z += (actor.current.z - f.z) * k;
    }
    const yaw = getYaw();
    const off = orbitOffset(CAMERA_OFFSET, yaw);
    camera.setPosition(f.x + off.x, off.y, f.z + off.z);
    camera.setEulerAngles(CAMERA_PITCH, (yaw * 180) / Math.PI, 0);
  });

  return <SpriteBillboard dexId={dexId} actor={actor.current} cameraName={cameraName} />;
}
