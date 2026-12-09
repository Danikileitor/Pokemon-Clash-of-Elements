import { useMusic } from '@/game/music';

/**
 * Gritos de los Pokémon: los de PokéAPI (carpeta `latest`, un .ogg por número de la Pokédex).
 * La base se puede cambiar con VITE_CRIES_BASE_URL (p. ej. para servirlos desde nuestro propio almacenamiento).
 */
const BASE =
  (import.meta.env.VITE_CRIES_BASE_URL as string | undefined) ??
  'https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest';

/** Ganancia sobre el volumen general (por defecto, algo por encima de la música). */
const CRY_GAIN = 1.1;

const cache = new Map<number, HTMLAudioElement>();

function element(speciesId: number): HTMLAudioElement {
  let el = cache.get(speciesId);
  if (!el) {
    el = new Audio(`${BASE}/${speciesId}.ogg`);
    el.preload = 'auto';
    cache.set(speciesId, el);
  }
  return el;
}

/** Descarga con antelación los gritos que se van a usar (por ejemplo, al empezar un combate). */
export function preloadCries(speciesIds: number[]): void {
  for (const id of new Set(speciesIds)) element(id).load();
}

/**
 * Reproduce el grito de una especie con el volumen del juego (y en silencio si está silenciado).
 * `faint` lo reproduce más grave y lento. Si el grito no se puede cargar, no pasa nada.
 */
export function playCry(speciesId: number, options: { faint?: boolean } = {}): void {
  const { enabled, volume } = useMusic.getState();
  if (!enabled || volume <= 0) return;
  try {
    // Una copia por reproducción, así dos gritos seguidos no se cortan entre sí
    const el = element(speciesId).cloneNode(true) as HTMLAudioElement;
    el.volume = Math.min(1, volume * CRY_GAIN);
    if (options.faint) {
      el.preservesPitch = false;
      el.playbackRate = 0.8;
    }
    void el.play().catch(() => undefined);
  } catch {
    /* sin audio no pasa nada */
  }
}
