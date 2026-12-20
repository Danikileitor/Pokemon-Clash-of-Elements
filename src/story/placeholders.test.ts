import { describe, expect, it } from 'vitest';
import * as ch1 from './chapter1';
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
import * as ch12 from './chapter12';
import * as credits from './credits';
import * as postgame from './postgame';
import * as trust from './trust';

/** Recorre cualquier valor y devuelve todas las cadenas que contiene. */
function strings(value: unknown, out: string[] = []): string[] {
  if (typeof value === 'string') out.push(value);
  else if (Array.isArray(value)) value.forEach((v) => strings(v, out));
  else if (value && typeof value === 'object') Object.values(value).forEach((v) => strings(v, out));
  return out;
}

describe('textos de la historia', () => {
  it('el único marcador que se sustituye es {hero}: cualquier otro se vería tal cual en pantalla', () => {
    const all = { ...ch1, ...ch2, ...ch3, ...ch4, ...ch5, ...ch6, ...ch7, ...ch8, ...ch9, ...ch10, ...ch11, ...ch12, ...credits, ...postgame, ...trust };
    const bad: string[] = [];
    for (const [name, script] of Object.entries(all)) {
      for (const s of strings(script)) {
        for (const m of s.matchAll(/\{[^}]*\}/g)) if (m[0] !== '{hero}') bad.push(`${name}: ${m[0]}`);
      }
    }
    expect(bad).toEqual([]);
  });
});
