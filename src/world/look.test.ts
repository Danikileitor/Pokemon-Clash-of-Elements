import { describe, expect, it } from 'vitest';
import { BIOME_LOOKS, CLASSIC_LOOK, SHADOW_DISTANCE, ZONE_BIOME, atmosphereDrifted, lookFor, shadowResolution, type Biome } from '@/world/look';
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

describe('el ambiente no se deshace al volver a dibujar la escena (#208)', () => {
  const ids = Object.keys(ZONES) as (keyof typeof ZONES)[];
  const exact = (id: keyof typeof ZONES) => {
    const look = lookFor(id, 'enhanced');
    return { look, read: { shadows: look.shadows, sunIntensity: look.sun.intensity, sky: look.sky } };
  };
  it('con el ambiente puesto no hay desvío, en ninguna zona', () => {
    for (const id of ids) {
      const { look, read } = exact(id);
      expect(atmosphereDrifted(read, look, look.shadows), id).toBe(false);
    }
  });
  it('los valores por defecto de la cámara y el sol (los que React reaplica) cuentan como desvío', () => {
    for (const id of ids) {
      const { look } = exact(id);
      if (!look.shadows) continue;
      const defaults = { shadows: false, sunIntensity: 1.1, sky: '#9fd3f0' };
      expect(atmosphereDrifted(defaults, look, look.shadows), id).toBe(true);
    }
  });
  it('cada pieza por separado es un desvío: sombras, intensidad del sol y cielo', () => {
    const { look, read } = exact('meadow');
    expect(atmosphereDrifted({ ...read, shadows: !read.shadows }, look, look.shadows)).toBe(true);
    expect(atmosphereDrifted({ ...read, sunIntensity: read.sunIntensity + 0.2 }, look, look.shadows)).toBe(true);
    expect(atmosphereDrifted({ ...read, sky: '#000000' }, look, look.shadows)).toBe(true);
  });
  it('si el jugador apaga las sombras, sin sombras es lo esperado y con sombras es el desvío', () => {
    const { look, read } = exact('meadow');
    expect(atmosphereDrifted({ ...read, shadows: false }, look, false)).toBe(false);
    expect(atmosphereDrifted({ ...read, shadows: true }, look, false)).toBe(true);
  });
  it('el color del cielo se compara sin importar mayúsculas', () => {
    const { look, read } = exact('meadow');
    expect(atmosphereDrifted({ ...read, sky: read.sky.toUpperCase() }, look, look.shadows)).toBe(false);
  });
});

