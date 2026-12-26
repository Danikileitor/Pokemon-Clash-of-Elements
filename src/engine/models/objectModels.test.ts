import { describe, expect, it } from 'vitest';
import { PIECE_IDS } from '@/engine/models/catalog';
import { LID_HINGE, LID_OPEN_DEG, LID_SPEED, modelsForObjects, stepLid, switchPiece } from '@/engine/models/objectModels';
import { tileToWorld } from '@/world/map';
import { isChest, isSwitch } from '@/world/objects';
import { ZONES } from '@/world/zones';

const zones = Object.values(ZONES);

describe('modelsForObjects', () => {
  it('cada cofre y cada interruptor de los 20 mapas tiene su modelo, en su casilla', () => {
    let chests = 0;
    let switches = 0;
    for (const z of zones) {
      const objects = z.objects ?? [];
      const models = modelsForObjects(z.map, objects);
      expect(models.length, z.id).toBe(objects.filter((o) => isChest(o) || isSwitch(o)).length);
      for (const m of models) {
        const { x, z: wz } = tileToWorld(z.map, m.def.tx, m.def.tz);
        expect([m.x, m.z], `${z.id}/${m.def.id}`).toEqual([x, wz]);
        if (m.kind === 'chest') chests++;
        else switches++;
      }
    }
    expect(chests).toBeGreaterThan(5);
    expect(switches).toBeGreaterThan(5);
  });

  it('todas las piezas que pide existen en el catálogo y son del estilo del interruptor', () => {
    const all = new Set<string>(PIECE_IDS);
    for (const z of zones) {
      for (const m of modelsForObjects(z.map, z.objects ?? [])) {
        const ids = m.kind === 'chest' ? [m.body, m.lid] : [m.off, m.on];
        for (const id of ids) expect(all.has(id), `${z.id}: ${id}`).toBe(true);
        if (m.kind === 'switch') {
          expect(m.off).toBe(`sw-${m.def.style}-off`);
          expect(m.on).toBe(`sw-${m.def.style}-on`);
        }
      }
    }
  });

  it('los cuatro estilos de interruptor tienen su par apagado y encendido', () => {
    for (const style of ['brazier', 'rod', 'plate', 'wheel'] as const) {
      expect(PIECE_IDS).toContain(switchPiece(style, false));
      expect(PIECE_IDS).toContain(switchPiece(style, true));
    }
  });

  it('las verjas y los tramos no generan modelos de objeto (los dibuja el mapa)', () => {
    const objs = ZONES.santuario_alba.objects ?? [];
    expect(objs.some((o) => o.kind === 'gate')).toBe(true);
    expect(modelsForObjects(ZONES.santuario_alba.map, objs).every((m) => m.kind === 'chest' || m.kind === 'switch')).toBe(true);
  });
});

describe('animación de la tapa', () => {
  it('se abre hacia arriba por delante y la bisagra queda atrás y a la altura del cuerpo', () => {
    expect(LID_OPEN_DEG).toBeLessThan(0);
    expect(LID_HINGE.z).toBeLessThan(0);
    expect(LID_HINGE.y).toBeGreaterThan(0.2);
  });

  it('se acerca al objetivo sin pasarse, en los dos sentidos, y acaba exactamente en él', () => {
    for (const [from, to] of [[0, LID_OPEN_DEG], [LID_OPEN_DEG, 0]] as const) {
      let a: number = from;
      let prev = Math.abs(to - a);
      for (let i = 0; i < 200 && a !== to; i++) {
        a = stepLid(a, to, 1 / 60);
        const d = Math.abs(to - a);
        expect(d).toBeLessThanOrEqual(prev);
        prev = d;
        expect(a >= Math.min(from, to) && a <= Math.max(from, to)).toBe(true);
      }
      expect(a).toBe(to);
    }
  });

  it('no se mueve sin tiempo y va igual a 30 que a 60 fps', () => {
    expect(stepLid(-50, LID_OPEN_DEG, 0)).toBe(-50);
    const once = stepLid(0, LID_OPEN_DEG, 1 / 30);
    const twice = stepLid(stepLid(0, LID_OPEN_DEG, 1 / 60), LID_OPEN_DEG, 1 / 60);
    expect(once).toBeCloseTo(twice, 6);
  });

  it('abre en menos de un segundo', () => {
    let a: number = 0;
    let t = 0;
    while (a !== LID_OPEN_DEG && t < 5) {
      a = stepLid(a, LID_OPEN_DEG, 1 / 60);
      t += 1 / 60;
    }
    expect(t).toBeLessThan(1);
    expect(LID_SPEED).toBeGreaterThan(0);
  });
});
