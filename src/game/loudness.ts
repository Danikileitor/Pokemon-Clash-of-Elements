/**
 * Sonoridad percibida de un sonido (ITU-R BS.1770 / EBU R128): filtro «K» (realza los agudos y recorta los graves, como
 * oye el oído), energía media por bloques y puerta que descarta el silencio. Devuelve LUFS: cuanto más alto, más fuerte
 * suena. Se usa para igualar la música, los efectos y los gritos, que tienen niveles muy distintos.
 * Lógica pura (sin audio ni navegador), así que sirve igual en el juego que en las herramientas de medida.
 */

interface Biquad {
  b: [number, number, number];
  a: [number, number, number];
}

/** Los dos filtros «K» para una frecuencia de muestreo (fórmulas de libebur128). */
export function kFilters(sampleRate: number): [Biquad, Biquad] {
  const f1 = 1681.974450955533;
  const g1 = 3.999843853973347;
  const q1 = 0.7071752369554196;
  const k1 = Math.tan((Math.PI * f1) / sampleRate);
  const vh = 10 ** (g1 / 20);
  const vb = vh ** 0.4996667741545416;
  const a01 = 1 + k1 / q1 + k1 * k1;
  const shelf: Biquad = {
    b: [(vh + (vb * k1) / q1 + k1 * k1) / a01, (2 * (k1 * k1 - vh)) / a01, (vh - (vb * k1) / q1 + k1 * k1) / a01],
    a: [1, (2 * (k1 * k1 - 1)) / a01, (1 - k1 / q1 + k1 * k1) / a01],
  };
  const f2 = 38.13547087602444;
  const q2 = 0.5003270373238773;
  const k2 = Math.tan((Math.PI * f2) / sampleRate);
  const a02 = 1 + k2 / q2 + k2 * k2;
  const highpass: Biquad = { b: [1, -2, 1], a: [1, (2 * (k2 * k2 - 1)) / a02, (1 - k2 / q2 + k2 * k2) / a02] };
  return [shelf, highpass];
}

function runBiquad(x: Float32Array | Float64Array, f: Biquad): Float64Array {
  const y = new Float64Array(x.length);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) {
    const v = f.b[0] * x[i] + f.b[1] * x1 + f.b[2] * x2 - f.a[1] * y1 - f.a[2] * y2;
    x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v;
  }
  return y;
}

/** La señal con el filtro «K» aplicado. */
export function kWeighted(x: Float32Array | Float64Array, sampleRate: number): Float64Array {
  const [shelf, hp] = kFilters(sampleRate);
  return runBiquad(runBiquad(x, shelf), hp);
}

const lufs = (meanSquare: number): number => (meanSquare > 0 ? -0.691 + 10 * Math.log10(meanSquare) : -Infinity);

export const SILENCE_LUFS = -70;

/**
 * Sonoridad integrada, en LUFS, de uno o varios canales. `blockSeconds` es la duración de cada bloque de medida (0,4 s en
 * la norma, que es lo bueno para música; para sonidos cortos, 0,1 s mide solo lo que suena). Los bloques se solapan un
 * 75 %; si el sonido es más corto que un bloque, se mide entero. Devuelve `SILENCE_LUFS` si no hay nada que medir.
 */
export function loudness(channels: (Float32Array | Float64Array)[], sampleRate: number, blockSeconds = 0.4): number {
  if (channels.length === 0 || channels[0].length === 0) return SILENCE_LUFS;
  const weighted = channels.map((c) => kWeighted(c, sampleRate));
  const n = weighted[0].length;
  const size = Math.max(1, Math.min(n, Math.round(blockSeconds * sampleRate)));
  const hop = Math.max(1, Math.round(size / 4));
  // Energía acumulada para sacar la media de cualquier bloque sin recorrerlo.
  const prefix = weighted.map((w) => {
    const p = new Float64Array(n + 1);
    for (let i = 0; i < n; i++) p[i + 1] = p[i] + w[i] * w[i];
    return p;
  });
  const energies: number[] = [];
  for (let start = 0; start + size <= n; start += hop) {
    let sum = 0;
    for (const p of prefix) sum += (p[start + size] - p[start]) / size;
    energies.push(sum);
  }
  if (energies.length === 0) return SILENCE_LUFS;
  const audible = energies.filter((e) => lufs(e) > SILENCE_LUFS);
  if (audible.length === 0) return SILENCE_LUFS;
  const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
  const relative = lufs(mean(audible)) - 10;
  const kept = audible.filter((e) => lufs(e) > relative);
  return lufs(mean(kept.length ? kept : audible));
}

/** El pico más alto de la señal (valor absoluto, 0 a 1 o más si se pasa), en dBFS. */
export function peakDb(channels: (Float32Array | Float64Array)[]): number {
  let m = 0;
  for (const c of channels) for (let i = 0; i < c.length; i++) m = Math.max(m, Math.abs(c[i]));
  return m > 0 ? 20 * Math.log10(m) : -Infinity;
}

/** Ganancia lineal que lleva un sonido de `measured` LUFS a `target`, sin dejar que su pico pase de `ceilingDb`. */
export function gainToTarget(measured: number, peak: number, target: number, ceilingDb = -1): number {
  if (!Number.isFinite(measured) || measured <= SILENCE_LUFS) return 1;
  let db = target - measured;
  if (Number.isFinite(peak) && peak + db > ceilingDb) db = ceilingDb - peak;
  return 10 ** (db / 20);
}
