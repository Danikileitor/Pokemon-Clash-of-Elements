import { create } from 'zustand';
import { CHANNELS, DEFAULT_CHANNEL, DEFAULT_MASTER, clamp01, mixGain, parseLevel, type Channel } from '@/game/volumeMix';

export type Track = 'menu' | 'meadow' | 'battle';

const FILES: Record<Track, string> = {
  menu: 'audio/music/menu.ogg',
  meadow: 'audio/music/meadow.ogg',
  battle: 'audio/music/battle.ogg',
};

const FADE_MS = 900;
const STORAGE_KEY = 'coe.music';
// El volumen general conserva su clave de siempre, así nadie pierde su ajuste.
const VOLUME_KEY = 'coe.music.volume';
const CHANNEL_KEY: Record<Channel, string> = { music: 'coe.vol.music', sfx: 'coe.vol.sfx', cries: 'coe.vol.cries' };

// La música empieza encendida salvo que el jugador la haya silenciado antes.
function readEnabled(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) !== 'off';
  } catch {
    return true;
  }
}

function readLevel(key: string, fallback: number): number {
  try {
    return parseLevel(localStorage.getItem(key), fallback);
  } catch {
    return fallback;
  }
}

function writeLevel(key: string, value: number) {
  try {
    localStorage.setItem(key, String(value));
  } catch {
    /* sin almacenamiento: el ajuste dura solo esta sesión */
  }
}

interface MusicState {
  enabled: boolean;
  /** Volumen general de 0 a 1. */
  volume: number;
  /** Volumen de cada categoría (0 a 1); lo que se oye es el general × el de su categoría. */
  levels: Record<Channel, number>;
  setEnabled: (enabled: boolean) => void;
  setVolume: (volume: number) => void;
  setLevel: (channel: Channel, level: number) => void;
}

export const useMusic = create<MusicState>((set) => ({
  enabled: readEnabled(),
  volume: readLevel(VOLUME_KEY, DEFAULT_MASTER),
  levels: Object.fromEntries(CHANNELS.map((c) => [c, readLevel(CHANNEL_KEY[c], DEFAULT_CHANNEL)])) as Record<Channel, number>,
  setVolume: (volume) => {
    const v = clamp01(volume);
    writeLevel(VOLUME_KEY, v);
    set({ volume: v });
    applyMusicVolume();
  },
  setLevel: (channel, level) => {
    const v = clamp01(level);
    writeLevel(CHANNEL_KEY[channel], v);
    set((s) => ({ levels: { ...s.levels, [channel]: v } }));
    if (channel === 'music') applyMusicVolume();
  },
  setEnabled: (enabled) => {
    try {
      localStorage.setItem(STORAGE_KEY, enabled ? 'on' : 'off');
    } catch {
      /* sin almacenamiento: la preferencia dura solo esta sesión */
    }
    set({ enabled });
    sync();
  },
}));

/** Volumen final de la música (general × música). */
export const musicGain = () => {
  const { volume, levels } = useMusic.getState();
  return mixGain(volume, levels.music, 'music');
};
/** Volumen final de los efectos de sonido. */
export const sfxGain = () => {
  const { volume, levels } = useMusic.getState();
  return mixGain(volume, levels.sfx, 'sfx');
};
/** Volumen final de los gritos de los Pokémon. */
export const criesGain = () => {
  const { volume, levels } = useMusic.getState();
  return mixGain(volume, levels.cries, 'cries');
};

/** La pista que suena cambia al instante (sin fundido) para que el deslizador responda. */
function applyMusicVolume() {
  const v = musicGain();
  for (const el of elements.values()) {
    if (!el.paused && !fades.has(el)) el.volume = v;
  }
  sync();
}

const elements = new Map<Track, HTMLAudioElement>();
const fades = new Map<HTMLAudioElement, number>();
let wanted: Track | null = null;
/** Los navegadores no dejan sonar nada hasta que el usuario interactúa con la página. */
let unlocked = false;

function element(track: Track): HTMLAudioElement {
  let el = elements.get(track);
  if (!el) {
    el = new Audio(import.meta.env.BASE_URL + FILES[track]);
    el.loop = true;
    el.preload = 'auto';
    el.volume = 0;
    elements.set(track, el);
  }
  return el;
}

function fadeTo(el: HTMLAudioElement, target: number, then?: () => void) {
  const previous = fades.get(el);
  if (previous) cancelAnimationFrame(previous);
  const from = el.volume;
  const start = performance.now();
  const step = (now: number) => {
    const t = Math.min(1, (now - start) / FADE_MS);
    el.volume = Math.min(1, Math.max(0, from + (target - from) * t));
    if (t < 1) fades.set(el, requestAnimationFrame(step));
    else {
      fades.delete(el);
      then?.();
    }
  };
  fades.set(el, requestAnimationFrame(step));
}

/** Deja sonando justo lo que toca: la pista pedida si hay sonido activado y desbloqueado; nada en otro caso. */
function sync() {
  const shouldPlay = useMusic.getState().enabled && unlocked && !document.hidden;
  for (const [track, el] of elements) {
    if (track !== wanted || !shouldPlay) {
      if (!el.paused) fadeTo(el, 0, () => el.pause());
    }
  }
  if (!wanted || !shouldPlay) return;
  const el = element(wanted);
  if (el.paused) {
    el.play().then(
      () => fadeTo(el, musicGain()),
      () => {
        unlocked = false; // el navegador aún no lo permite: se reintenta en la siguiente interacción
      },
    );
  } else {
    fadeTo(el, musicGain());
  }
}

/** Pide que suene esta pista (con fundido si había otra). */
export function playTrack(track: Track) {
  if (wanted === track) return;
  wanted = track;
  element(track); // empieza a descargarla ya
  sync();
}

/** Escucha la primera interacción del jugador para poder empezar a sonar. Devuelve cómo dejar de escuchar. */
export function attachMusic(): () => void {
  const unlock = () => {
    unlocked = true;
    sync();
  };
  const onVisibility = () => sync();
  const events = ['pointerdown', 'keydown', 'touchend'] as const;
  events.forEach((e) => window.addEventListener(e, unlock));
  document.addEventListener('visibilitychange', onVisibility);
  // Algunos navegadores sí permiten sonar sin interacción (p. ej. si el usuario ya visitó la web antes).
  unlocked = true;
  sync();
  return () => {
    events.forEach((e) => window.removeEventListener(e, unlock));
    document.removeEventListener('visibilitychange', onVisibility);
  };
}
