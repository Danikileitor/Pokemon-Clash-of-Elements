import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as ch2 from './chapter2';
import * as ch3 from './chapter3';
import * as ch4 from './chapter4';
import * as ch5 from './chapter5';
import * as ch6 from './chapter6';
import * as ch7 from './chapter7';
import * as ch8 from './chapter8';
import * as ch9 from './chapter9';
import * as ch10 from './chapter10';
import * as ch11 from './chapter11';
import type { Script } from './types';

const npcs = readFileSync('src/world/npcs.ts', 'utf8');
const all: Record<string, unknown> = { ...ch2, ...ch3, ...ch4, ...ch5, ...ch6, ...ch7, ...ch8, ...ch9, ...ch10, ...ch11 };

/** Todos los duelos que lanza el juego: `{ id: 'x', onWin: A, onLose: B, retry: C }`. */
const duels = [...npcs.matchAll(/\{\s*id:\s*'([a-z0-9_]+)',\s*onWin:\s*([A-Z0-9_]+),\s*onLose:\s*([A-Z0-9_]+)(?:,\s*retry:\s*([A-Z0-9_]+))?/g)].map((m) => ({
  id: m[1]!,
  win: m[2]!,
  lose: m[3]!,
  retry: m[4],
}));

describe('perder un duelo no hace avanzar la historia', () => {
  it('encuentra todos los duelos del juego', () => {
    expect(duels.length).toBeGreaterThanOrEqual(15);
  });

  for (const d of duels) {
    it(`${d.id}: al perder no marca banderas ni da Brasas, y se puede reintentar`, () => {
      const lose = all[d.lose] as Script | undefined;
      expect(lose, `falta el guion ${d.lose}`).toBeDefined();
      expect(lose!.length).toBeGreaterThan(0);
      // Solo diálogo: ninguna bandera ni Brasa (eso solo ocurre al ganar)
      expect(lose!.filter((s) => s.kind !== 'say').map((s) => s.kind)).toEqual([]);
      // Hay un texto de reintento para volver a hablarle sin repetir la presentación
      expect(d.retry, `el duelo ${d.id} necesita retry`).toBeDefined();
      const retry = all[d.retry!] as Script | undefined;
      expect(retry).toBeDefined();
      expect(retry!.filter((s) => s.kind !== 'say')).toEqual([]);
      // Ganar sí avanza: el guion de victoria marca al menos una bandera
      const win = all[d.win] as Script;
      expect(win.some((s) => s.kind === 'flag')).toBe(true);
    });
  }

  it('ningún duelo avanza con la derrota: ni onLose ni retry contienen `flag(` ni `ember(`', () => {
    const src = ['chapter2', 'chapter3', 'chapter4', 'chapter5', 'chapter6', 'chapter7', 'chapter8', 'chapter9', 'chapter10', 'chapter11']
      .map((c) => readFileSync(`src/story/${c}.ts`, 'utf8'))
      .join('\n');
    for (const d of duels) {
      for (const name of [d.lose, d.retry!]) {
        const m = new RegExp(`export const ${name}: Script = \\[\\n([\\s\\S]*?)\\n\\];`).exec(src);
        expect(m, name).not.toBeNull();
        expect(m![1], name).not.toMatch(/\bflag\(|\bember\(/);
      }
    }
  });
});
