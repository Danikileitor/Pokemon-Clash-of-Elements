import { create } from 'zustand';

export type Track = 'menu' | 'meadow' | 'battle';

const FILES: Record<Track, string> = {
  menu: 'audio/music/menu.ogg',
  meadow: 'audio/music/meadow.ogg',
  battle: 'audio/music/battle.ogg',
};

const VOLUME = 0.45;
const FADE_MS = 900;
const STORAGE_KEY = 'coe.music';

// La música empieza encendida salvo que el jugador la haya silenciado antes.
function readEnabled(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) !== 'off';
  } catch {
    return true;
  }
}

interface MusicState {
  enabled: boolean;
  setEnabled: (enabled: boolean) => void;
}

export const useMusic = create<MusicState>((set) => ({
  enabled: readEnabled(),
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
      () => fadeTo(el, VOLUME),
      () => {
        unlocked = false; // el navegador aún no lo permite: se reintenta en la siguiente interacción
      },
    );
  } else {
    fadeTo(el, VOLUME);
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
