import { audioContext, outputBus } from '@/game/audioContext';
import { sfxScale } from '@/game/audioLevels';
import { sfxGain, useMusic } from '@/game/music';

/**
 * Efectos de sonido de los combates, sintetizados con Web Audio (sin archivos): cada tipo de ataque tiene
 * su timbre y los golpes, estados y mejoras los suyos. Siguen el volumen general, el de efectos y el silencio del botón de volumen.
 */

type Rng = () => number;

let noiseBuffer: AudioBuffer | null = null;

/** Ruido blanco de 1 s (se reutiliza para todos los sonidos). */
function noise(c: BaseAudioContext): AudioBuffer {
  if (noiseBuffer && noiseBuffer.sampleRate === c.sampleRate) return noiseBuffer;
  const buf = c.createBuffer(1, c.sampleRate, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  noiseBuffer = buf;
  return buf;
}

interface Out {
  c: BaseAudioContext;
  dest: AudioNode;
  t: number;
}

/** Nota con envolvente rápida y barrido de frecuencia. */
function tone(o: Out, wave: OscillatorType, from: number, to: number, dur: number, gain: number, delay = 0, vibrato = 0) {
  const osc = o.c.createOscillator();
  const g = o.c.createGain();
  const t0 = o.t + delay;
  osc.type = wave;
  osc.frequency.setValueAtTime(from, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + Math.min(0.015, dur / 4));
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  if (vibrato > 0) {
    const lfo = o.c.createOscillator();
    const lg = o.c.createGain();
    lfo.frequency.value = 9;
    lg.gain.value = vibrato;
    lfo.connect(lg).connect(osc.frequency);
    lfo.start(t0);
    lfo.stop(t0 + dur);
  }
  osc.connect(g).connect(o.dest);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

/** Ruido filtrado con barrido de frecuencia (soplidos, chasquidos, estruendos). */
function hiss(o: Out, kind: BiquadFilterType, from: number, to: number, dur: number, gain: number, delay = 0, q = 1) {
  const src = o.c.createBufferSource();
  src.buffer = noise(o.c);
  const f = o.c.createBiquadFilter();
  const g = o.c.createGain();
  const t0 = o.t + delay;
  f.type = kind;
  f.Q.value = q;
  f.frequency.setValueAtTime(from, t0);
  f.frequency.exponentialRampToValueAtTime(Math.max(20, to), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + Math.min(0.03, dur / 3));
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(f).connect(g).connect(o.dest);
  src.start(t0, Math.random() * 0.5);
  src.stop(t0 + dur + 0.02);
}

// ---------- Lanzamiento de un ataque, según su tipo ----------

export function castSound(o: Out, type: string, category: string, rng: Rng = Math.random): void {
  if (category === 'physical') {
    hiss(o, 'bandpass', 500, 2400, 0.16, 0.8, 0, 1.2); // embestida
    return;
  }
  switch (type) {
    case 'fire':
      hiss(o, 'bandpass', 350, 1800, 0.5, 0.9, 0, 0.8);
      hiss(o, 'lowpass', 900, 300, 0.5, 0.3);
      break;
    case 'water':
      for (let i = 0; i < 6; i++) tone(o, 'sine', 500 + rng() * 500, 1400 + rng() * 600, 0.1, 0.22, i * 0.06);
      hiss(o, 'lowpass', 1800, 500, 0.4, 0.22);
      break;
    case 'electric':
      for (let i = 0; i < 7; i++) tone(o, 'sawtooth', 300 + rng() * 1800, 200 + rng() * 1500, 0.05, 0.22, i * 0.045);
      hiss(o, 'highpass', 3000, 5000, 0.3, 0.18);
      break;
    case 'grass':
      hiss(o, 'highpass', 2500, 6000, 0.35, 0.35, 0, 0.7);
      tone(o, 'triangle', 500, 900, 0.2, 0.12, 0.05);
      break;
    case 'ice':
      [2400, 3200, 4100].forEach((f, i) => tone(o, 'sine', f, f * 0.98, 0.5, 0.18, i * 0.07));
      hiss(o, 'highpass', 5000, 8000, 0.25, 0.12);
      break;
    case 'poison':
      tone(o, 'sine', 220, 150, 0.5, 0.3, 0, 25);
      for (let i = 0; i < 4; i++) tone(o, 'sine', 300 + rng() * 200, 700, 0.08, 0.15, 0.08 * i);
      break;
    case 'ground':
    case 'rock':
      hiss(o, 'lowpass', 400, 80, 0.6, 0.7, 0, 0.7);
      tone(o, 'sine', 90, 40, 0.5, 0.5);
      break;
    case 'flying':
      hiss(o, 'bandpass', 600, 3000, 0.4, 1, 0, 2);
      break;
    case 'psychic':
      tone(o, 'sine', 400, 1200, 0.55, 0.25, 0, 30);
      tone(o, 'sine', 600, 1800, 0.55, 0.15, 0.1, 20);
      break;
    case 'bug':
      for (let i = 0; i < 6; i++) tone(o, 'square', 1800 + rng() * 800, 2400, 0.04, 0.2, i * 0.05);
      break;
    case 'ghost':
      tone(o, 'sine', 500, 180, 0.7, 0.3, 0, 14);
      hiss(o, 'bandpass', 1200, 300, 0.7, 0.15, 0, 3);
      break;
    case 'dragon':
      tone(o, 'sawtooth', 260, 70, 0.6, 0.35);
      hiss(o, 'lowpass', 1200, 200, 0.6, 0.35);
      break;
    case 'dark':
      tone(o, 'sawtooth', 160, 60, 0.55, 0.3);
      hiss(o, 'lowpass', 700, 150, 0.55, 0.25);
      break;
    case 'steel':
      [900, 1430, 2250].forEach((f) => tone(o, 'square', f, f * 0.995, 0.35, 0.1));
      hiss(o, 'highpass', 4000, 7000, 0.1, 0.25);
      break;
    case 'fairy':
      [880, 1175, 1568, 2093].forEach((f, i) => tone(o, 'triangle', f, f, 0.3, 0.16, i * 0.07));
      break;
    case 'fighting':
    case 'normal':
    default:
      hiss(o, 'bandpass', 800, 2800, 0.22, 0.9, 0, 1.2);
      tone(o, 'triangle', 300, 600, 0.18, 0.15);
  }
}

// ---------- Golpe recibido ----------

export function hitSound(o: Out, effectiveness: number, crit: boolean): void {
  const power = effectiveness > 1 ? 1.35 : effectiveness < 1 ? 0.55 : 1;
  tone(o, 'sine', 170 * (effectiveness < 1 ? 1.3 : 1), 45, 0.22, 0.65 * power);
  hiss(o, 'lowpass', 2500, 300, 0.18, 0.6 * power);
  if (effectiveness > 1) {
    hiss(o, 'highpass', 3500, 6000, 0.14, 0.3, 0.02);
    tone(o, 'square', 1200, 800, 0.1, 0.12, 0.03);
  }
  if (crit) {
    hiss(o, 'highpass', 4000, 9000, 0.18, 0.5);
    tone(o, 'sawtooth', 900, 200, 0.18, 0.2);
  }
}

// ---------- Otros sucesos ----------

export type Cue =
  | 'blip' | 'miss' | 'ailment' | 'statUp' | 'statDown' | 'heal' | 'cured' | 'item' | 'burnTick' | 'confused' | 'revive'
  | 'weatherSun' | 'weatherRain' | 'weatherSand' | 'weatherHail' | 'weatherSnow' | 'ember' | 'chest' | 'switch' | 'puzzleSolved' | 'puzzleWrong' | 'aid';

const CUE_SET: Record<Cue, true> = {
  blip: true, miss: true, ailment: true, statUp: true, statDown: true, heal: true, cured: true, item: true, burnTick: true,
  confused: true, revive: true, weatherSun: true, weatherRain: true, weatherSand: true, weatherHail: true, weatherSnow: true,
  ember: true, chest: true, switch: true, puzzleSolved: true, puzzleWrong: true, aid: true,
};
/** Todos los avisos sonoros (la lista se comprueba entera con el tipo `Cue`). */
export const CUES = Object.keys(CUE_SET) as Cue[];
/** Los tipos de ataque con sonido propio al lanzarse (los físicos suenan igual con todos). */
export const CAST_TYPES = [
  'fire', 'water', 'electric', 'grass', 'ice', 'poison', 'ground', 'rock', 'flying', 'psychic', 'bug', 'ghost', 'dragon', 'dark',
  'steel', 'fairy', 'fighting', 'normal',
] as const;

export function cueSound(o: Out, cue: Cue): void {
  switch (cue) {
    case 'blip':
      tone(o, 'square', 480 + Math.random() * 90, 440, 0.035, 0.05);
      break;
    case 'miss':
      hiss(o, 'bandpass', 2400, 500, 0.2, 0.3, 0, 1.5);
      break;
    case 'ailment':
      tone(o, 'square', 440, 330, 0.16, 0.15);
      tone(o, 'square', 330, 220, 0.22, 0.15, 0.12);
      break;
    case 'statUp':
      tone(o, 'triangle', 500, 500, 0.1, 0.25);
      tone(o, 'triangle', 750, 750, 0.18, 0.25, 0.09);
      break;
    case 'statDown':
      tone(o, 'triangle', 600, 600, 0.1, 0.25);
      tone(o, 'triangle', 380, 380, 0.2, 0.25, 0.09);
      break;
    case 'heal':
      [660, 830, 990, 1320].forEach((f, i) => tone(o, 'sine', f, f, 0.22, 0.2, i * 0.07));
      break;
    case 'aid':
      // Un acorde que sube y se abre: llega un Guardián
      [330, 495, 660, 990, 1320].forEach((f, i) => tone(o, 'triangle', f, f * 1.02, 0.55, 0.2, i * 0.07));
      tone(o, 'sine', 165, 165, 0.9, 0.22);
      break;
    case 'revive':
      [440, 660, 880, 1100, 1320].forEach((f, i) => tone(o, 'sine', f, f, 0.3, 0.2, i * 0.09));
      break;
    case 'cured':
      tone(o, 'sine', 900, 1500, 0.25, 0.2);
      tone(o, 'sine', 1200, 1900, 0.25, 0.14, 0.08);
      break;
    case 'item':
      tone(o, 'square', 700, 900, 0.07, 0.12);
      tone(o, 'square', 900, 1100, 0.09, 0.12, 0.07);
      break;
    case 'burnTick':
      hiss(o, 'bandpass', 900, 400, 0.18, 0.3);
      break;
    case 'confused':
      tone(o, 'sine', 500, 900, 0.4, 0.2, 0, 40);
      break;
    // Climas: un arpegio cálido, un chaparrón de ruido, un soplo de arena, granizo que repiquetea y campanitas
    case 'weatherSun':
      [523, 659, 784, 1047].forEach((f, i) => tone(o, 'triangle', f, f * 1.01, 0.45, 0.14, i * 0.1));
      hiss(o, 'highpass', 3000, 6000, 0.5, 0.05);
      break;
    case 'weatherRain':
      hiss(o, 'bandpass', 3500, 5500, 0.9, 0.32, 0, 0.7);
      hiss(o, 'highpass', 6000, 8000, 0.9, 0.12);
      break;
    case 'weatherSand':
      hiss(o, 'lowpass', 1200, 350, 1, 0.5);
      hiss(o, 'bandpass', 900, 500, 0.9, 0.25, 0.1, 0.6);
      break;
    case 'weatherHail':
      for (let i = 0; i < 8; i++) hiss(o, 'highpass', 4000 + i * 100, 7000, 0.05, 0.5, i * 0.07 + (i % 3) * 0.02);
      tone(o, 'sine', 1500, 1200, 0.12, 0.1);
      break;
    case 'weatherSnow':
      [1568, 1319, 1047].forEach((f, i) => tone(o, 'sine', f, f, 0.5, 0.1, i * 0.16));
      break;
    case 'chest':
      // Un arpegio corto que sube, como una tapa que cede
      [523, 659, 784, 1047].forEach((f, i) => tone(o, 'triangle', f, f, 0.22, 0.11, i * 0.07));
      break;
    case 'switch':
      tone(o, 'square', 220, 140, 0.07, 0.12);
      tone(o, 'triangle', 660, 660, 0.12, 0.08, 0.06);
      break;
    case 'puzzleSolved':
      [392, 494, 587, 784].forEach((f, i) => tone(o, 'sine', f, f, 0.7, 0.13, i * 0.12));
      tone(o, 'triangle', 196, 196, 1, 0.1, 0);
      break;
    case 'puzzleWrong':
      tone(o, 'sawtooth', 160, 90, 0.35, 0.1);
      hiss(o, 'lowpass', 600, 200, 0.3, 0.2, 0, 1);
      break;
    case 'ember':
      // Un acorde que sube y se queda vibrando, como una brasa que prende
      [392, 523, 659, 784].forEach((f, i) => tone(o, 'triangle', f, f * 1.01, 0.9 - i * 0.1, 0.12, i * 0.14));
      tone(o, 'sine', 196, 196, 1.2, 0.1, 0);
      break;
  }
}

// ---------- API ----------

/**
 * Contexto y volumen actuales, o null si el sonido está apagado. `key` identifica el sonido en la tabla de niveles
 * (`audioLevels.ts`): su ganancia lo lleva al mismo nivel que la música y los gritos.
 */
function live(key: string): Out | null {
  const gain = sfxGain();
  if (!useMusic.getState().enabled || gain <= 0) return null;
  const c = audioContext();
  if (!c) return null;
  const master = c.createGain();
  master.gain.value = gain * sfxScale(key);
  master.connect(outputBus(c));
  return { c, dest: master, t: c.currentTime + 0.01 };
}

/** Claves de la tabla de niveles: un físico suena igual con cualquier tipo; el resto, uno por tipo. */
export const castKey = (type: string, category: string): string => (category === 'physical' ? 'cast:physical' : `cast:${type}`);
export const hitKey = (effectiveness: number, crit: boolean): string =>
  `hit:${effectiveness > 1 ? 'super' : effectiveness < 1 ? 'resisted' : 'normal'}${crit ? ':crit' : ''}`;
export const cueKey = (cue: Cue): string => `cue:${cue}`;

export const sfx = {
  cast: (type: string, category: string) => {
    const o = live(castKey(type, category));
    if (o) castSound(o, type, category);
  },
  hit: (effectiveness: number, crit: boolean) => {
    const o = live(hitKey(effectiveness, crit));
    if (o) hitSound(o, effectiveness, crit);
  },
  cue: (cue: Cue) => {
    const o = live(cueKey(cue));
    if (o) cueSound(o, cue);
  },
};
