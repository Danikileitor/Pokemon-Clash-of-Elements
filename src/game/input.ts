import type { MoveInput } from '@/game/movement';

type Dir = 'up' | 'down' | 'left' | 'right';

// Se usa `event.code` (tecla física) para que WASD funcione igual en teclados AZERTY, QWERTZ, etc.
const KEYS: Record<string, Dir> = {
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
};

const pressed = new Set<string>();

const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));

/** Empieza a escuchar el teclado. Devuelve la función que deja de escucharlo. */
export function attachKeyboard(): () => void {
  const onDown = (e: KeyboardEvent) => {
    if (!(e.code in KEYS) || isTyping(e.target)) return;
    e.preventDefault(); // evita que las flechas desplacen la página
    pressed.add(e.code);
  };
  const onUp = (e: KeyboardEvent) => {
    pressed.delete(e.code);
  };
  const clear = () => pressed.clear(); // al perder el foco no se reciben los «soltar tecla»

  window.addEventListener('keydown', onDown);
  window.addEventListener('keyup', onUp);
  window.addEventListener('blur', clear);
  document.addEventListener('visibilitychange', clear);
  return () => {
    window.removeEventListener('keydown', onDown);
    window.removeEventListener('keyup', onUp);
    window.removeEventListener('blur', clear);
    document.removeEventListener('visibilitychange', clear);
    pressed.clear();
  };
}

/** Dirección del joystick táctil (ocho direcciones, cada eje -1, 0 o 1). */
const virtual = { x: 0, z: 0 };
export function setVirtualMove(x: number, z: number): void {
  virtual.x = x;
  virtual.z = z;
}

const held = (dir: Dir) => [...pressed].some((code) => KEYS[code] === dir);

/** Dirección pedida ahora mismo (teclas opuestas se anulan). */
export function readMoveInput(): MoveInput {
  const x = (held('right') ? 1 : 0) - (held('left') ? 1 : 0);
  const z = (held('down') ? 1 : 0) - (held('up') ? 1 : 0);
  // El teclado manda; si no hay teclas, se usa el joystick táctil.
  return x === 0 && z === 0 ? { x: virtual.x, z: virtual.z } : { x, z };
}
