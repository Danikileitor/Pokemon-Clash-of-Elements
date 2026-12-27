import { describe, expect, it } from 'vitest';
import { PIECES, type PieceId } from '@/engine/models/catalog';
import { placeAll, placementMatrix, type Placement } from '@/engine/models/placements';
import { orbitOffset } from '@/game/cameraOrbit';
import { tileToWorld } from '@/world/map';
import { ZONES } from '@/world/zones';
import {
  FACTOR_SPEED,
  MIN_FACTOR,
  NEAR_RADIUS,
  OCCLUDER_MIN_HEIGHT,
  OcclusionTracker,
  TARGET_HEIGHT,
  isOccluder,
  occludedMatrix,
  occlusionTarget,
  stepFactor,
} from './occlusion';

const player = { x: 0, y: TARGET_HEIGHT, z: 0 };
const cam = { x: 0, y: 5.5, z: 7 };
const at = (piece: PieceId, x: number, z: number, scale = 1): Placement => ({ piece, x, y: 0, z, rotY: 0, scale });

describe('qué piezas pueden tapar', () => {
  it('árboles, casas, torres y estandartes sí; matas, rocas y suelo no', () => {
    for (const id of ['tree-round-a', 'tree-pine-a', 'tree-dead-a', 'house-a', 'house-b', 'tower-a', 'banner-a'] as PieceId[]) expect(isOccluder(id), id).toBe(true);
    for (const id of ['bush-a', 'rock-a', 'brazier-a', 'column-a'] as PieceId[]) expect(isOccluder(id), id).toBe(false);
  });

  it('la regla del catálogo es coherente: alto y de categoría árbol, edificio o prop', () => {
    for (const [id, spec] of Object.entries(PIECES)) {
      const expected = (spec.category === 'tree' || spec.category === 'building' || spec.category === 'prop') && spec.maxHeight >= OCCLUDER_MIN_HEIGHT;
      expect(isOccluder(id as PieceId), id).toBe(expected);
    }
  });

  it('una pieza desconocida no estorba', () => {
    expect(isOccluder('no-existe' as PieceId)).toBe(false);
    expect(occlusionTarget(at('no-existe' as PieceId, 0, 3), cam, player)).toBe(1);
  });
});

describe('cuánto estorba', () => {
  it('un árbol justo entre la cámara y el jugador se aplasta', () => {
    expect(occlusionTarget(at('tree-round-a', 0, 1.5), cam, player)).toBeLessThan(MIN_FACTOR + 0.05);
  });

  it('lo que queda a un lado, detrás del jugador o detrás de la cámara no se toca', () => {
    expect(occlusionTarget(at('tree-round-a', 4, 1.5), cam, player)).toBe(1);
    expect(occlusionTarget(at('tree-round-a', 0, -3), cam, player)).toBe(1);
    expect(occlusionTarget(at('tree-round-a', 0, 10), cam, player)).toBe(1);
  });

  it('lo que está pegado al jugador no se aplasta (no tapa: está a la misma distancia)', () => {
    expect(occlusionTarget(at('tree-round-a', 0, 0.3), cam, player)).toBe(1);
  });

  it('si la línea de visión pasa por encima de la copa, no estorba', () => {
    const high = { x: 0, y: 40, z: 7 };
    expect(occlusionTarget(at('tree-round-a', 0, 1.5), high, player)).toBe(1);
    expect(occlusionTarget(at('tree-round-a', 0, 1.5), cam, player)).toBeLessThan(1);
    // y un árbol pegado a la cámara tampoco tapa al jugador: la línea pasa por encima de su copa
    expect(occlusionTarget(at('tree-round-a', 0, 6), cam, player)).toBe(1);
  });

  it('las casas, mucho más anchas, estorban desde más lejos del eje que un árbol', () => {
    const lateral = 1.6;
    expect(occlusionTarget(at('house-a', lateral, 1.5), cam, player)).toBeLessThan(1);
    expect(occlusionTarget(at('tree-round-a', lateral, 1.5), cam, player)).toBe(1);
  });

  it('el borde es suave: crece sin saltos al alejarse del eje y se queda entre el mínimo y 1', () => {
    let prev = 0;
    for (let lat = 0; lat <= 3; lat += 0.05) {
      const f = occlusionTarget(at('tree-round-a', lat, 1.5), cam, player);
      expect(f).toBeGreaterThanOrEqual(MIN_FACTOR - 1e-9);
      expect(f).toBeLessThanOrEqual(1);
      expect(f).toBeGreaterThanOrEqual(prev - 1e-9);
      expect(prev === 0 || f - prev < 0.15).toBe(true);
      prev = f;
    }
    expect(prev).toBe(1);
  });

  it('con la cámara girada a cualquier ángulo, el árbol del medio siempre se aplasta', () => {
    for (let deg = 0; deg < 360; deg += 15) {
      const off = orbitOffset({ x: 0, y: 5.5, z: 7 }, (deg * Math.PI) / 180);
      const c = { x: off.x, y: off.y, z: off.z };
      const mid = at('tree-pine-a', off.x * 0.2, off.z * 0.2);
      expect(occlusionTarget(mid, c, player), `${deg}°`).toBeLessThan(0.3);
      // y uno a 90° del eje cámara-jugador no se toca
      const side = at('tree-pine-a', -off.z * 0.2, off.x * 0.2);
      expect(occlusionTarget(side, c, player), `${deg}° lado`).toBe(1);
    }
  });

  it('cámara justo encima del jugador: no hay nada en medio', () => {
    expect(occlusionTarget(at('tree-round-a', 0, 0), { x: 0, y: 9, z: 0 }, player)).toBe(1);
  });
});

describe('transición de la altura', () => {
  it('converge al objetivo sin pasarse, y llega a él exactamente', () => {
    let f = 1;
    let prev = f;
    for (let i = 0; i < 200; i++) {
      f = stepFactor(f, MIN_FACTOR, 1 / 60);
      expect(f).toBeLessThanOrEqual(prev);
      expect(f).toBeGreaterThanOrEqual(MIN_FACTOR);
      prev = f;
    }
    expect(f).toBe(MIN_FACTOR);
  });

  it('no depende de la tasa de fotogramas', () => {
    const at = (fps: number) => {
      let f = 1;
      for (let i = 0; i < fps * 0.3; i++) f = stepFactor(f, MIN_FACTOR, 1 / fps);
      return f;
    };
    expect(Math.abs(at(30) - at(144))).toBeLessThan(0.01);
  });

  it('es lo bastante rápida para no molestar y lo bastante lenta para no parpadear', () => {
    // un cuarto de segundo debe recorrer casi todo el camino
    let f = 1;
    for (let i = 0; i < 15; i++) f = stepFactor(f, MIN_FACTOR, 1 / 60);
    expect(f - MIN_FACTOR).toBeLessThan((1 - MIN_FACTOR) * 0.15);
    // y un solo fotograma no es un salto
    expect(1 - stepFactor(1, MIN_FACTOR, 1 / 60)).toBeLessThan(0.2);
    expect(FACTOR_SPEED).toBeGreaterThan(6);
    expect(FACTOR_SPEED).toBeLessThan(12);
  });

  it('un salto largo de fotogramas se recorta', () => {
    expect(stepFactor(1, 0.2, 30)).toBeCloseTo(stepFactor(1, 0.2, 0.1), 9);
    expect(stepFactor(1, 0.2, -3)).toBe(1);
  });
});

describe('matriz con la altura aplastada', () => {
  it('con factor 1 es la de siempre; con otro solo cambia la escala vertical', () => {
    const p: Placement = { piece: 'tree-round-a', x: 3, y: 0.05, z: -2, rotY: 37, scale: 1.2 };
    expect(occludedMatrix(p, 1)).toEqual(placementMatrix(p));
    const m = occludedMatrix(p, 0.25);
    const base = placementMatrix(p);
    for (let i = 0; i < 16; i++) if (i !== 5) expect(m[i], `m${i}`).toBe(base[i]);
    expect(m[5]).toBeCloseTo(p.scale * 0.25, 9);
  });
});

describe('seguimiento de un grupo de piezas', () => {
  const trees = [at('tree-round-a', 0, 1.5), at('tree-round-a', 6, 1.5), at('tree-round-a', 0, 60)];

  it('aplasta la que estorba, no toca las demás y devuelve solo las que cambian', () => {
    const t = new OcclusionTracker(trees);
    const changed = t.update(cam, player, 1 / 60);
    expect(changed).toEqual([0]);
    expect(t.factors[0]).toBeLessThan(1);
    expect(t.factors[1]).toBe(1);
    expect(t.factors[2]).toBe(1);
    for (let i = 0; i < 120; i++) t.update(cam, player, 1 / 60);
    expect(t.factors[0]).toBeCloseTo(MIN_FACTOR, 6);
    // estable: ya no hay cambios
    expect(t.update(cam, player, 1 / 60)).toEqual([]);
  });

  it('recupera la altura entera cuando el jugador se aparta', () => {
    const t = new OcclusionTracker(trees);
    for (let i = 0; i < 120; i++) t.update(cam, player, 1 / 60);
    expect(t.factors[0]).toBeCloseTo(MIN_FACTOR, 6);
    const moved = { x: 8, y: TARGET_HEIGHT, z: 0 };
    const camMoved = { x: 8, y: 5.5, z: 7 };
    for (let i = 0; i < 180; i++) t.update(camMoved, moved, 1 / 60);
    expect(t.factors[0]).toBe(1);
  });

  it('lo que queda lejos del jugador no se evalúa, pero lo ya aplastado sigue recuperándose', () => {
    const t = new OcclusionTracker([at('tree-round-a', 0, 1.5)]);
    for (let i = 0; i < 120; i++) t.update(cam, player, 1 / 60);
    expect(t.factors[0]).toBeCloseTo(MIN_FACTOR, 6);
    // el jugador se teletransporta muy lejos: el árbol queda fuera de alcance y se levanta solo
    const far = { x: NEAR_RADIUS + 40, y: TARGET_HEIGHT, z: 0 };
    for (let i = 0; i < 180; i++) t.update({ x: far.x, y: 5.5, z: 7 }, far, 1 / 60);
    expect(t.factors[0]).toBe(1);
  });
});

describe('en los 20 mapas', () => {
  it('los factores son siempre válidos y en algún sitio hay algo que estorba', () => {
    let squashed = 0;
    for (const zone of Object.values(ZONES)) {
      const tall = placeAll(zone.map).placements.filter((p) => isOccluder(p.piece));
      const s = tileToWorld(zone.map, zone.map.spawn.tx, zone.map.spawn.tz);
      const target = { x: s.x, y: TARGET_HEIGHT, z: s.z };
      for (let deg = 0; deg < 360; deg += 45) {
        const off = orbitOffset({ x: 0, y: 5.5, z: 7 }, (deg * Math.PI) / 180);
        const c = { x: s.x + off.x, y: off.y, z: s.z + off.z };
        for (const p of tall) {
          const f = occlusionTarget(p, c, target);
          expect(Number.isFinite(f), zone.id).toBe(true);
          expect(f, zone.id).toBeGreaterThanOrEqual(MIN_FACTOR - 1e-9);
          expect(f, zone.id).toBeLessThanOrEqual(1);
          if (f < 1) squashed++;
        }
      }
    }
    expect(squashed).toBeGreaterThan(0);
  });

  it('el jugador nunca queda dentro de un árbol aplastado de más: el punto de partida del mapa no tiene nada tapándolo de frente', () => {
    // la salida de cada mapa es transitable, así que ningún edificio ni árbol está sobre ella
    for (const zone of Object.values(ZONES)) {
      const s = tileToWorld(zone.map, zone.map.spawn.tx, zone.map.spawn.tz);
      const tall = placeAll(zone.map).placements.filter((p) => isOccluder(p.piece) && Math.hypot(p.x - s.x, p.z - s.z) < 0.4);
      expect(tall.length, zone.id).toBe(0);
    }
  });
});
