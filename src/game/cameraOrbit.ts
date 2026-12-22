import type { MoveInput } from '@/game/movement';

/**
 * Giro de la cámara del mundo. La cámara orbita alrededor del jugador (solo en horizontal: la inclinación no cambia);
 * se gira arrastrando con el botón derecho del ratón. Todo lo que depende de hacia dónde mira la cámara pasa por aquí:
 *  · el movimiento: «arriba» es siempre alejarse de la cámara, gire como gire;
 *  · la fila de la hoja de sprites: un Pokémon que anda «hacia la cámara» se ve de frente, no de espaldas.
 */

/** Radianes de giro por píxel arrastrado (unos 0,34° por píxel: media vuelta con ~530 px). */
export const YAW_SENSITIVITY = 0.006;
/** Si el botón se suelta habiendo movido menos que esto (en píxeles), fue un clic y no un arrastre. */
export const DRAG_THRESHOLD = 4;
/** Lo rápido que la cámara alcanza el ángulo pedido (mayor = más seca). */
export const YAW_STIFFNESS = 14;

const TAU = Math.PI * 2;
const STEP = Math.PI / 4;

/** Giro a tope del joystick táctil de la cámara (radianes por segundo: unos 140°/s). */
export const STICK_TURN_SPEED = 2.4;
/** Fracción central del joystick en la que no gira. */
export const STICK_DEAD_ZONE = 0.28;

const orbit = { current: 0, target: 0 };
/** Cuánto gira ahora el joystick táctil (-1 a 1; la zona muerta ya está descontada). */
const stick = { x: 0 };

/**
 * Joystick de la cámara: cuánto girar (-1 a 1) según lo desplazado que está el pulgar en horizontal (`dx` píxeles, con
 * el borde del joystick a `radius`). La zona central no gira y a partir de ahí el giro crece poco a poco hasta el tope.
 */
export function stickTurn(dx: number, radius: number, dead = STICK_DEAD_ZONE): number {
  const f = Math.max(-1, Math.min(1, dx / radius));
  if (Math.abs(f) < dead) return 0;
  return (Math.sign(f) * (Math.abs(f) - dead)) / (1 - dead);
}

/** El joystick táctil de la cámara empuja hacia un lado (a la derecha, como arrastrar a la derecha con el ratón). */
export function setCameraStick(x: number): void {
  stick.x = Math.max(-1, Math.min(1, x));
}

/** Ángulo actual de la cámara en radianes (0 = la de siempre, mirando hacia -z). */
export const getYaw = (): number => orbit.current;
export const getYawTarget = (): number => orbit.target;

/** Gira la cámara `delta` radianes (positivo = rodea al jugador hacia su derecha). */
export function rotateCamera(delta: number): void {
  orbit.target += delta;
}

/** Devuelve la cámara a su posición de siempre por el camino más corto. */
export function resetCamera(): void {
  orbit.target = Math.round(orbit.current / TAU) * TAU;
}

/** La deja en su posición de siempre al instante (al empezar otra partida). */
export function resetCameraNow(): void {
  orbit.current = 0;
  orbit.target = 0;
  stick.x = 0;
}

/** Acerca el ángulo actual al pedido (independiente de la tasa de refresco). */
export function stepOrbit(dt: number): void {
  // Con el pulgar a la derecha el giro es el mismo que arrastrando a la derecha con el ratón (el ángulo baja)
  if (stick.x !== 0) orbit.target -= stick.x * STICK_TURN_SPEED * dt;
  const k = 1 - Math.exp(-YAW_STIFFNESS * dt);
  orbit.current += (orbit.target - orbit.current) * k;
  if (Math.abs(orbit.target - orbit.current) < 1e-4) orbit.current = orbit.target;
}

/**
 * La dirección que se pide en pantalla (x: derecha, z: hacia la cámara) pasada a ejes del mundo.
 * Con la cámara sin girar no cambia nada.
 */
export function rotateInput(input: MoveInput, yaw: number): MoveInput {
  if (yaw === 0 || (input.x === 0 && input.z === 0)) return input;
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  return { x: input.x * c + input.z * s, z: -input.x * s + input.z * c };
}

/**
 * El giro (grados, sobre Y) que hay que dar a algo plano en el suelo o vertical para que quede de cara a la cámara,
 * a partir de hacia dónde mira esta (`fx`, `fz`). Lo usan el sprite y su sombra: la sombra es una elipse más ancha que
 * larga y, si no girase con la cámara, parecería rotar con el mundo.
 */
export function facingYaw(fx: number, fz: number): number {
  return (Math.atan2(-fx, -fz) * 180) / Math.PI;
}

/** Desplazamiento de la cámara respecto al jugador, girado alrededor de él. */
export function orbitOffset(offset: { x: number; y: number; z: number }, yaw: number): { x: number; y: number; z: number } {
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  return { x: offset.x * c + offset.z * s, y: offset.y, z: -offset.x * s + offset.z * c };
}

/**
 * La fila de la hoja de sprites (0 abajo, 1 abajo-derecha, 2 derecha… ver DIRECTION) con la que se ve a quien mira hacia
 * `row` en el mundo, según hacia dónde mira la cámara. Con la cámara sin girar es la misma fila.
 */
export function viewDirection(row: number, yaw: number): number {
  if (yaw === 0) return row;
  const turned = Math.round((row * STEP - yaw) / STEP);
  return ((turned % 8) + 8) % 8;
}

interface AttachOptions {
  /** ¿Se puede girar la cámara ahora mismo? (no durante diálogos, menús ni viajes) */
  canOrbit: () => boolean;
  /** ¿Hay que ocultar el menú contextual del navegador? (en el juego, no en las pantallas de la web) */
  blockMenu: () => boolean;
}

const isEditable = (target: EventTarget | null) =>
  target instanceof HTMLElement && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));

/**
 * Escucha el ratón: el botón derecho arrastrado gira la cámara, un clic derecho sin arrastrar la recoloca, y el menú
 * contextual del navegador no aparece mientras se juega (salvo en los campos de texto, para poder pegar). Devuelve la
 * función que deja de escuchar.
 */
export function attachCameraOrbit({ canOrbit, blockMenu }: AttachOptions): () => void {
  let drag: { x: number; moved: number } | null = null;

  const onDown = (e: MouseEvent) => {
    if (e.button !== 2 || !canOrbit() || !(e.target instanceof HTMLCanvasElement)) return;
    e.preventDefault();
    drag = { x: e.clientX, moved: 0 };
  };
  const onMove = (e: MouseEvent) => {
    if (!drag) return;
    if ((e.buttons & 2) === 0) {
      drag = null; // se soltó fuera de la ventana
      return;
    }
    const dx = e.clientX - drag.x;
    drag.x = e.clientX;
    drag.moved += Math.abs(dx);
    // Arrastrar a la derecha acerca la escena a la derecha, como si se agarrase el mundo.
    if (drag.moved >= DRAG_THRESHOLD) rotateCamera(-dx * YAW_SENSITIVITY);
  };
  const onUp = (e: MouseEvent) => {
    if (e.button !== 2 || !drag) return;
    if (drag.moved < DRAG_THRESHOLD) resetCamera();
    drag = null;
  };
  const onMenu = (e: MouseEvent) => {
    if (blockMenu() && !isEditable(e.target)) e.preventDefault();
  };
  const cancel = () => {
    drag = null;
  };

  window.addEventListener('mousedown', onDown);
  window.addEventListener('mousemove', onMove);
  window.addEventListener('mouseup', onUp);
  window.addEventListener('contextmenu', onMenu);
  window.addEventListener('blur', cancel);
  document.addEventListener('visibilitychange', cancel);
  return () => {
    window.removeEventListener('mousedown', onDown);
    window.removeEventListener('mousemove', onMove);
    window.removeEventListener('mouseup', onUp);
    window.removeEventListener('contextmenu', onMenu);
    window.removeEventListener('blur', cancel);
    document.removeEventListener('visibilitychange', cancel);
    drag = null;
  };
}
