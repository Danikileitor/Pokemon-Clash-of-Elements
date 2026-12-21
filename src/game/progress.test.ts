import { describe, expect, it } from 'vitest';
import { storyStage } from '@/game/progress';

describe('en qué punto de la historia va una partida', () => {
  it('sin banderas, o con el prólogo a medias, está al principio', () => {
    expect(storyStage({})).toEqual({ kind: 'start' });
    expect(storyStage(null)).toEqual({ kind: 'start' });
    expect(storyStage(undefined)).toEqual({ kind: 'start' });
  });

  it('con el prólogo hecho va por el capítulo 1', () => {
    expect(storyStage({ prologue_done: true })).toEqual({ kind: 'chapter', n: 1 });
  });

  it('va por el capítulo siguiente al último acabado, y cuenta el mayor aunque falten banderas intermedias', () => {
    expect(storyStage({ prologue_done: true, chapter1_done: true })).toEqual({ kind: 'chapter', n: 2 });
    expect(storyStage({ chapter4_done: true })).toEqual({ kind: 'chapter', n: 5 });
    expect(storyStage({ chapter3_done: true, chapter9_done: true })).toEqual({ kind: 'chapter', n: 10 });
  });

  it('tras el capítulo 11 está en el 12, y con el final está completada', () => {
    expect(storyStage({ chapter11_done: true })).toEqual({ kind: 'chapter', n: 12 });
    expect(storyStage({ chapter11_done: true, game_complete: true })).toEqual({ kind: 'complete' });
  });

  it('una bandera en false no cuenta', () => {
    expect(storyStage({ chapter5_done: false, chapter2_done: true })).toEqual({ kind: 'chapter', n: 3 });
  });
});
