import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  DRAG_THRESHOLD,
  YAW_SENSITIVITY,
  attachCameraOrbit,
  facingYaw,
  getYaw,
  getYawTarget,
  orbitOffset,
  resetCamera,
  resetCameraNow,
  rotateCamera,
  rotateInput,
  setCameraStick,
  stepOrbit,
  stickTurn,
  STICK_DEAD_ZONE,
  STICK_TURN_SPEED,
  viewDirection,
} from './cameraOrbit';
import { directionToward, stepActor, type Actor } from './movement';
import type { WorldMapData } from '@/world/map';

const near = (a: number, b: number) => expect(a).toBeCloseTo(b, 6);

afterEach(() => resetCameraNow());

describe('rotateInput: el movimiento es relativo a la cámara', () => {
  it('con la cámara sin girar no cambia nada', () => {
    expect(rotateInput({ x: 1, z: -1 }, 0)).toEqual({ x: 1, z: -1 });
  });

  it('«arriba» siempre se aleja de la cámara: con la cámara a +x (giro de 90°), arriba es ir hacia -x', () => {
    const r = rotateInput({ x: 0, z: -1 }, Math.PI / 2);
    near(r.x, -1);
    near(r.z, 0);
  });

  it('«derecha» sigue siendo la derecha de la pantalla (con la cámara a +x, la derecha es -z)', () => {
    const r = rotateInput({ x: 1, z: 0 }, Math.PI / 2);
    near(r.x, 0);
    near(r.z, -1);
  });

  it('conserva la longitud (la diagonal no va más rápido)', () => {
    for (const yaw of [0.3, 1.1, 2.9, -2]) {
      const r = rotateInput({ x: 1, z: 1 }, yaw);
      near(Math.hypot(r.x, r.z), Math.SQRT2);
    }
  });

  it('sin tocar nada devuelve lo mismo', () => {
    expect(rotateInput({ x: 0, z: 0 }, 1.2)).toEqual({ x: 0, z: 0 });
  });

  it('una vuelta entera deja el movimiento como estaba', () => {
    const r = rotateInput({ x: 1, z: -1 }, Math.PI * 2);
    near(r.x, 1);
    near(r.z, -1);
  });
});

describe('orbitOffset', () => {
  const base = { x: 0, y: 5.5, z: 7 };
  it('sin giro es el desplazamiento de siempre', () => {
    expect(orbitOffset(base, 0)).toEqual(base);
  });
  it('a 90° la cámara queda a +x, a la misma altura y distancia', () => {
    const o = orbitOffset(base, Math.PI / 2);
    near(o.x, 7);
    near(o.y, 5.5);
    near(o.z, 0);
  });
  it('a 180° queda detrás del jugador', () => {
    const o = orbitOffset(base, Math.PI);
    near(o.x, 0);
    near(o.z, -7);
  });
  it('la distancia horizontal no cambia con el giro', () => {
    for (const yaw of [0.4, 1.7, 3.3]) {
      const o = orbitOffset(base, yaw);
      near(Math.hypot(o.x, o.z), 7);
    }
  });
});

describe('viewDirection: la fila de la hoja de sprites según la cámara', () => {
  it('con la cámara sin girar es la misma fila', () => {
    for (let row = 0; row < 8; row++) expect(viewDirection(row, 0)).toBe(row);
  });
  it('quien camina hacia la cámara se ve de frente (fila 0) aunque la cámara esté a +x', () => {
    // hacia +x (fila 2 en el mundo) es hacia la cámara cuando esta está en +x
    expect(viewDirection(2, Math.PI / 2)).toBe(0);
  });
  it('a 90° de giro, quien se aleja de la cámara (hacia -x, fila 6) se ve de espaldas (fila 4)', () => {
    expect(viewDirection(6, Math.PI / 2)).toBe(4);
  });
  it('siempre devuelve una fila válida (0 a 7), también con giros negativos o de varias vueltas', () => {
    for (const yaw of [-7, -3.1, -0.2, 0.2, 3.1, 9.4, 40]) {
      for (let row = 0; row < 8; row++) {
        const v = viewDirection(row, yaw);
        expect(Number.isInteger(v)).toBe(true);
        expect(v).toBeGreaterThanOrEqual(0);
        expect(v).toBeLessThan(8);
      }
    }
  });
  it('media vuelta invierte la fila (arriba ↔ abajo, izquierda ↔ derecha)', () => {
    for (let row = 0; row < 8; row++) expect(viewDirection(row, Math.PI)).toBe((row + 4) % 8);
  });
  it('un giro de 45° desplaza la fila un paso', () => {
    expect(viewDirection(0, Math.PI / 4)).toBe(7);
    expect(viewDirection(2, Math.PI / 4)).toBe(1);
  });
});

describe('facingYaw: sprite y sombra de cara a la cámara', () => {
  it('con la cámara de siempre (mira hacia -z) es 0 y sigue a la cámara al orbitar', () => {
    near(facingYaw(0, -1), 0);
    for (const yaw of [-2.5, -1.2, 0.4, 1.57, 3]) {
      // la cámara orbitada `yaw` mira hacia (-sin, -cos): el giro que se pide es ese mismo ángulo
      near((facingYaw(-Math.sin(yaw), -Math.cos(yaw)) * Math.PI) / 180, yaw);
    }
  });
});

describe('estado del giro', () => {
  it('rotateCamera mueve el objetivo y stepOrbit lo va alcanzando sin pasarse', () => {
    rotateCamera(1);
    expect(getYawTarget()).toBe(1);
    expect(getYaw()).toBe(0);
    stepOrbit(0.016);
    expect(getYaw()).toBeGreaterThan(0);
    expect(getYaw()).toBeLessThan(1);
    for (let i = 0; i < 200; i++) stepOrbit(0.016);
    expect(getYaw()).toBe(1);
  });
  it('resetCamera vuelve por el camino más corto (tras una vuelta y poco, no desenrolla toda la vuelta)', () => {
    rotateCamera(Math.PI * 2 + 0.3);
    for (let i = 0; i < 200; i++) stepOrbit(0.016);
    resetCamera();
    expect(getYawTarget()).toBeCloseTo(Math.PI * 2, 6);
  });
  it('resetCameraNow lo deja en 0 al instante', () => {
    rotateCamera(2);
    stepOrbit(0.5);
    resetCameraNow();
    expect(getYaw()).toBe(0);
    expect(getYawTarget()).toBe(0);
  });
});

describe('joystick táctil de la cámara', () => {
  it('stickTurn: la zona central no gira, a partir de ahí crece hasta el tope (-1 a 1)', () => {
    expect(stickTurn(0, 60)).toBe(0);
    expect(stickTurn(60 * STICK_DEAD_ZONE * 0.9, 60)).toBe(0);
    expect(stickTurn(60, 60)).toBe(1);
    expect(stickTurn(-60, 60)).toBe(-1);
    expect(stickTurn(500, 60)).toBe(1); // pulgar fuera de la base
    const mid = stickTurn(60 * 0.64, 60);
    expect(mid).toBeGreaterThan(0.4);
    expect(mid).toBeLessThan(0.6);
    expect(stickTurn(30, 60)).toBeGreaterThan(stickTurn(25, 60)); // más empuje, más giro
  });

  it('stickTurn: funciona con cualquier radio (el joystick es más pequeño en pantallas bajas)', () => {
    near(stickTurn(50, 50), 1);
    near(stickTurn(30, 60), stickTurn(25, 50));
  });

  it('a la derecha gira igual que arrastrar a la derecha con el ratón (el ángulo baja) y a la izquierda al revés', () => {
    setCameraStick(1);
    stepOrbit(0.1);
    expect(getYawTarget()).toBeCloseTo(-STICK_TURN_SPEED * 0.1, 9);
    setCameraStick(-1);
    stepOrbit(0.2);
    expect(getYawTarget()).toBeCloseTo(-STICK_TURN_SPEED * 0.1 + STICK_TURN_SPEED * 0.2, 9);
  });

  it('la velocidad es proporcional al empuje y no depende de la tasa de refresco', () => {
    setCameraStick(0.5);
    for (let i = 0; i < 60; i++) stepOrbit(1 / 60);
    const slow = getYawTarget();
    resetCameraNow();
    setCameraStick(0.5);
    for (let i = 0; i < 30; i++) stepOrbit(1 / 30);
    near(getYawTarget(), slow);
    near(slow, -0.5 * STICK_TURN_SPEED);
  });

  it('soltarlo (0) deja de girar, y el valor se recorta a -1..1', () => {
    setCameraStick(0);
    stepOrbit(1);
    expect(getYawTarget()).toBe(0);
    setCameraStick(7);
    stepOrbit(1);
    expect(getYawTarget()).toBeCloseTo(-STICK_TURN_SPEED, 9);
  });

  it('un toque corto recoloca (resetCamera) y resetCameraNow suelta el joystick', () => {
    setCameraStick(1);
    stepOrbit(0.5);
    resetCameraNow();
    stepOrbit(1);
    expect(getYawTarget()).toBe(0);
    expect(getYaw()).toBe(0);
  });
});

describe('stepActor con la cámara girada', () => {
  const map: WorldMapData = {
    width: 10,
    height: 10,
    tiles: Array.from({ length: 10 }, () => Array.from({ length: 10 }, () => 'grass' as const)),
    spawn: { tx: 5, tz: 5 },
  } as unknown as WorldMapData;
  const fresh = (): Actor => ({ x: 0, z: 0, direction: 0, moving: false });

  it('un movimiento en diagonal cualquiera mira a la fila más cercana (no solo a las diagonales exactas)', () => {
    expect(directionToward(0.1, 1)).toBe(0);
    expect(directionToward(1, 0.05)).toBe(2);
    expect(directionToward(0.7, 0.7)).toBe(1);
    expect(directionToward(-0.7, -0.7)).toBe(5);
  });

  it('arriba con la cámara a 90° desplaza hacia -x y el actor mira hacia -x (fila 6)', () => {
    const a = fresh();
    stepActor(map, a, rotateInput({ x: 0, z: -1 }, Math.PI / 2), 0.1);
    expect(a.x).toBeLessThan(0);
    near(a.z, 0);
    expect(a.direction).toBe(6);
  });

  it('con un giro cualquiera (30°) avanza a la misma velocidad que sin girar', () => {
    const a = fresh();
    const b = fresh();
    stepActor(map, a, rotateInput({ x: 0, z: -1 }, 0.5236), 0.1);
    stepActor(map, b, { x: 0, z: -1 }, 0.1);
    near(Math.hypot(a.x, a.z), Math.hypot(b.x, b.z));
  });
});

/** Un «navegador» mínimo: ventana y documento que reciben eventos, y elementos con las clases que mira el código. */
class FakeElement extends EventTarget {
  isContentEditable = false;
  constructor(public tagName = 'DIV') {
    super();
  }
}
class FakeCanvas extends FakeElement {
  constructor() {
    super('CANVAS');
  }
}

describe('ratón: botón derecho', () => {
  const g = globalThis as unknown as Record<string, unknown>;
  const saved = { window: g.window, document: g.document, HTMLElement: g.HTMLElement, HTMLCanvasElement: g.HTMLCanvasElement };
  let win: EventTarget;

  beforeEach(() => {
    win = new EventTarget();
    g.window = win;
    g.document = new EventTarget();
    g.HTMLElement = FakeElement;
    g.HTMLCanvasElement = FakeCanvas;
  });
  afterEach(() => {
    Object.assign(g, saved);
  });

  /** Dispara un evento de ratón sobre `target` (le llega a la ventana, como a un evento que sube por la página). */
  const fire = (target: unknown, type: string, init: { button?: number; buttons?: number; clientX?: number } = {}) => {
    const ev = new Event(type, { cancelable: true });
    Object.assign(ev, { button: 0, buttons: 0, clientX: 0, ...init });
    Object.defineProperty(ev, 'target', { value: target });
    // dispatchEvent devuelve false si algún escuchador llamó a preventDefault
    return win.dispatchEvent(ev);
  };
  const setup = (opts: { orbit?: boolean; menu?: boolean } = {}) => {
    const canvas = new FakeCanvas();
    const detach = attachCameraOrbit({ canOrbit: () => opts.orbit ?? true, blockMenu: () => opts.menu ?? true });
    return { canvas, detach };
  };

  it('arrastrar con el botón derecho gira la cámara (a la derecha, el mundo se lleva a la derecha)', () => {
    const { canvas, detach } = setup();
    fire(canvas, 'mousedown', { button: 2, buttons: 2, clientX: 100 });
    fire(win, 'mousemove', { buttons: 2, clientX: 160 });
    expect(getYawTarget()).toBeCloseTo(-60 * YAW_SENSITIVITY, 9);
    fire(win, 'mouseup', { button: 2, clientX: 160 });
    detach();
  });

  it('un clic derecho sin arrastrar recoloca la cámara', () => {
    const { canvas, detach } = setup();
    rotateCamera(1.2);
    fire(canvas, 'mousedown', { button: 2, buttons: 2, clientX: 50 });
    fire(win, 'mousemove', { buttons: 2, clientX: 50 + DRAG_THRESHOLD - 1 });
    fire(win, 'mouseup', { button: 2, clientX: 50 });
    expect(getYawTarget()).toBe(0);
    detach();
  });

  it('el botón izquierdo y el central no giran nada', () => {
    const { canvas, detach } = setup();
    for (const button of [0, 1]) {
      fire(canvas, 'mousedown', { button, buttons: 1 << button, clientX: 10 });
      fire(win, 'mousemove', { buttons: 1 << button, clientX: 200 });
      fire(win, 'mouseup', { button, clientX: 200 });
    }
    expect(getYawTarget()).toBe(0);
    detach();
  });

  it('no gira si no se puede (diálogo, menú o viaje) ni si el clic no empezó en el mundo', () => {
    const blocked = setup({ orbit: false });
    fire(blocked.canvas, 'mousedown', { button: 2, buttons: 2, clientX: 0 });
    fire(win, 'mousemove', { buttons: 2, clientX: 300 });
    expect(getYawTarget()).toBe(0);
    blocked.detach();

    const ok = setup();
    fire(new FakeElement('BUTTON'), 'mousedown', { button: 2, buttons: 2, clientX: 0 });
    fire(win, 'mousemove', { buttons: 2, clientX: 300 });
    expect(getYawTarget()).toBe(0);
    ok.detach();
  });

  it('si el botón ya no está pulsado al mover (se soltó fuera de la ventana), deja de girar', () => {
    const { canvas, detach } = setup();
    fire(canvas, 'mousedown', { button: 2, buttons: 2, clientX: 0 });
    fire(win, 'mousemove', { buttons: 0, clientX: 300 });
    fire(win, 'mousemove', { buttons: 2, clientX: 600 });
    expect(getYawTarget()).toBe(0);
    detach();
  });

  it('en el juego no sale el menú contextual del navegador, pero sí en campos de texto y fuera del juego', () => {
    const game = setup({ menu: true });
    expect(fire(game.canvas, 'contextmenu')).toBe(false);
    expect(fire(new FakeElement('INPUT'), 'contextmenu')).toBe(true);
    game.detach();

    const web = setup({ menu: false });
    expect(fire(web.canvas, 'contextmenu')).toBe(true);
    web.detach();
  });

  it('al dejar de escuchar ya no hace nada', () => {
    const { canvas, detach } = setup();
    detach();
    fire(canvas, 'mousedown', { button: 2, buttons: 2, clientX: 0 });
    fire(win, 'mousemove', { buttons: 2, clientX: 300 });
    expect(getYawTarget()).toBe(0);
    expect(fire(canvas, 'contextmenu')).toBe(true);
  });
});
