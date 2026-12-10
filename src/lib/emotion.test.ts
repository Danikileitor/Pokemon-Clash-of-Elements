import { describe, expect, it } from 'vitest';
import { emotionChain, emotionFor } from './emotion';

describe('expresión del retrato', () => {
  it('según la vida: normal, preocupado y dolorido', () => {
    expect(emotionFor({ hp: 20, maxHp: 20 })).toBe('Normal');
    expect(emotionFor({ hp: 12, maxHp: 20 })).toBe('Normal');
    expect(emotionFor({ hp: 8, maxHp: 20 })).toBe('Worried');
    expect(emotionFor({ hp: 2, maxHp: 20 })).toBe('Pain');
  });

  it('debilitado llora, aunque tenga un estado', () => {
    expect(emotionFor({ hp: 0, maxHp: 20, status: 'burn' })).toBe('Crying');
  });

  it('los estados mandan sobre la vida', () => {
    expect(emotionFor({ hp: 20, maxHp: 20, status: 'burn' })).toBe('Pain');
    expect(emotionFor({ hp: 20, maxHp: 20, status: 'poison' })).toBe('Sad');
    expect(emotionFor({ hp: 20, maxHp: 20, status: 'sleep' })).toBe('Sigh');
    expect(emotionFor({ hp: 20, maxHp: 20, status: 'paralysis' })).toBe('Stunned');
    expect(emotionFor({ hp: 20, maxHp: 20, status: 'freeze' })).toBe('Stunned');
  });

  it('la confusión manda sobre el resto de estados', () => {
    expect(emotionFor({ hp: 20, maxHp: 20, status: 'poison', confused: true })).toBe('Dizzy');
  });

  it('cada expresión cae en una parecida y al final en Normal', () => {
    expect(emotionChain('Crying')).toEqual(['Crying', 'Pain', 'Sad', 'Normal']);
    expect(emotionChain('Normal')).toEqual(['Normal']);
  });
});
