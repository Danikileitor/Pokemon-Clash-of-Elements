import { useEffect } from 'react';
import { dialogueActive, playScript } from '@/game/dialogue';
import { hasFlag } from '@/game/story';
import { PROLOGUE } from '@/story/chapter1';

/** Lanza las escenas que ocurren solas al entrar en el mundo (el prólogo, la primera vez). */
export function StoryDirector() {
  useEffect(() => {
    if (!hasFlag('prologue_done') && !dialogueActive()) void playScript(PROLOGUE);
  }, []);
  return null;
}
