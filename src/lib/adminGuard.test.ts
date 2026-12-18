import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * El cliente de administrador (`adminDb`) da acceso a las partidas de TODOS los jugadores. Si el juego lo usara,
 * un administrador abriría partidas ajenas al jugar. Estas pruebas impiden que vuelva a pasar por descuido.
 */
const SRC = join(process.cwd(), 'src');

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? files(p) : /\.(ts|tsx)$/.test(name) && !/\.test\.tsx?$/.test(name) ? [p] : [];
  });
}
const rel = (p: string) => relative(SRC, p).split(sep).join('/');
const all = files(SRC).map((p) => ({ path: rel(p), text: readFileSync(p, 'utf8') }));

/** Los únicos sitios donde puede aparecer el cliente de administrador. */
const ADMIN_CLIENT_ALLOWED = new Set(['lib/supabase.ts', 'data/adminSaves.ts', 'data/adminMetrics.ts']);

describe('el cliente de administrador solo se usa en el panel', () => {
  it('adminDb solo aparece donde se define y en la capa de datos del panel', () => {
    const users = all.filter((f) => /\badminDb\b/.test(f.text)).map((f) => f.path);
    expect(users.filter((p) => !ADMIN_CLIENT_ALLOWED.has(p))).toEqual([]);
  });

  it('la capa de datos de administración solo la importa el panel', () => {
    const importers = all
      .filter((f) => /from '@\/data\/adminSaves'/.test(f.text))
      .map((f) => f.path)
      .filter((p) => !p.startsWith('ui/admin/') && p !== 'data/adminSaves.ts');
    expect(importers).toEqual([]);
  });

  it('la capa de datos de métricas solo la importa el panel', () => {
    const importers = all
      .filter((f) => /from '@\/data\/adminMetrics'/.test(f.text))
      .map((f) => f.path)
      .filter((p) => !p.startsWith('ui/admin/') && p !== 'data/adminMetrics.ts');
    expect(importers).toEqual([]);
  });

  it('el código de administración no usa el cliente normal para tocar partidas de otros', () => {
    const text = all.find((f) => f.path === 'data/adminSaves.ts')!.text;
    expect(text).not.toMatch(/from '@\/lib\/supabase'[^;]*\bsupabase\b/);
    expect(text).toMatch(/import \{ adminDb \} from '@\/lib\/supabase'/);
  });

  it('la capa de datos de métricas usa solo el cliente de administrador', () => {
    const text = all.find((f) => f.path === 'data/adminMetrics.ts')!.text;
    expect(text).not.toMatch(/from '@\/lib\/supabase'[^;]*\bsupabase\b/);
    expect(text).toMatch(/import \{ adminDb \} from '@\/lib\/supabase'/);
  });

  it('el cliente de administrador envía la cabecera que activa los permisos del panel', () => {
    const text = all.find((f) => f.path === 'lib/supabase.ts')!.text;
    expect(text).toContain("'x-admin-panel': '1'");
  });
});
