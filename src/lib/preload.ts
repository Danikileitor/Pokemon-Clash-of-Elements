import { loadSpriteAnim } from '@/lib/sprites';

/** Tiempo máximo esperando a los sprites: si la red falla o va lenta, el juego arranca igualmente. */
export const PRELOAD_TIMEOUT_MS = 8000;

/** Animaciones que usa el mundo para cada Pokémon (Idle y Walk siempre; Hop es opcional). */
const WORLD_ANIMS: string[][] = [['Idle', 'Walk'], ['Walk'], ['Hop']];

/**
 * Descarga y decodifica los sprites del mundo de estas especies, de modo que `SpriteBillboard` los
 * encuentre ya en la caché de `loadSpriteAnim` y aparezcan en el primer frame. Nunca falla: una especie
 * sin sprites se ignora (el propio billboard enseña su marcador). Devuelve cuando todo está listo o
 * cuando pasa `timeoutMs`, lo que ocurra antes.
 */
export async function preloadSprites(
  dexIds: Iterable<number>,
  timeoutMs = PRELOAD_TIMEOUT_MS,
  load: (dexId: number, anims: string[]) => Promise<unknown> = loadSpriteAnim,
): Promise<void> {
  const unique = [...new Set(dexIds)];
  const all = Promise.all(
    unique.flatMap((id) => WORLD_ANIMS.map((anims) => load(id, anims).catch(() => null))),
  ).then(() => undefined);
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<void>((resolve) => {
    timer = setTimeout(resolve, timeoutMs);
  });
  await Promise.race([all, timeout]);
  clearTimeout(timer);
}
