import { Application, Entity } from '@playcanvas/react';
import { Camera, Light, Render } from '@playcanvas/react/components';
import { useGame } from '@/game/store';
import { SpriteBillboard } from '@/engine/SpriteBillboard';

/**
 * Escena 3D de prueba: suelo, pilares y el Pokémon inicial como sprite 2D animado.
 * El mundo real (mapas, personajes, cámara que sigue al jugador) se construirá sobre esta base.
 */
export function GameScene() {
  const starterId = useGame((s) => s.starterId);

  return (
    <Application>
      <Entity name="MainCamera" position={[0, 4, 8]} rotation={[-25, 0, 0]}>
        <Camera clearColor="#1b2540" fov={50} />
      </Entity>

      <Entity rotation={[45, 30, 0]}>
        <Light type="directional" intensity={1.2} />
      </Entity>

      <Entity name="ground" position={[0, -0.05, 0]} scale={[16, 0.1, 16]}>
        <Render type="box" />
      </Entity>

      {[-4, 4].map((x) => (
        <Entity key={x} name={`pillar-${x}`} position={[x, 1.5, -3]} scale={[1, 3, 1]}>
          <Render type="cylinder" />
        </Entity>
      ))}

      {starterId !== null && <SpriteBillboard dexId={starterId} position={[0, 0, 0]} />}
    </Application>
  );
}
