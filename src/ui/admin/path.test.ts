import { describe, expect, it } from 'vitest';
import { isAdminPath } from './path';

describe('isAdminPath', () => {
  it('reconoce /admin con o sin barra final', () => {
    expect(isAdminPath('/admin')).toBe(true);
    expect(isAdminPath('/admin/')).toBe(true);
  });
  it('no confunde otras rutas', () => {
    for (const p of ['/', '/administrador', '/admin/x', '/legal/privacy', '/ADMIN']) expect(isAdminPath(p)).toBe(false);
  });
});
