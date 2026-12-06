import { Application, Entity } from '@playcanvas/react';
import { Camera, Light, Render } from '@playcanvas/react/components';

/**
 * Escena 3D de prueba: suelo, pilares y un "sprite" placeholder.
 * El sprite pixelart 2D real (billboard con textura de PMDCollab) se añade en el siguiente paso.
 */
export function GameScene() {
  return (
    <Application>
      <Entity position={[0, 4, 8]} rotation={[-25, 0, 0]}>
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

      <Entity name="sprite-placeholder" position={[0, 1, 0]} scale={[1.5, 1.5, 1.5]}>
        <Render type="plane" />
      </Entity>
    </Application>
  );
}
