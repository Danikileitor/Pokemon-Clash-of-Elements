import { describe, expect, it } from 'vitest';
import { BIOME_LOOKS, CLASSIC_LOOK, SHADOW_DISTANCE, ZONE_BIOME, lookFor, shadowResolution, type Biome } from '@/world/look';
import { ZONES } from '@/world/zones';

const HEX = /^#[0-9a-f]{6}$/i;
const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const biomes = Object.keys(BIOME_LOOKS) as Biome[];

describe('ambientes por zona', () => {
  it('cada zona tiene su bioma y cada bioma su ambiente', () => {
    expect(Object.keys(ZONE_BIOME).sort()).toEqual(Object.keys(ZONES).sort());
    for (const id of Object.keys(ZONES) as (keyof typeof ZONES)[]) expect(biomes, id).toContain(ZONE_BIOME[id]);
    for (const b of biomes) expect(Object.values(ZONE_BIOME), b).toContain(b);
  });

  it('los valores son razonables: colores válidos, luz entre 0 y 1,5 y sol por encima del horizonte', () => {
    for (const [b, look] of Object.entries(BIOME_LOOKS)) {
      expect(look.sky, b).toMatch(HEX);
      expect(look.sun.color, b).toMatch(HEX);
      for (const c of look.ambient) expect(c >= 0 && c <= 1, b).toBe(true);
      expect(look.sun.intensity, b).toBeGreaterThan(0.5);
      expect(look.sun.intensity, b).toBeLessThanOrEqual(1.5);
      expect(look.sun.pitch, b).toBeGreaterThan(20);
      expect(look.sun.pitch, b).toBeLessThan(75);
    }
  });

  it('la niebla no toca la zona de juego y se funde con el cielo', () => {
    for (const [b, look] of Object.entries(BIOME_LOOKS)) {
      expect(look.fog, b).not.toBeNull();
      const fog = look.fog!;
      expect(fog.color, b).toMatch(HEX);
      expect(fog.start, b).toBeGreaterThanOrEqual(12);
      expect(fog.end, b).toBeGreaterThan(fog.start + 20);
      const [a, c] = [channels(fog.color), channels(look.sky)];
      for (let i = 0; i < 3; i++) expect(Math.abs(a[i] - c[i]), `${b} canal ${i}`).toBeLessThanOrEqual(0.14);
    }
  });

  it('con el dibujo mejorado cada zona tiene su ambiente con sombras; con el clásico, el de siempre', () => {
    for (const id of Object.keys(ZONES) as (keyof typeof ZONES)[]) {
      expect(lookFor(id, 'enhanced')).toBe(BIOME_LOOKS[ZONE_BIOME[id]]);
      expect(lookFor(id, 'enhanced').shadows, id).toBe(true);
      expect(lookFor(id, 'classic'), id).toBe(CLASSIC_LOOK);
    }
  });

  it('el ambiente clásico es exactamente el que tenía el juego: sin niebla ni sombras', () => {
    expect(CLASSIC_LOOK).toEqual({
      sky: '#9fd3f0',
      ambient: [0.45, 0.47, 0.55],
      sun: { color: '#ffffff', intensity: 1.1, pitch: 50, yaw: 30 },
      fog: null,
      shadows: false,
    });
  });

  it('los biomes se distinguen: no hay dos cielos iguales', () => {
    expect(new Set(biomes.map((b) => BIOME_LOOKS[b].sky)).size).toBe(biomes.length);
  });

  it('las sombras son más ligeras en móvil y llegan lo bastante lejos', () => {
    expect(shadowResolution(true)).toBeLessThan(shadowResolution(false));
    expect(SHADOW_DISTANCE).toBeGreaterThanOrEqual(30);
  });
});
