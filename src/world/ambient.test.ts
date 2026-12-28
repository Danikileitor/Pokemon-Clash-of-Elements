import { describe, expect, it } from 'vitest';
import { placeAll } from '@/engine/models/placements';
import { ZONES, type ZoneId } from '@/world/zones';
import { ZONE_BIOME } from '@/world/look';
import {
  ACTIVE_RADIUS,
  CHIMNEY_LOCAL,
  DENSITY,
  KINDS,
  PARTICLE_KINDS,
  ParticlePool,
  SNOWY_BIOMES,
  SNOW_HALF,
  SNOW_TOP,
  emittersFor,
  makeRng,
  sizeEnvelope,
  waterShimmer,
  type Emitter,
} from './ambient';

const ids = Object.keys(ZONES) as ZoneId[];
const emittersOf = (id: ZoneId) => emittersFor(ZONES[id].map, placeAll(ZONES[id].map).placements);
const at = (x = 0, z = 0) => ({ x, z });
const run = (pool: ParticlePool, seconds: number, emitters: Emitter[], view = at(), density = 1, snowing = false) => {
  for (let t = 0; t < seconds; t += 1 / 60) pool.update(1 / 60, emitters, view, density, snowing);
};

describe('humo visible (#206)', () => {
  it('el humo de todas las chimeneas de un mapa cabe en la reserva', () => {
    for (const id of ids) {
      const smoke = emittersOf(id).filter((e) => e.kind === 'smoke');
      const steady = smoke.reduce((a, e) => a + e.rate * KINDS.smoke.life[1], 0);
      expect(steady, id).toBeLessThanOrEqual(KINDS.smoke.capacity);
    }
  });
  it('cada chimenea mantiene una columna de varias bocanadas a la vez', () => {
    const p = new ParticlePool('smoke', 5);
    run(p, 10, [{ kind: 'smoke', x: 0, y: 2, z: 0, rate: 2.4, spread: 0.06 }]);
    expect(p.count).toBeGreaterThanOrEqual(5);
  });
  it('las bocanadas son lo bastante grandes para distinguirse a la distancia normal de la cámara', () => {
    expect(KINDS.smoke.size[0]).toBeGreaterThanOrEqual(0.3);
  });
});

describe('qué emite cada cosa del mapa', () => {
  it('cada casa suelta humo desde la chimenea, a la altura del tejado', () => {
    for (const id of ids) {
      const { placements } = placeAll(ZONES[id].map);
      const houses = placements.filter((p) => p.piece === 'house-a' || p.piece === 'house-b');
      const smoke = emittersOf(id).filter((e) => e.kind === 'smoke');
      expect(smoke.length, id).toBe(houses.length);
      houses.forEach((h, i) => {
        // las casas miran al sur sin girar: la chimenea queda a x + 0,905 y z - 0,524
        expect(smoke[i].x).toBeCloseTo(h.x + CHIMNEY_LOCAL.x * h.scale, 5);
        expect(smoke[i].z).toBeCloseTo(h.z + CHIMNEY_LOCAL.z * h.scale, 5);
        expect(smoke[i].y).toBeGreaterThan(2);
      });
    }
    expect(emittersOf('aldea').some((e) => e.kind === 'smoke')).toBe(true);
  });

  it('la chimenea sigue a la casa si se gira', () => {
    const map = ZONES.aldea.map;
    const base = { piece: 'house-a' as const, x: 10, y: 0, z: 10, scale: 1 };
    const [a] = emittersFor(map, [{ ...base, rotY: 0 }]).filter((e) => e.kind === 'smoke');
    const [b] = emittersFor(map, [{ ...base, rotY: 90 }]).filter((e) => e.kind === 'smoke');
    // girada 90° la chimenea se mueve en horizontal pero mantiene la distancia a la casa
    expect(Math.hypot(a.x - 10, a.z - 10)).toBeCloseTo(Math.hypot(b.x - 10, b.z - 10), 5);
    expect(a.x === b.x && a.z === b.z).toBe(false);
    expect(a.y).toBe(b.y);
  });

  it('braseros y lava sueltan brasas; el agua, destellos', () => {
    const count = (id: ZoneId, k: string) => emittersOf(id).filter((e) => e.kind === k).length;
    for (const id of ids) {
      const { placements } = placeAll(ZONES[id].map);
      const fire = placements.filter((p) => p.piece === 'brazier-a' || p.piece === 'lava-a').length;
      expect(count(id, 'ember'), id).toBe(fire);
      const water = ZONES[id].map.tiles.flat().filter((t) => t === 'water').length;
      expect(count(id, 'glint'), id).toBe(water);
    }
    expect(count('caldera', 'ember')).toBeGreaterThan(0);
    expect(count('meadow', 'glint')).toBeGreaterThan(0);
  });

  it('todas las emisiones caen dentro del mapa y a poca altura', () => {
    for (const id of ids) {
      const m = ZONES[id].map;
      for (const e of emittersOf(id)) {
        // los mapas están centrados en el origen
        expect(e.x, id).toBeGreaterThanOrEqual(-m.width / 2 - 1);
        expect(e.x, id).toBeLessThanOrEqual(m.width / 2 + 1);
        expect(e.z, id).toBeGreaterThanOrEqual(-m.height / 2 - 1);
        expect(e.z, id).toBeLessThanOrEqual(m.height / 2 + 1);
        expect(e.y, id).toBeLessThan(3);
        expect(e.rate, id).toBeGreaterThan(0);
      }
    }
  });

  it('solo nieva en las zonas de hielo', () => {
    const snowy = ids.filter((id) => SNOWY_BIOMES.has(ZONE_BIOME[id]));
    expect(snowy.sort()).toEqual(['cumbre_escarcha', 'escarcha']);
    expect(snowy).toContain('escarcha');
    expect(snowy).not.toContain('caldera');
    expect(snowy).not.toContain('meadow');
  });
});

describe('partículas', () => {
  const smokeAt = (x: number, z: number): Emitter => ({ kind: 'smoke', x, y: 2, z, rate: 60, spread: 0.05 });

  it('son reproducibles con la misma semilla y distintas con otra', () => {
    const go = (seed: number) => {
      const p = new ParticlePool('smoke', seed);
      run(p, 2, [smokeAt(1, 1)]);
      const out = new Float32Array(p.capacity * 16);
      const n = p.write(out);
      return [n, ...out.slice(0, n * 16)];
    };
    expect(go(3)).toEqual(go(3));
    expect(go(3)).not.toEqual(go(4));
  });

  it('nunca pasan de su reserva, ni con muchísimos emisores', () => {
    for (const kind of PARTICLE_KINDS) {
      const p = new ParticlePool(kind, 5);
      const many: Emitter[] = Array.from({ length: 400 }, (_, i) => ({ kind: kind === 'snow' ? 'smoke' : kind, x: i % 20, y: 1, z: Math.floor(i / 20), rate: 500, spread: 0.2 }));
      run(p, 6, many, at(10, 10), 1, true);
      expect(p.count, kind).toBeLessThanOrEqual(KINDS[kind].capacity);
      expect(p.count, kind).toBeGreaterThan(0);
    }
  });

  it('el humo sube, se desvía y desaparece al cabo de su vida', () => {
    const p = new ParticlePool('smoke', 1);
    run(p, 0.5, [smokeAt(5, 5)]);
    const out = new Float32Array(p.capacity * 16);
    const n = p.write(out);
    expect(n).toBeGreaterThan(0);
    for (let i = 0; i < n; i++) expect(out[i * 16 + 13]).toBeGreaterThanOrEqual(2);
    expect(Math.max(...Array.from({ length: n }, (_, i) => out[i * 16 + 13]))).toBeGreaterThan(2.1);
    // sin emisor, todo muere antes de 5 s
    run(p, KINDS.smoke.life[1] + 0.5, []);
    expect(p.count).toBe(0);
  });

  it('un emisor lejos de la cámara no emite', () => {
    const p = new ParticlePool('ember', 1);
    run(p, 3, [{ kind: 'ember', x: 100, y: 0, z: 100, rate: 100, spread: 0 }], at(0, 0));
    expect(p.count).toBe(0);
    run(p, 3, [{ kind: 'ember', x: ACTIVE_RADIUS - 2, y: 0, z: 0, rate: 100, spread: 0 }], at(0, 0));
    expect(p.count).toBeGreaterThan(0);
  });

  it('cada tipo solo atiende a sus emisores', () => {
    const p = new ParticlePool('glint', 1);
    run(p, 3, [{ kind: 'ember', x: 1, y: 0, z: 1, rate: 100, spread: 0 }], at(1, 1));
    expect(p.count).toBe(0);
  });

  it('la nieve cae desde arriba de la cámara y desaparece al tocar el suelo', () => {
    const p = new ParticlePool('snow', 2);
    run(p, 1, [], at(20, 20), 1, true);
    const out = new Float32Array(p.capacity * 16);
    const n = p.write(out);
    expect(n).toBeGreaterThan(5);
    for (let i = 0; i < n; i++) {
      expect(out[i * 16 + 12]).toBeGreaterThanOrEqual(20 - SNOW_HALF - 1);
      expect(out[i * 16 + 12]).toBeLessThanOrEqual(20 + SNOW_HALF + 1);
      expect(out[i * 16 + 13]).toBeLessThanOrEqual(SNOW_TOP);
    }
    // si deja de nevar, se vacía sola
    run(p, 6, [], at(20, 20), 1, false);
    expect(p.count).toBe(0);
  });

  it('sin nevar no nacen copos', () => {
    const p = new ParticlePool('snow', 2);
    run(p, 3, [], at(0, 0), 1, false);
    expect(p.count).toBe(0);
  });

  it('con menos densidad hay menos partículas y nunca más que con la completa', () => {
    const live = (d: number) => {
      const p = new ParticlePool('snow', 9);
      run(p, 8, [], at(0, 0), d, true);
      return p.count;
    };
    expect(live(DENSITY.off)).toBeLessThan(live(DENSITY.medium));
    expect(live(DENSITY.medium)).toBeLessThan(live(DENSITY.high));
    expect(live(DENSITY.off)).toBeLessThanOrEqual(Math.floor(KINDS.snow.capacity * DENSITY.off));
    expect(Object.values(DENSITY).every((d) => d > 0 && d <= 1)).toBe(true);
  });

  it('write deja matrices válidas: solo traslación y escala, finitas y sin tamaños negativos', () => {
    for (const kind of PARTICLE_KINDS) {
      const p = new ParticlePool(kind, 7);
      const em: Emitter[] = [{ kind: kind === 'snow' ? 'smoke' : kind, x: 3, y: 1, z: 3, rate: 80, spread: 0.3 }];
      run(p, 2.2, em, at(3, 3), 1, true);
      const out = new Float32Array(p.capacity * 16);
      const n = p.write(out);
      expect(n, kind).toBeGreaterThan(0);
      for (let i = 0; i < n; i++) {
        const m = out.slice(i * 16, i * 16 + 16);
        expect([...m].every(Number.isFinite), kind).toBe(true);
        expect(m[0]).toBeGreaterThanOrEqual(0);
        expect(m[0]).toBe(m[5]);
        expect(m[5]).toBe(m[10]);
        expect(m[0]).toBeLessThanOrEqual(KINDS[kind].size[1] * 2.1);
        expect(m[15]).toBe(1);
        expect(m[1] + m[2] + m[4] + m[6] + m[8] + m[9]).toBe(0);
      }
    }
  });

  it('un salto largo de fotogramas (pestaña dormida) no dispara una ráfaga', () => {
    const p = new ParticlePool('ember', 1);
    p.update(30, [{ kind: 'ember', x: 0, y: 0, z: 0, rate: 3, spread: 0 }], at(), 1, false);
    expect(p.count).toBeLessThanOrEqual(1);
    p.update(0, [], at(), 1, false);
    p.update(-1, [], at(), 1, false);
  });

  it('clear vacía la reserva', () => {
    const p = new ParticlePool('smoke', 1);
    run(p, 2, [smokeAt(0, 0)]);
    expect(p.count).toBeGreaterThan(0);
    p.clear();
    expect(p.count).toBe(0);
  });
});

describe('formas y brillo', () => {
  it('cada partícula nace y muere sin tamaño, y nunca es negativa', () => {
    for (const kind of PARTICLE_KINDS) {
      expect(sizeEnvelope(kind, 0), kind).toBe(0);
      expect(sizeEnvelope(kind, 1), kind).toBeCloseTo(0, 6);
      for (let t = 0; t <= 1.0001; t += 0.05) expect(sizeEnvelope(kind, t), `${kind} ${t}`).toBeGreaterThanOrEqual(0);
    }
    expect(sizeEnvelope('smoke', 0.6)).toBeGreaterThan(sizeEnvelope('smoke', 0.1));
    expect(sizeEnvelope('glint', 0.5)).toBeCloseTo(1, 6);
    expect(sizeEnvelope('ember', -1)).toBe(0);
    expect(sizeEnvelope('ember', 9)).toBeCloseTo(0, 6);
  });

  it('el agua late sin apagarse del todo ni cegar', () => {
    let lo = Infinity;
    let hi = -Infinity;
    for (let t = 0; t < 60; t += 0.05) {
      const k = waterShimmer(t);
      lo = Math.min(lo, k);
      hi = Math.max(hi, k);
    }
    expect(lo).toBeGreaterThan(0.3);
    expect(hi).toBeLessThan(1.7);
    expect(hi - lo).toBeGreaterThan(0.5);
  });

  it('el generador pseudoaleatorio es estable y cae en [0, 1)', () => {
    const a = makeRng(42);
    const b = makeRng(42);
    for (let i = 0; i < 200; i++) {
      const v = a();
      expect(v).toBe(b());
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });
});
