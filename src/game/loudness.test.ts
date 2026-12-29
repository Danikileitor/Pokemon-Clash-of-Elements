import { describe, expect, it } from 'vitest';
import { SILENCE_LUFS, gainToTarget, kFilters, loudness, peakDb } from '@/game/loudness';

const sine = (hz: number, amp: number, seconds: number, sr: number) =>
  Float32Array.from({ length: Math.round(seconds * sr) }, (_, i) => amp * Math.sin((2 * Math.PI * hz * i) / sr));

describe('sonoridad (LUFS)', () => {
  it('una senoide de 997 Hz a fondo de escala mide −3,01 LUFS, como fija la norma', () => {
    expect(loudness([sine(997, 1, 3, 48000)], 48000)).toBeCloseTo(-3.01, 1);
    expect(loudness([sine(997, 1, 3, 44100)], 44100)).toBeCloseTo(-3.01, 1);
  });
  it('bajar la amplitud a la mitad baja la sonoridad 6 dB', () => {
    const full = loudness([sine(997, 1, 3, 48000)], 48000);
    expect(loudness([sine(997, 0.5, 3, 48000)], 48000)).toBeCloseTo(full - 6.02, 1);
  });
  it('dos canales iguales suman 3 dB respecto a uno', () => {
    const one = loudness([sine(997, 0.3, 3, 48000)], 48000);
    const s = sine(997, 0.3, 3, 48000);
    expect(loudness([s, s], 48000)).toBeCloseTo(one + 3.01, 1);
  });
  it('los graves pesan menos que los medios, y los agudos algo más (filtro «K»)', () => {
    const at = (hz: number) => loudness([sine(hz, 0.5, 3, 48000)], 48000);
    expect(at(40)).toBeLessThan(at(997) - 3);
    expect(at(8000)).toBeGreaterThan(at(997));
  });
  it('el silencio entre sonidos no cuenta (puerta): lo mismo con o sin pausas', () => {
    const sr = 48000;
    const tone = sine(997, 0.4, 6, sr); // lo bastante largo para que los bloques que cruzan el silencio pesen poco
    const gap = new Float32Array(sr * 3);
    const withGaps = new Float32Array(tone.length * 3 + gap.length * 2);
    withGaps.set(tone, 0);
    withGaps.set(tone, tone.length + gap.length);
    withGaps.set(tone, 2 * (tone.length + gap.length));
    expect(loudness([withGaps], sr)).toBeCloseTo(loudness([tone], sr), 0);
  });
  it('un sonido más corto que un bloque se mide entero', () => {
    const v = loudness([sine(997, 0.5, 0.2, 48000)], 48000, 0.4);
    expect(v).toBeCloseTo(loudness([sine(997, 0.5, 3, 48000)], 48000), 0);
  });
  it('el silencio total y la señal vacía dan «silencio»', () => {
    expect(loudness([new Float32Array(48000)], 48000)).toBe(SILENCE_LUFS);
    expect(loudness([], 48000)).toBe(SILENCE_LUFS);
    expect(loudness([new Float32Array(0)], 48000)).toBe(SILENCE_LUFS);
  });
  it('los filtros son estables para las frecuencias de muestreo habituales', () => {
    for (const sr of [22050, 32000, 44100, 48000, 96000]) {
      const [shelf, hp] = kFilters(sr);
      for (const f of [shelf, hp]) {
        expect(Math.abs(f.a[2])).toBeLessThan(1);
        expect(Math.abs(f.a[1])).toBeLessThan(1 + f.a[2]);
      }
    }
  });
});

describe('pico y ganancia', () => {
  it('el pico se da en dBFS', () => {
    expect(peakDb([sine(440, 0.5, 1, 48000)])).toBeCloseTo(-6.02, 1);
    expect(peakDb([new Float32Array(10)])).toBe(-Infinity);
  });
  it('la ganancia lleva el sonido al objetivo', () => {
    expect(gainToTarget(-20, -10, -16)).toBeCloseTo(10 ** (4 / 20), 5);
    expect(gainToTarget(-10, -3, -16)).toBeCloseTo(10 ** (-6 / 20), 5);
  });
  it('no deja que el pico pase del techo', () => {
    const g = gainToTarget(-30, -6, -16, -1);
    expect(-6 + 20 * Math.log10(g)).toBeCloseTo(-1, 5);
  });
  it('sin medida válida no toca el volumen', () => {
    expect(gainToTarget(SILENCE_LUFS, -3, -16)).toBe(1);
    expect(gainToTarget(-Infinity, -3, -16)).toBe(1);
  });
});
