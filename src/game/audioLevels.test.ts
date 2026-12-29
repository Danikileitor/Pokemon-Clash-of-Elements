import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CEILING_DB, CRY_CEILING_DB, SFX_TRIM_DB, TARGET_LUFS, cryScale, musicScale, sfxScale } from '@/game/audioLevels';
import { MUSIC_LEVELS, SFX_LEVELS } from '@/game/audioLevels.data';
import { CAST_TYPES, CUES, castKey, cueKey, hitKey } from '@/game/sfx';
import { allTracks, trackFile } from '@/game/musicCatalog';

const dbOf = (g: number) => 20 * Math.log10(g);

describe('música: cada pista se baja al nivel común', () => {
  it('cada pista que puede sonar tiene su nivel medido (si falta: `npm run audio:levels`)', () => {
    for (const id of allTracks()) expect(MUSIC_LEVELS[id], id).toBeDefined();
  });
  it('y su archivo existe (la tabla no se queda con pistas borradas)', () => {
    for (const id of Object.keys(MUSIC_LEVELS)) expect(existsSync(`public/${trackFile(id)}`), id).toBe(true);
  });
  it('la escala nunca pasa de 1 y deja cada pista en el nivel común o por debajo', () => {
    for (const [id, [lufs]] of Object.entries(MUSIC_LEVELS)) {
      const s = musicScale(id);
      expect(s, id).toBeLessThanOrEqual(1);
      expect(s, id).toBeGreaterThan(0.25);
      expect(lufs + dbOf(s), id).toBeLessThanOrEqual(TARGET_LUFS + 0.01);
    }
  });
  it('una pista más fuerte que el nivel común se baja justo a él', () => {
    const [id, [lufs]] = Object.entries(MUSIC_LEVELS).find(([, [l]]) => l > TARGET_LUFS + 1)!;
    expect(lufs + dbOf(musicScale(id))).toBeCloseTo(TARGET_LUFS, 1);
  });
  it('una pista sin medir no cambia', () => {
    expect(musicScale('no-existe')).toBe(1);
  });
});

describe('efectos de sonido: cada uno se lleva al nivel común', () => {
  const keys = [
    'cast:physical',
    ...CAST_TYPES.map((t) => castKey(t, 'special')),
    ...[0.5, 1, 2].flatMap((e) => [false, true].map((c) => hitKey(e, c))),
    ...CUES.map(cueKey),
  ];
  it('cada sonido tiene su nivel medido (si falta: `node tools/audio/measure-sfx.cjs` y `npm run audio:levels`)', () => {
    for (const k of keys) expect(SFX_LEVELS[k], k).toBeDefined();
    expect(Object.keys(SFX_LEVELS).sort()).toEqual([...new Set(keys)].sort());
  });
  it('las claves se forman como espera la tabla', () => {
    expect(castKey('fire', 'physical')).toBe('cast:physical');
    expect(castKey('fire', 'special')).toBe('cast:fire');
    expect(castKey('fire', 'status')).toBe('cast:fire');
    expect(hitKey(0.25, false)).toBe('hit:resisted');
    expect(hitKey(1, true)).toBe('hit:normal:crit');
    expect(hitKey(4, true)).toBe('hit:super:crit');
  });
  it('tras igualar, ningún pico pasa del techo (que luego recorta el limitador)', () => {
    for (const [k, [, peak]] of Object.entries(SFX_LEVELS)) expect(peak + dbOf(sfxScale(k)), k).toBeLessThanOrEqual(CEILING_DB + 0.01);
  });
  it('casi todos llegan al nivel común; los pocos que se quedan cortos lo hacen por el pico, y por poco', () => {
    const short: string[] = [];
    for (const [k, [lufs]] of Object.entries(SFX_LEVELS)) {
      const reached = lufs + dbOf(sfxScale(k));
      const wanted = TARGET_LUFS + (SFX_TRIM_DB[k] ?? 0);
      expect(reached, k).toBeLessThanOrEqual(wanted + 0.01);
      if (reached < wanted - 0.5) short.push(`${k} (${(wanted - reached).toFixed(1)} dB)`);
      expect(wanted - reached, k).toBeLessThan(3);
    }
    expect(short.length, short.join(', ')).toBeLessThanOrEqual(4);
  });
  it('la diferencia que había entre los efectos más bajos y más altos se reduce a casi nada', () => {
    const before = Object.values(SFX_LEVELS).map(([l]) => l).filter((l) => l > -40);
    const after = Object.entries(SFX_LEVELS)
      .filter(([k]) => !(k in SFX_TRIM_DB))
      .map(([k, [l]]) => l + dbOf(sfxScale(k)));
    const spread = (xs: number[]) => Math.max(...xs) - Math.min(...xs);
    expect(spread(before)).toBeGreaterThan(20);
    expect(spread(after)).toBeLessThan(4);
  });
  it('los avisos de fondo (el blip del texto) suenan más bajos que el resto a propósito', () => {
    const [lufs] = SFX_LEVELS['cue:blip'];
    expect(lufs + dbOf(sfxScale('cue:blip'))).toBeCloseTo(TARGET_LUFS - 12, 1);
  });
  it('un sonido sin medir no cambia', () => {
    expect(sfxScale('cue:no-existe')).toBe(1);
  });
});

describe('gritos: se miden al cargarlos y se llevan al nivel común', () => {
  it('uno muy fuerte se baja', () => {
    expect(cryScale(-8, -2)).toBeCloseTo(10 ** (-8 / 20), 5);
  });
  it('uno muy bajo se sube, sin pasar del pico máximo', () => {
    const g = cryScale(-26, -12);
    expect(-12 + dbOf(g)).toBeLessThanOrEqual(CRY_CEILING_DB + 0.01);
    expect(g).toBeGreaterThan(1);
  });
  it('uno silencioso o sin medir no cambia', () => {
    expect(cryScale(-70, -90)).toBe(1);
    expect(cryScale(-Infinity, -Infinity)).toBe(1);
  });
});
