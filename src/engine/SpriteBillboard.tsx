import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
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
import { loadSpriteAnim, type SpriteAnim } from '@/lib/sprites';
import type { Actor } from '@/game/movement';
import { facingYaw, getYaw, viewDirection } from '@/game/cameraOrbit';

interface Props {
  /** Número de la Pokédex nacional. */
  dexId: number;
  /** Quien controla posición, dirección y si anda. Se lee en cada frame (no provoca renders). */
  actor: Actor;
  /** Píxeles del sprite por unidad de mundo. */
  pxPerUnit?: number;
  /** Nombre de la entidad de cámara hacia la que se orienta el sprite. */
  cameraName?: string;
}

// Props constantes: @playcanvas/react vuelve a aplicar position/rotation/scale cuando cambia la
// identidad del array, y eso pisaría las transformaciones que hacemos a mano en cada frame.
const ORIGIN: [number, number, number] = [0, 0, 0];
const LIE_FLAT: [number, number, number] = [90, 0, 0];

/**
 * Altura a la que se levanta el sprite sobre el suelo. El punto de apoyo de SpriteCollab queda a la
 * altura de los pies y, con la cámara inclinada, los píxeles inferiores parecen hundidos en la hierba.
 */
const SPRITE_LIFT = 0.08;

type Mode = 'idle' | 'walk' | 'hop';

/** Altura máxima del salto (en unidades de mundo) y duración si la especie no tiene animación Hop. */
const JUMP_HEIGHT = 0.75;
export const JUMP_FALLBACK_SECONDS = 0.5;

/** Material sin iluminación con recorte por alfa (bordes nítidos y sin problemas de orden de dibujado). */
function useSpriteMaterial(anim: SpriteAnim | null) {
  const app = useApp();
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
    applyFrame(anim, m, 0, 0); // desde el primer instante se ve un solo frame (no la hoja entera)
    return m;
  }, [anim, app]);

  useEffect(
    () => () => {
      material?.emissiveMap?.destroy();
      material?.destroy();
    },
    [material],
  );
  return material;
}

/** Posición local del plano para que el punto de apoyo de ese frame quede a ras de suelo. */
function planeOffset(a: SpriteAnim, row: number, index: number, pxPerUnit: number): [number, number] {
  const anchor = a.anchors[Math.min(row, a.anchors.length - 1)]?.[index] ?? a.anchor;
  return [(a.frameWidth / 2 - anchor.x) / pxPerUnit, (anchor.y - a.frameHeight / 2) / pxPerUnit];
}

/** Elige el frame y la fila (dirección) de la hoja. */
function applyFrame(a: SpriteAnim, m: StandardMaterial, index: number, dir: number) {
  const { image, frameWidth, frameHeight } = a;
  const row = a.directions === 1 ? 0 : Math.min(Math.max(dir, 0), a.directions - 1);
  const sx = frameWidth / image.width;
  const sy = frameHeight / image.height;
  // En PlayCanvas el origen vertical de la textura está abajo: la fila 0 (arriba en el PNG) es la última.
  const oy = 1 - (row + 1) * sy;
  for (const map of ['emissiveMap', 'opacityMap'] as const) {
    m[`${map}Tiling`].set(sx, sy);
    m[`${map}Offset`].set(index * sx, oy);
  }
  m.update();
}

/**
 * Sprite pixelart 2D animado dentro del mundo 3D, con animaciones Idle (parado) y Walk (andando).
 * Cada animación es un plano vertical que gira solo sobre el eje Y para mirar a la cámara.
 * Si la especie no tiene Walk se usa Idle también al andar.
 */
export function SpriteBillboard({ dexId, actor, pxPerUnit = 32, cameraName = 'MainCamera' }: Props) {
  const app = useApp();
  // Las tres animaciones se cambian a la vez, y solo cuando ya han cargado todas: mientras tanto sigue
  // viéndose el sprite anterior (nada de hojas a medio cargar al cambiar de Pokémon).
  const [anims, setAnims] = useState<{ idle: SpriteAnim | null; walk: SpriteAnim | null; hop: SpriteAnim | null }>({
    idle: null,
    walk: null,
    hop: null,
  });
  const { idle, walk, hop } = anims;
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setFailed(false);
    Promise.all([
      loadSpriteAnim(dexId, ['Idle', 'Walk']),
      // Walk y Hop son opcionales: sin Walk se anda con Idle; sin Hop, el salto solo sube y baja.
      loadSpriteAnim(dexId, ['Walk']).catch(() => null),
      loadSpriteAnim(dexId, ['Hop']).catch(() => null),
    ])
      .then(([i, w, h]) => {
        if (cancelled) return;
        actor.hopSeconds = h ? h.durations.reduce((sum, d) => sum + d, 0) / 60 : undefined;
        setAnims({ idle: i, walk: w, hop: h });
      })
      .catch((e) => {
        console.warn(`[SpriteBillboard] ${e instanceof Error ? e.message : e}`);
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [dexId, actor]);

  const idleMaterial = useSpriteMaterial(idle);
  const walkMaterial = useSpriteMaterial(walk);
  const hopMaterial = useSpriteMaterial(hop);

  const rootRef = useRef<PcEntity>(null);
  const shadowRef = useRef<PcEntity>(null);
  const idleRef = useRef<PcEntity>(null);
  const walkRef = useRef<PcEntity>(null);
  const hopRef = useRef<PcEntity>(null);
  const state = useRef({ mode: 'idle' as Mode, index: 0, ticks: 0, lastDir: -1 });

  // Con un Pokémon nuevo la animación empieza de cero
  useEffect(() => {
    state.current = { mode: 'idle', index: 0, ticks: 0, lastDir: -1 };
  }, [anims]);

  // El callback de 'update' se registra una sola vez: todo lo que cambia se lee desde esta ref.
  const live = useRef({ idle, walk, hop, idleMaterial, walkMaterial, hopMaterial });
  live.current = { idle, walk, hop, idleMaterial, walkMaterial, hopMaterial };

  const place = () => {
    const root = rootRef.current;
    const shadow = shadowRef.current;
    // Salto: arco de seno durante `hopSeconds` (la sombra se queda en el suelo)
    const dur = actor.hopSeconds ?? JUMP_FALLBACK_SECONDS;
    const lift = actor.jumpT != null ? JUMP_HEIGHT * Math.sin(Math.PI * Math.min(actor.jumpT / dur, 1)) : 0;
    if (root) root.setPosition(actor.x, SPRITE_LIFT + lift, actor.z);
    if (shadow) shadow.setPosition(actor.x, 0.02, actor.z);
    const camera = app.root.findByName(cameraName) as PcEntity | null;
    if (root && camera) {
      // La raíz gira solo sobre Y (el sprite se mantiene vertical).
      const f = camera.forward;
      const yaw = facingYaw(f.x, f.z);
      root.setEulerAngles(0, yaw, 0);
      // La sombra es una elipse más ancha que larga: gira con la cámara para verse siempre con el lado ancho en horizontal
      if (shadow) shadow.setEulerAngles(0, yaw, 0);
    }
  };

  // Cada render de React puede devolver las entidades a sus props: se recolocan después.
  useLayoutEffect(place);

  useAppEvent('update', (dt: number) => {
    const { idle, walk, hop, idleMaterial, walkMaterial, hopMaterial } = live.current;
    const s = state.current;

    const wantsHop = actor.jumpT != null && hop !== null;
    const wantsWalk = actor.moving && walk !== null;
    const mode: Mode = wantsHop ? 'hop' : wantsWalk ? 'walk' : 'idle';
    const anim = mode === 'hop' ? hop : mode === 'walk' ? walk : idle;
    const material = mode === 'hop' ? hopMaterial : mode === 'walk' ? walkMaterial : idleMaterial;

    if (mode !== s.mode) {
      s.mode = mode;
      s.index = 0;
      s.ticks = 0;
      s.lastDir = -1;
    }
    if (idleRef.current) idleRef.current.enabled = mode === 'idle' && idle !== null;
    if (walkRef.current) walkRef.current.enabled = mode === 'walk';
    if (hopRef.current) hopRef.current.enabled = mode === 'hop';

    if (anim && material) {
      // La fila de la hoja depende de cómo se ve desde la cámara (que puede estar girada), no solo de hacia dónde mira
      const dir = viewDirection(actor.direction, getYaw());
      let changed = s.lastDir !== dir;
      s.ticks += dt * 60;
      while (s.ticks >= anim.durations[s.index]) {
        s.ticks -= anim.durations[s.index];
        s.index = (s.index + 1) % anim.durations.length;
        changed = true;
      }
      if (changed) {
        s.lastDir = dir;
        applyFrame(anim, material, s.index, dir);
        // El punto de apoyo cambia con cada frame y dirección (al andar el Pokémon sube y baja)
        const row = anim.directions === 1 ? 0 : Math.min(Math.max(dir, 0), anim.directions - 1);
        const [ox, oy] = planeOffset(anim, row, s.index, pxPerUnit);
        (mode === 'hop' ? hopRef : mode === 'walk' ? walkRef : idleRef).current?.setLocalPosition(ox, oy, 0);
      }
    }
    place();
  });

  if (failed) {
    // Marcador visible si la especie no tiene sprites.
    return (
      <Entity ref={rootRef} position={ORIGIN} scale={[0.6, 0.6, 0.6]}>
        <Render type="capsule" />
      </Entity>
    );
  }
  if (!idle || !idleMaterial) return null;

  const shadowWidth = (idle.frameWidth / pxPerUnit) * { small: 0.35, medium: 0.5, large: 0.7 }[idle.shadow];

  return (
    <>
      {/* Sombra simple: elipse oscura y semitransparente en el suelo */}
      <Shadow entityRef={shadowRef} width={shadowWidth} />
      {/* La raíz gira hacia la cámara; los planos hijos se levantan 90° para quedar verticales. */}
      <Entity ref={rootRef} name="sprite" position={ORIGIN}>
        <SpritePlane entityRef={idleRef} anim={idle} material={idleMaterial} pxPerUnit={pxPerUnit} />
        {walk && walkMaterial && (
          <SpritePlane entityRef={walkRef} anim={walk} material={walkMaterial} pxPerUnit={pxPerUnit} />
        )}
        {hop && hopMaterial && (
          <SpritePlane entityRef={hopRef} anim={hop} material={hopMaterial} pxPerUnit={pxPerUnit} />
        )}
      </Entity>
    </>
  );
}

function SpritePlane({
  entityRef,
  anim,
  material,
  pxPerUnit,
}: {
  entityRef: React.RefObject<PcEntity | null>;
  anim: SpriteAnim;
  material: StandardMaterial;
  pxPerUnit: number;
}) {
  const width = anim.frameWidth / pxPerUnit;
  const height = anim.frameHeight / pxPerUnit;
  // Desplazamiento para que el punto de apoyo del frame quede justo en el origen (a ras de suelo).
  const offsetX = (anim.frameWidth / 2 - anim.anchor.x) / pxPerUnit;
  const offsetY = (anim.anchor.y - anim.frameHeight / 2) / pxPerUnit;
  // Son constantes mientras la animación no cambie.
  const position = useMemo<[number, number, number]>(() => [offsetX, offsetY, 0], [offsetX, offsetY]);
  const scale = useMemo<[number, number, number]>(() => [width, 1, height], [width, height]);

  return (
    <Entity ref={entityRef} position={position} rotation={LIE_FLAT} scale={scale}>
      <Render type="plane" material={material} />
    </Entity>
  );
}

function Shadow({ entityRef, width }: { entityRef: React.RefObject<PcEntity | null>; width: number }) {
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
  const scale = useMemo<[number, number, number]>(() => [width, 0.02, width * 0.55], [width]);

  return (
    <Entity ref={entityRef} name="shadow" position={ORIGIN} scale={scale}>
      <Render type="sphere" material={material} castShadows={false} receiveShadows={false} />
    </Entity>
  );
}
