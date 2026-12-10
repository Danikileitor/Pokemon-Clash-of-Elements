/**
 * ¿Hay que mostrar los controles táctiles? Sí en dispositivos cuyo puntero principal es el dedo
 * (móviles y tabletas), y a la fuerza con `?touch=1` en la dirección (para probarlos en un ordenador).
 */
export function wantsTouchControls(): boolean {
  try {
    if (new URLSearchParams(location.search).get('touch') === '1') return true;
    return window.matchMedia('(pointer: coarse)').matches;
  } catch {
    return false;
  }
}

/** Pulsa una tecla del juego desde un botón táctil: el mundo ya escucha el teclado, así que se reutiliza. */
export function pressKey(code: 'KeyE' | 'Space'): void {
  window.dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true, cancelable: true }));
  window.dispatchEvent(new KeyboardEvent('keyup', { code, bubbles: true, cancelable: true }));
}
