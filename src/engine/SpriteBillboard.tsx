import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ADDRESS_CLAMP_TO_EDGE,
  BLEND_NORMAL,
  Color,
  CULLFACE_NONE,
  Entity as PcEntity,
  FILTER_NEAREST,
  PIXELFORMAT_RGBA8,
  StandardMaterial,
  Texture,
} from 'playcanvas';
import { Entity } from '@playcanvas/react';
import { Render } from '@playcanvas/react/components';
import { useApp, useAppEvent } from '@playcanvas/react/hooks';
import { DIRECTION, loadSpriteAnim, type SpriteAnim } from '@/lib/sprites';

interface Props {
  /** Número de la Pokédex nacional. */
  dexId: number;
  position?: [number, number, number];
  /** Fila de la hoja (ver DIRECTION). */
  direction?: number;
  /** Animaciones a probar, por orden de preferencia. */
  animations?: string[];
  /** Píxeles del sprite por unidad de mundo. */
  pxPerUnit?: number;
  /** Nombre de la entidad de cámara hacia la que se orienta el sprite. */
  cameraName?: string;
}

/**
 * Sprite pixelart 2D animado dentro del mundo 3D.
 * Es un plano vertical que gira solo sobre el eje Y para mirar a la cámara (sin inclinarse),
 * con textura sin suavizado y recorte por alfa para que los bordes queden nítidos.
 */
export function SpriteBillboard({
  dexId,
  position = [0, 0, 0],
  direction = DIRECTION.down,
  animations,
  pxPerUnit = 32,
  cameraName = 'MainCamera',
}: Props) {
  const app = useApp();
  const rootRef = useRef<PcEntity>(null);
  const [anim, setAnim] = useState<SpriteAnim | null>(null);
  const [failed, setFailed] = useState(false);

  // Carga de la animación (si falla, se muestra un marcador y se avisa por consola).
  useEffect(() => {
    let cancelled = false;
    setAnim(null);
    setFailed(false);
    loadSpriteAnim(dexId, animations)
      .then((a) => !cancelled && setAnim(a))
      .catch((e) => {
        console.warn(`[SpriteBillboard] ${e instanceof Error ? e.message : e}`);
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
    // `animations` suele ser un literal nuevo en cada render: se compara por contenido.
  }, [dexId, animations?.join('|')]);

  // Textura y material (sin iluminación; el recorte por alfa evita problemas de orden de dibujado).
  const material = useMemo(() => {
    if (!anim) return null;
    const texture = new Texture(app.graphicsDevice, {
      width: anim.image.width,
      height: anim.image.height,
      format: PIXELFORMAT_RGBA8,
      mipmaps: false,
      minFilter: FILTER_NEAREST,
      magFilter: FILTER_NEAREST,
      addressU: ADDRESS_CLAMP_TO_EDGE,
      addressV: ADDRESS_CLAMP_TO_EDGE,
    });
    texture.setSource(anim.image);

    const m = new StandardMaterial();
    m.useLighting = false;
    m.diffuse = new Color(0, 0, 0);
    m.emissiveMap = texture;
    m.emissive = new Color(1, 1, 1);
    m.opacityMap = texture;
    m.opacityMapChannel = 'a';
    m.alphaTest = 0.5;
    m.cull = CULLFACE_NONE;
    m.update();
    return m;
  }, [anim, app]);

  useEffect(
    () => () => {
      material?.emissiveMap?.destroy();
      material?.destroy();
    },
    [material],
  );

  // Frame actual y tiempo acumulado en sesentavos de segundo.
  const frame = useRef({ index: 0, ticks: 0 });

  const applyFrame = (a: SpriteAnim, m: StandardMaterial, dir: number) => {
    const { image, frameWidth, frameHeight } = a;
    const row = a.directions === 1 ? 0 : Math.min(Math.max(dir, 0), a.directions - 1);
    const sx = frameWidth / image.width;
    const sy = frameHeight / image.height;
    const ox = frame.current.index * sx;
    // En PlayCanvas el origen vertical de la textura está abajo: la fila 0 (arriba en el PNG) es la última.
    const oy = 1 - (row + 1) * sy;
    for (const map of ['emissiveMap', 'opacityMap'] as const) {
      m[`${map}Tiling`].set(sx, sy);
      m[`${map}Offset`].set(ox, oy);
    }
    m.update();
  };

  // Al cambiar de animación o de dirección se recoloca el frame.
  useEffect(() => {
    if (!anim || !material) return;
    frame.current = { index: 0, ticks: 0 };
    applyFrame(anim, material, direction);
  }, [anim, material, direction]);

  // El callback de 'update' se registra una sola vez, así que lee el estado actual desde una ref
  // (si usara `anim` o `material` directamente, se quedaría con los del primer render: null).
  const live = useRef({ anim, material, direction });
  live.current = { anim, material, direction };

  useAppEvent('update', (dt: number) => {
    const { anim, material, direction } = live.current;

    // Animación por frames
    if (anim && material && anim.durations.length > 1) {
      const f = frame.current;
      f.ticks += dt * 60;
      let changed = false;
      while (f.ticks >= anim.durations[f.index]) {
        f.ticks -= anim.durations[f.index];
        f.index = (f.index + 1) % anim.durations.length;
        changed = true;
      }
      if (changed) applyFrame(anim, material, direction);
    }

    // Orientación hacia la cámara: la raíz gira solo sobre Y (el sprite se mantiene vertical).
    const root = rootRef.current;
    const camera = app.root.findByName(cameraName) as PcEntity | null;
    if (root && camera) {
      const f = camera.forward;
      root.setEulerAngles(0, (Math.atan2(-f.x, -f.z) * 180) / Math.PI, 0);
    }
  });

  if (failed) {
    // Marcador visible si la especie no tiene sprites.
    return (
      <Entity position={[position[0], position[1] + 0.8, position[2]]} scale={[0.6, 0.6, 0.6]}>
        <Render type="capsule" />
      </Entity>
    );
  }
  if (!anim || !material) return null;

  const width = anim.frameWidth / pxPerUnit;
  const height = anim.frameHeight / pxPerUnit;
  // Desplazamiento para que el punto de apoyo del frame quede justo en `position` (a ras de suelo).
  const offsetX = (anim.frameWidth / 2 - anim.anchor.x) / pxPerUnit;
  const offsetY = (anim.anchor.y - anim.frameHeight / 2) / pxPerUnit;
  const shadowWidth = width * { small: 0.35, medium: 0.5, large: 0.7 }[anim.shadow];

  return (
    <>
      {/* Sombra simple: elipse oscura y semitransparente en el suelo */}
      <Shadow position={[position[0], position[1] + 0.02, position[2]]} width={shadowWidth} />
      {/* La raíz gira hacia la cámara; el plano hijo se levanta 90° para quedar vertical. */}
      <Entity ref={rootRef} name="sprite" position={position}>
        <Entity position={[offsetX, offsetY, 0]} rotation={[90, 0, 0]} scale={[width, 1, height]}>
          <Render type="plane" material={material} />
        </Entity>
      </Entity>
    </>
  );
}

function Shadow({ position, width }: { position: [number, number, number]; width: number }) {
  const material = useMemo(() => {
    const m = new StandardMaterial();
    m.useLighting = false;
    m.diffuse = new Color(0, 0, 0);
    m.emissive = new Color(0, 0, 0);
    m.opacity = 0.35;
    m.blendType = BLEND_NORMAL;
    m.depthWrite = false;
    m.update();
    return m;
  }, []);
  useEffect(() => () => material.destroy(), [material]);

  return (
    <Entity position={position} scale={[width, 0.02, width * 0.55]}>
      <Render type="sphere" material={material} castShadows={false} receiveShadows={false} />
    </Entity>
  );
}
