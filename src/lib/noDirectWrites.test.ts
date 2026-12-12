import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * El jugador no puede escribir directamente en las tablas de partida (la base de datos solo se lo permite
 * a través de funciones del servidor que validan cada cambio). Si el código del juego lo intentara, fallaría
 * en silencio o, peor, haría pensar que algo se guardó. Esta prueba lo impide.
 */
const SRC = join(process.cwd(), 'src');
const GAME_TABLES = ['saves', 'party_members', 'save_items', 'battle_tickets', 'save_duels'];
/** La capa de datos del panel de administración sí escribe (con su cliente y su cabecera), y recruitToParty es suya. */
const ALLOWED = new Set(['data/adminSaves.ts', 'data/battleData.ts']);

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? files(p) : /\.(ts|tsx)$/.test(name) && !/\.test\.tsx?$/.test(name) ? [p] : [];
  });
}

describe('el juego no escribe directamente en las tablas de partida', () => {
  const sources = files(SRC).map((p) => ({ path: relative(SRC, p).split(sep).join('/'), text: readFileSync(p, 'utf8') }));

  it.each(GAME_TABLES)('ninguna escritura sobre %s fuera de la capa del panel', (table) => {
    const writes = sources
      .filter((f) => !ALLOWED.has(f.path))
      .filter((f) => new RegExp(`from\\('${table}'\\)[\\s\\S]{0,80}?\\.(insert|update|upsert|delete)\\(`).test(f.text))
      .map((f) => f.path);
    expect(writes).toEqual([]);
  });

  it('recruitToParty solo se usa desde el panel de administración', () => {
    const users = sources.filter((f) => /\brecruitToParty\(/.test(f.text) && f.path !== 'data/battleData.ts').map((f) => f.path);
    expect(users).toEqual(['data/adminSaves.ts']);
  });
});
