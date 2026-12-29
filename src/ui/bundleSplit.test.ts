import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const SRC = join(__dirname, '..');
const read = (rel: string): string => readFileSync(join(SRC, rel), 'utf8');

/** Todo el árbol de `src` que no es el mundo 3D ni una prueba: lo que viaja en el paquete principal. */
function mainBundleFiles(dir = SRC, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) {
      if (name === 'engine' || name === 'admin') continue;
      mainBundleFiles(full, out);
    } else if (/\.(ts|tsx)$/.test(name) && !/\.test\./.test(name)) out.push(full);
  }
  return out;
}

describe('paquete principal sin PlayCanvas', () => {
  it('fuera de src/engine nadie importa PlayCanvas', () => {
    const offenders = mainBundleFiles().filter((f) => /from ['"](playcanvas|@playcanvas\/react)/.test(readFileSync(f, 'utf8')));
    expect(offenders).toEqual([]);
  });

  it('el juego no importa supabase-js: usa el cliente ligero (sin tiempo real ni almacenamiento)', () => {
    const offenders = mainBundleFiles().filter((f) => /from ['"]@supabase\/supabase-js['"]/.test(readFileSync(f, 'utf8')));
    expect(offenders).toEqual([]);
  });

  it('el cargador de entrada solo toca el motor con importaciones dinámicas', () => {
    const src = read('ui/WorldLoader.tsx');
    const staticEngine = src.split('\n').filter((l) => /^import .* from '@\/engine\//.test(l) && !l.includes('/models/timeouts'));
    expect(staticEngine).toEqual([]);
    expect(src).toContain("import('@/engine/models/loader')");
  });

  it('App solo carga la escena 3D bajo demanda', () => {
    expect(read('ui/App.tsx')).toMatch(/lazy\(\(\)\s*=>\s*import\('@\/engine\/GameScene'\)/);
  });
});
