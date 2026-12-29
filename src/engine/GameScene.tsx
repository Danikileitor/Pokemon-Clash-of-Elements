import { memo, useEffect, useMemo } from 'react';
import { Application, Entity } from '@playcanvas/react';
import { Camera, Light } from '@playcanvas/react/components';
import { useApp } from '@playcanvas/react/hooks';
import { Atmosphere } from '@/engine/Atmosphere';
import { PostFx } from '@/engine/PostFx';
import { useGame } from '@/game/store';
import { ZONES } from '@/world/zones';
import { loadLeadSpecies } from '@/data/party';
import { WorldMap } from '@/engine/WorldMap';
import { Player } from '@/engine/Player';
import { Npcs } from '@/engine/Npcs';
import { WorldObjects } from '@/engine/WorldObjects';
import { effectiveMap } from '@/world/objects';
import { initialPuzzle, usePuzzle } from '@/game/puzzle';
import { useStory } from '@/game/story';
import { loadOpenedChests } from '@/data/chests';

// Constantes para que React no vuelva a aplicar la transformación (la cámara la mueve el jugador).
const CAMERA_START: [number, number, number] = [0, 5.5, 7];
const CAMERA_TILT: [number, number, number] = [-35, 0, 0];
const SUN_ROTATION: [number, number, number] = [50, 30, 0];

// La cámara y el sol son siempre los mismos: como elementos fijos, React no vuelve a dibujarlos cuando cambia otra cosa
// (un diálogo, el menú, la tienda…) y no les reaplica sus valores por defecto, que borrarían el ambiente de la zona.
export const CAMERA_ELEMENT = (
  <Entity name="MainCamera" position={CAMERA_START} rotation={CAMERA_TILT}>
    <Camera clearColor="#9fd3f0" fov={50} />
  </Entity>
);
export const SUN_ELEMENT = (
  <Entity name="Sun" rotation={SUN_ROTATION}>
    <Light type="directional" intensity={1.1} />
  </Entity>
);

/** En combate el mundo sigue montado pero no se dibuja, para no gastar GPU. */
function RenderGate() {
  const app = useApp();
  const screen = useGame((s) => s.screen);
  useEffect(() => {
    app.autoRender = screen === 'world';
    if (screen === 'world') app.renderNextFrame = true;
  }, [app, screen]);
  return null;
}

/** Escena del mundo: el mapa, el Pokémon del jugador y la cámara que lo sigue. */
function GameSceneImpl() {
  const starterId = useGame((s) => s.starterId);
  const leadId = useGame((s) => s.leadId);
  const saveId = useGame((s) => s.saveId);
  const zone = ZONES[useGame((s) => s.zoneId)];
  const screen = useGame((s) => s.screen);
  const teamOpen = useGame((s) => s.teamOpen);

  // Las pruebas de la zona: al entrar, las ya resueltas (por su bandera) empiezan resueltas, y se cargan los cofres abiertos
  const objects = zone.objects;
  useEffect(() => {
    const flags = useStory.getState().flags;
    usePuzzle.getState().set(initialPuzzle(objects ?? [], zone.puzzles, flags));
    usePuzzle.getState().setOpened([]);
    if (saveId && objects?.some((o) => o.kind === 'chest')) {
      loadOpenedChests(saveId)
        .then((ids) => usePuzzle.getState().setOpened(ids))
        .catch((e) => console.error('[Mundo] No se pudieron cargar los cofres abiertos:', e));
    }
  }, [zone, objects, saveId]);
  const solved = usePuzzle((s) => s.state.solved);
  const map = useMemo(() => effectiveMap(zone.map, objects ?? [], new Set(solved)), [zone.map, objects, solved]);

  // El sprite del mundo es el Pokémon en 1ª posición: se actualiza al volver al mundo y al cerrar el menú de equipo.
  useEffect(() => {
    if (!saveId || screen !== 'world' || teamOpen) return;
    loadLeadSpecies(saveId)
      .then((id) => useGame.getState().setLeadId(id))
      .catch((e) => console.error('[Mundo] No se pudo cargar el Pokémon líder:', e));
  }, [saveId, screen, teamOpen]);

  return (
    <Application>
      <Atmosphere zone={zone.id} />
      <PostFx zone={zone.id} />
      <RenderGate />
      {CAMERA_ELEMENT}
      {SUN_ELEMENT}

      <WorldMap key={`map-${zone.id}`} map={map} zone={zone.id} />
      <Npcs key={`npcs-${zone.id}`} map={zone.map} defs={zone.npcs} />
      {objects && <WorldObjects key={`objects-${zone.id}`} map={zone.map} objects={objects} />}
      {(leadId ?? starterId) !== null && <Player dexId={(leadId ?? starterId) as number} zone={zone} map={map} />}
    </Application>
  );
}

/** No recibe propiedades: así los cambios de la pantalla (diálogo, menús) no la vuelven a dibujar entera. */
export const GameScene = memo(GameSceneImpl);
