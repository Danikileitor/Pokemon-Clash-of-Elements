import { describe, expect, it } from 'vitest';
import { getLegalDoc } from '@/legal/content';

/** Si el juego guarda estadísticas por cuenta, la política de privacidad tiene que decirlo (en los dos idiomas) y decir cuándo se borran. */
const text = (lang: 'es' | 'en') => JSON.stringify(getLegalDoc('privacy', lang)).toLowerCase();

describe('la política de privacidad menciona las estadísticas de juego', () => {
  it('en español', () => {
    const t = text('es');
    expect(t).toContain('estadísticas de juego');
    expect(t).toContain('y tus estadísticas de juego');
  });
  it('en inglés', () => {
    const t = text('en');
    expect(t).toContain('gameplay statistics');
    expect(t).toContain('and gameplay statistics');
  });
});
