import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const read = (f: string) => readFileSync(join(import.meta.dirname, f), 'utf8');

// El dibujo «Clásico» es el respaldo del dibujo con modelos 3D: tiene que seguir existiendo y no depender de nada nuevo,
// para que si lo nuevo falla (o se quita) el mundo se siga viendo igual que siempre.
describe('dibujo clásico de respaldo', () => {
  for (const [file, name] of [
    ['WorldMapClassic.tsx', 'WorldMapClassic'],
    ['WorldObjectsClassic.tsx', 'WorldObjectsClassic'],
  ] as const) {
    it(`${file} existe, exporta ${name} y no depende de los ajustes gráficos ni de los modelos`, () => {
      const src = read(file);
      expect(src).toContain(`export function ${name}(`);
      expect(src).not.toMatch(/@\/game\/graphics|@\/engine\/renderers|RenderBoundary|\.glb/);
    });
  }

  it('los selectores usan el clásico como respaldo', () => {
    expect(read('WorldMap.tsx')).toContain('<WorldMapClassic');
    expect(read('WorldObjects.tsx')).toContain('<WorldObjectsClassic');
  });

  it('la lista de objetos usables no depende de cómo se dibuje: la mantiene el selector', () => {
    expect(read('WorldObjects.tsx')).toContain('activeObjects.current =');
    expect(read('WorldObjectsClassic.tsx')).not.toContain('activeObjects');
  });
});
