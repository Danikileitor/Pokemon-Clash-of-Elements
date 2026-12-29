import { audioContext, outputBus } from '@/game/audioContext';
import { cryScale } from '@/game/audioLevels';
import { loudness, peakDb } from '@/game/loudness';
import { criesGain, useMusic } from '@/game/music';

/**
 * Gritos de los Pokémon: los de PokéAPI (carpeta `latest`, un .ogg por número de la Pokédex).
 * La base se puede cambiar con VITE_CRIES_BASE_URL (p. ej. para servirlos desde nuestro propio almacenamiento).
 *
 * Cada grito se descarga y decodifica con Web Audio y se mide su sonoridad una vez: unos llegan casi al máximo y otros
 * son muy bajos, así que se les aplica la ganancia que los lleva al nivel común del juego (`audioLevels.ts`).
 * Si el servidor de los gritos no permite leerlos desde la web (CORS) o algo falla, se reproduce el archivo tal cual,
 * como antes, con el volumen del juego.
 */
const BASE =
  (import.meta.env.VITE_CRIES_BASE_URL as string | undefined) ??
  'https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest';

const url = (speciesId: number) => `${BASE}/${speciesId}.ogg`;

interface Cry {
  buffer: AudioBuffer;
  /** Ganancia que lo lleva al nivel común. */
  scale: number;
}

const loading = new Map<number, Promise<Cry | null>>();
const ready = new Map<number, Cry>();
/** Las especies cuyo grito no se pudo decodificar: se pasa al respaldo sin volver a intentarlo. */
const failed = new Set<number>();

/** Descarga, decodifica y mide el grito de una especie (una sola vez). */
function load(speciesId: number): Promise<Cry | null> {
  let p = loading.get(speciesId);
  if (!p) {
    p = (async () => {
      const c = audioContext();
      if (!c || typeof fetch === 'undefined') return null;
      try {
        const res = await fetch(url(speciesId));
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const buffer = await c.decodeAudioData(await res.arrayBuffer());
        const channels = Array.from({ length: buffer.numberOfChannels }, (_, i) => buffer.getChannelData(i));
        const cry = { buffer, scale: cryScale(loudness(channels, buffer.sampleRate, 0.1), peakDb(channels)) };
        ready.set(speciesId, cry);
        return cry;
      } catch {
        failed.add(speciesId);
        return null;
      }
    })();
    loading.set(speciesId, p);
  }
  return p;
}

/** Descarga con antelación los gritos que se van a usar (por ejemplo, al empezar un combate). */
export function preloadCries(speciesIds: number[]): void {
  for (const id of new Set(speciesIds)) void load(id);
}

/** Respaldo: el archivo tal cual, con el volumen del juego (sin igualar). */
function playPlain(speciesId: number, gain: number, faint: boolean): void {
  try {
    const el = new Audio(url(speciesId));
    el.volume = Math.min(1, gain);
    if (faint) {
      el.preservesPitch = false;
      el.playbackRate = 0.8;
    }
    void el.play().catch(() => undefined);
  } catch {
    /* sin audio no pasa nada */
  }
}

function playBuffer(cry: Cry, gain: number, faint: boolean): void {
  const c = audioContext();
  if (!c) return;
  const src = c.createBufferSource();
  src.buffer = cry.buffer;
  // Más grave y lento al caer, como antes (cambiar la velocidad cambia también el tono).
  if (faint) src.playbackRate.value = 0.8;
  const g = c.createGain();
  g.gain.value = gain * cry.scale;
  src.connect(g);
  g.connect(outputBus(c));
  src.start();
}

/**
 * Reproduce el grito de una especie con el volumen del juego (y en silencio si está silenciado).
 * `faint` lo reproduce más grave y lento. Si el grito no se puede cargar, no pasa nada.
 */
export function playCry(speciesId: number, options: { faint?: boolean } = {}): void {
  const gain = criesGain();
  if (!useMusic.getState().enabled || gain <= 0) return;
  const faint = options.faint === true;
  const cry = ready.get(speciesId);
  if (cry) return playBuffer(cry, gain, faint);
  if (failed.has(speciesId) || !audioContext()) return playPlain(speciesId, gain, faint);
  // Aún no está listo: se espera a que cargue (casi siempre ya lo está, porque el combate los precarga).
  void load(speciesId).then((loaded) => {
    // El volumen se vuelve a leer: pudo cambiar mientras cargaba.
    const now = criesGain();
    if (!useMusic.getState().enabled || now <= 0) return;
    if (loaded) playBuffer(loaded, now, faint);
    else playPlain(speciesId, now, faint);
  });
}
