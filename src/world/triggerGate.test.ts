import { describe, expect, it } from 'vitest';
import { triggerAction } from './triggerGate';

describe('disparadores aplazados', () => {
  it('sin aplazar, un disparador salta y sin disparador no pasa nada', () => {
    expect(triggerAction(true, false)).toBe('play');
    expect(triggerAction(false, false)).toBe('none');
  });
  it('aplazado: dentro de la zona no salta; al salir se rearma y luego vuelve a saltar', () => {
    expect(triggerAction(true, true)).toBe('hold');
    expect(triggerAction(true, true)).toBe('hold'); // cada paso dentro
    expect(triggerAction(false, true)).toBe('rearm');
    expect(triggerAction(true, false)).toBe('play'); // ya sin aplazar
  });
});
