/**
 * Dónde va una partida en la historia, a partir de sus banderas: pura, para mostrarlo en la lista de partidas.
 * Los capítulos 1 a 11 marcan `chapterN_done` al acabarse; el 12 y el final marcan `game_complete`.
 */
export type StoryStage = { kind: 'start' } | { kind: 'chapter'; n: number } | { kind: 'complete' };

export const LAST_CHAPTER = 12;

export function storyStage(flags: Record<string, boolean> | null | undefined): StoryStage {
  const f = flags ?? {};
  if (f.game_complete) return { kind: 'complete' };
  let done = 0;
  for (let n = LAST_CHAPTER - 1; n >= 1; n--) {
    if (f[`chapter${n}_done`]) {
      done = n;
      break;
    }
  }
  if (done === 0) return f.prologue_done ? { kind: 'chapter', n: 1 } : { kind: 'start' };
  return { kind: 'chapter', n: Math.min(done + 1, LAST_CHAPTER) };
}
