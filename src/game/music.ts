import { create } from 'zustand';
import { musicScale } from '@/game/audioLevels';
import { fallbackTrack, trackFile, type TrackId } from '@/game/musicCatalog';
import { CHANNELS, DEFAULT_CHANNEL, DEFAULT_MASTER, clamp01, mixGain, parseLevel, type Channel } from '@/game/volumeMix';

// Qué pista suena en cada sitio está en `musicCatalog.ts`; aquí solo se reproducen, con sus fundidos.
export type Track = TrackId;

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
/** Volumen al que suena una pista: el de la música por la escala que la iguala a las demás. */
const trackVolume = (track: Track) => musicGain() * musicScale(track);

function applyMusicVolume() {
  for (const [track, el] of elements) {
    if (!el.paused && !fades.has(el)) el.volume = trackVolume(track);
  }
  sync();
}

const elements = new Map<Track, HTMLAudioElement>();
const fades = new Map<HTMLAudioElement, number>();
let wanted: Track | null = null;
/** Pistas cuyo archivo falta o no se pudo reproducir: se pide directamente la de respaldo. */
const missing = new Set<Track>();
/** Cuántas pistas se guardan a la vez (la que suena, la que se apaga y alguna reciente); las demás se sueltan. */
const KEEP = 4;
/** Los navegadores no dejan sonar nada hasta que el usuario interactúa con la página. */
let unlocked = false;

function element(track: Track): HTMLAudioElement {
  let el = elements.get(track);
  if (!el) {
    el = new Audio(import.meta.env.BASE_URL + trackFile(track));
    el.loop = true;
    el.preload = 'auto';
    el.volume = 0;
    // Si el archivo falta (o se sustituye por uno roto), suena la pista de siempre más parecida y no se vuelve a pedir.
    // (Soltar una pista también dispara «error» por quedarse sin `src`: solo cuenta mientras el elemento siga en uso.)
    el.addEventListener('error', () => {
      if (elements.get(track) === el) onMissing(track);
    });
    elements.set(track, el);
  }
  return el;
}

/** Suelta una pista: deja de descargarla y libera su memoria. */
function release(track: Track) {
  const el = elements.get(track);
  if (!el) return;
  const fade = fades.get(el);
  if (fade) cancelAnimationFrame(fade);
  fades.delete(el);
  el.pause();
  el.removeAttribute('src');
  el.load();
  elements.delete(track);
}

function onMissing(track: Track) {
  missing.add(track);
  release(track);
  if (wanted === track) {
    wanted = fallbackTrack(track);
    if (wanted === track) wanted = null; // ni la de siempre se puede reproducir: silencio
    sync();
  }
}

/** Tras cambiar de pista se sueltan las más antiguas que no suenan (Map conserva el orden de creación). */
function trim() {
  for (const [track, el] of elements) {
    if (elements.size <= KEEP) break;
    if (track !== wanted && el.paused && !fades.has(el)) release(track);
  }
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
  const track = wanted;
  const el = element(track);
  if (el.paused) {
    el.play().then(
      () => fadeTo(el, trackVolume(track)),
      (e: unknown) => {
        // Solo el bloqueo de reproducción automática pide esperar a la siguiente interacción; un archivo que falta
        // (NotSupportedError) lo gestiona el evento «error» del elemento, que pasa a la pista de respaldo.
        if ((e as DOMException | undefined)?.name === 'NotAllowedError') unlocked = false;
      },
    );
  } else {
    fadeTo(el, trackVolume(track));
  }
}

/** Pide que suene esta pista (con fundido si había otra). */
export function playTrack(requested: Track) {
  const track = missing.has(requested) ? fallbackTrack(requested) : requested;
  if (wanted === track) return;
  wanted = track;
  // Se coloca al final del orden de uso (Map conserva el de inserción) para que `trim` suelte antes las más viejas.
  const previous = elements.get(track);
  if (previous) {
    elements.delete(track);
    elements.set(track, previous);
  }
  element(track); // empieza a descargarla ya
  sync();
  setTimeout(trim, FADE_MS + 100);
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
