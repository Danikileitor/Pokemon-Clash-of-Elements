import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MODELS_BASE_PATH, PIECES, PIECE_IDS, pieceFile, pieceUrl } from '../../src/engine/models/catalog.ts';
import { buildPiece } from './generate.mjs';
import { box, clean, cone, cylinder, faceNormal, place, roof, sphere, sub, wobble } from './lib/geometry.mjs';
import { checkPiece, inspectGlb } from './lib/inspect.mjs';
import { rng, seedOf } from './lib/rng.mjs';
import { PIECE_BUILDERS } from './pieces.mjs';

const DIR = join(import.meta.dirname, '..', '..', 'public', 'models', 'generated');

describe('catálogo y archivos', () => {
  it('cada pieza del catálogo tiene su generador, salvo las propias (custom), y no sobran generadores', () => {
    const builders = new Set(Object.keys(PIECE_BUILDERS));
    for (const id of PIECE_IDS) expect(builders.has(id) || PIECES[id].custom === true, `${id}: sin generador y sin custom: true`).toBe(true);
    for (const id of builders) expect(PIECE_IDS.includes(id), `${id}: tiene generador pero no está en el catálogo`).toBe(true);
  });

  it('cada pieza del catálogo existe como .glb y cumple sus convenciones y presupuesto', async () => {
    for (const id of PIECE_IDS) {
      const file = join(DIR, pieceFile(id));
      expect(existsSync(file), `${id}: falta ${file} (npm run models:generate)`).toBe(true);
      const stats = await inspectGlb(readFileSync(file));
      expect(checkPiece(stats, PIECES[id]), id).toEqual([]);
    }
  });

  it('no hay archivos .glb sueltos que no estén en el catálogo', () => {
    const ids = new Set(PIECE_IDS.map(pieceFile));
    for (const f of readdirSync(DIR).filter((n) => n.endsWith('.glb'))) expect(ids.has(f), `${f} no está en el catálogo`).toBe(true);
  });

  it('los nombres son kebab-case y la dirección es la esperada', () => {
    for (const id of PIECE_IDS) expect(id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    expect(pieceUrl('rock-a')).toBe(`${MODELS_BASE_PATH}rock-a.glb`);
    expect(pieceUrl('rock-a', '/juego')).toBe('/juego/models/generated/rock-a.glb');
  });

  it('los presupuestos del catálogo son razonables', () => {
    for (const spec of Object.values(PIECES)) {
      expect(spec.maxTris).toBeGreaterThan(0);
      expect(spec.maxTris).toBeLessThanOrEqual(3000);
      expect(spec.maxKB).toBeLessThanOrEqual(300);
      expect(spec.footprint).toBeGreaterThan(0);
    }
  });
});

describe('generación', () => {
  const generated = PIECE_IDS.filter((id) => !PIECES[id].custom && id in PIECE_BUILDERS);

  it('es determinista: la misma pieza sale con los mismos bytes', async () => {
    for (const id of generated) {
      const [a, b] = [await buildPiece(id), await buildPiece(id)];
      expect(Buffer.from(a).equals(Buffer.from(b)), id).toBe(true);
    }
  });

  it('lo generado coincide con lo que hay en disco (nadie ha olvidado regenerar)', async () => {
    // Las piezas propias (custom: true) no se comparan: su archivo lo ha hecho una persona
    for (const id of generated) {
      expect(Buffer.from(await buildPiece(id)).equals(readFileSync(join(DIR, pieceFile(id)))), `${id}: ejecuta npm run models:generate`).toBe(true);
    }
  });

  it('las semillas dependen del nombre y el generador es estable', () => {
    expect(seedOf('rock-a')).not.toBe(seedOf('rock-b'));
    const [a, b] = [rng(7), rng(7)];
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
    const r = rng(1);
    for (let i = 0; i < 100; i++) expect(r.range(2, 3)).toBeGreaterThanOrEqual(2);
  });

  it('cada pieza generada lleva colores de vértice y una sola malla', async () => {
    for (const id of generated) {
      const stats = await inspectGlb(await buildPiece(id));
      expect(stats.hasColor, id).toBe(true);
      expect(stats.meshes).toBe(1);
      expect(stats.textures).toBe(0);
    }
  });
});

describe('geometría', () => {
  const centroid = (tris) => {
    const s = [0, 0, 0];
    let n = 0;
    for (const t of tris) for (const p of t) (s[0] += p[0], (s[1] += p[1]), (s[2] += p[2]), n++);
    return s.map((v) => v / n);
  };

  // Todas las formas son convexas: la normal de cada triángulo tiene que apuntar hacia fuera del centro de la forma
  const shapes = {
    caja: box(1, 2, 1),
    cilindro: cylinder({ radius: 0.5, height: 1, sides: 7 }),
    'tronco de cono': cylinder({ radius: 0.5, radiusTop: 0.2, height: 1, sides: 6 }),
    cono: cone({ radius: 0.5, height: 1, sides: 7 }),
    esfera: sphere({ radius: 0.5, rings: 4, sides: 8 }),
    'esfera achatada': sphere({ radius: 0.5, rings: 3, sides: 6, sy: 0.6 }),
    tejado: roof(1, 0.5, 1),
  };
  for (const [name, tris] of Object.entries(shapes)) {
    it(`${name}: todos los triángulos miran hacia fuera`, () => {
      const c = centroid(tris);
      for (const t of clean(tris)) {
        const mid = centroid([t]);
        const n = faceNormal(t);
        const out = sub(mid, c);
        expect(n[0] * out[0] + n[1] * out[1] + n[2] * out[2], JSON.stringify(t)).toBeGreaterThan(0);
      }
    });
  }

  it('las formas se apoyan en y = 0', () => {
    for (const [name, tris] of Object.entries(shapes)) {
      const ys = tris.flat().map((p) => p[1]);
      expect(Math.min(...ys), name).toBeCloseTo(0, 6);
    }
  });

  it('place con escala negativa no pone los triángulos del revés', () => {
    const tris = box(1, 1, 1);
    const mirrored = place(tris, { scale: [-1, 1, 1] });
    const c = centroid(mirrored);
    for (const t of mirrored) {
      const n = faceNormal(t);
      const out = sub(centroid([t]), c);
      expect(n[0] * out[0] + n[1] * out[1] + n[2] * out[2]).toBeGreaterThan(0);
    }
  });

  it('place gira y traslada', () => {
    const [t] = place([[[1, 0, 0], [0, 1, 0], [0, 0, 1]]], { rot: [0, 90, 0], at: [0, 5, 0] });
    expect(t[0][0]).toBeCloseTo(0, 6);
    expect(t[0][2]).toBeCloseTo(-1, 6);
    expect(t[0][1]).toBeCloseTo(5, 6);
  });

  it('wobble deforma sin abrir grietas: vértices iguales se mueven igual, y la base sigue en y = 0', () => {
    const tris = sphere({ radius: 0.5, rings: 4, sides: 8 });
    const w = wobble(tris, 0.1, 3);
    const seen = new Map();
    tris.forEach((t, i) =>
      t.forEach((p, k) => {
        const key = p.map((v) => v.toFixed(4)).join();
        const moved = w[i][k];
        if (seen.has(key)) seen.get(key).forEach((v, axis) => expect(moved[axis]).toBeCloseTo(v, 9));
        else seen.set(key, moved);
      }),
    );
    expect(Math.min(...w.flat().map((p) => p[1]))).toBeCloseTo(0, 6);
    expect(w.flat().some((p, i) => p[0] !== tris.flat()[i][0])).toBe(true);
  });
});

describe('checkPiece', () => {
  const spec = { category: 'prop', maxTris: 100, maxKB: 10, footprint: 1, maxHeight: 2 };
  const ok = {
    sizeBytes: 5000, triangles: 50, min: [-0.4, 0, -0.4], max: [0.4, 1.5, 0.4], size: [0.8, 1.5, 0.8], materials: ['palette'],
    textures: 0, animations: 0, cameras: 0, lights: false, nonTriangle: 0, hasNormals: true, hasColor: true, primitivesWithoutColor: 0, meshes: 1,
  };

  it('una pieza correcta no da problemas', () => expect(checkPiece(ok, spec)).toEqual([]));

  it('detecta cada incumplimiento', () => {
    const cases = [
      [{ triangles: 101 }, /triángulos/],
      [{ triangles: 0 }, /No tiene triángulos/],
      [{ sizeBytes: 20000 }, /KB/],
      [{ nonTriangle: 1 }, /triángulos/],
      [{ hasNormals: false }, /normales/i],
      [{ animations: 1 }, /animaciones/],
      [{ cameras: 1 }, /cámaras/],
      [{ lights: true }, /luces/],
      [{ textures: 1 }, /texturas/],
      [{ primitivesWithoutColor: 1 }, /COLOR_0/],
      [{ materials: ['a', 'b', 'c', 'd', 'e'] }, /materiales/],
      [{ meshes: 2 }, /una sola malla/],
      [{ min: [-0.4, 0.5, -0.4] }, /y = 0/],
      [{ max: [0.9, 1.5, 0.4] }, /huella/],
      [{ max: [0.4, 2.5, 0.4] }, /de alto/],
    ];
    for (const [patch, re] of cases) expect(checkPiece({ ...ok, ...patch }, spec).join(' '), JSON.stringify(patch)).toMatch(re);
  });

  it('las piezas flotantes se saltan la regla de la base y las que admiten texturas no necesitan color de vértice', () => {
    expect(checkPiece({ ...ok, min: [-0.4, 0.5, -0.4] }, { ...spec, floating: true })).toEqual([]);
    expect(checkPiece({ ...ok, textures: 1, primitivesWithoutColor: 1 }, { ...spec, allowTextures: true })).toEqual([]);
  });

  it('un material «glow» no necesita colores de vértice (brilla por sí solo)', () => {
    expect(checkPiece({ ...ok, materials: ['palette', 'glow:1,0.5,0'], primitivesWithoutColor: 1 }, spec)).toEqual([]);
  });
});
