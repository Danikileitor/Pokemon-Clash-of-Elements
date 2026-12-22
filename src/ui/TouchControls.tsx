import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { setVirtualMove } from '@/game/input';
import { resetCamera, setCameraStick, stickTurn } from '@/game/cameraOrbit';
import { pressKey } from '@/game/touch';
import { useNearby } from '@/game/worldState';
import { useT } from '@/i18n';

/** Fracción central del joystick en la que no se mueve (el radio sale del tamaño real de la base: cambia en pantallas bajas). */
const DEAD_ZONE = 0.28;

/** Un toque corto sin mover el pulgar recoloca la cámara (como el clic derecho sin arrastrar con el ratón). */
const TAP_MS = 300;

interface StickProps {
  className: string;
  /** El pulgar se movió `dx`, `dy` píxeles desde el centro (`r` = distancia, `radius` = radio de la base). */
  onMove: (dx: number, dy: number, r: number, radius: number) => void;
  onRelease: (info: { tap: boolean }) => void;
  label: string;
}

/** Base de un joystick virtual: sigue un solo dedo, dibuja el pulgar y avisa de lo que se mueve. */
function Stick({ className, onMove, onRelease, label }: StickProps) {
  const base = useRef<HTMLDivElement>(null);
  const active = useRef<number | null>(null);
  const gesture = useRef({ at: 0, moved: false });
  const [thumb, setThumb] = useState({ x: 0, y: 0 });

  const update = (e: PointerEvent) => {
    const rect = base.current!.getBoundingClientRect();
    const dx = e.clientX - (rect.left + rect.width / 2);
    const dy = e.clientY - (rect.top + rect.height / 2);
    const radius = rect.width / 2;
    const r = Math.hypot(dx, dy);
    const k = r > radius ? radius / r : 1;
    setThumb({ x: dx * k, y: dy * k });
    if (r >= radius * DEAD_ZONE) gesture.current.moved = true;
    onMove(dx, dy, r, radius);
  };
  const release = () => {
    active.current = null;
    setThumb({ x: 0, y: 0 });
    onRelease({ tap: !gesture.current.moved && Date.now() - gesture.current.at < TAP_MS });
  };

  return (
    <div
      ref={base}
      className={`touch__stick ${className}`}
      role="presentation"
      aria-label={label}
      onPointerDown={(e) => {
        if (active.current !== null) return;
        active.current = e.pointerId;
        gesture.current = { at: Date.now(), moved: false };
        e.currentTarget.setPointerCapture(e.pointerId);
        update(e);
      }}
      onPointerMove={(e) => e.pointerId === active.current && update(e)}
      onPointerUp={(e) => e.pointerId === active.current && release()}
      onPointerCancel={(e) => e.pointerId === active.current && release()}
      onContextMenu={(e) => e.preventDefault()}
    >
      <div className="touch__thumb" style={{ transform: `translate(${thumb.x}px, ${thumb.y}px)` }} />
    </div>
  );
}

/** Joystick izquierdo, de ocho direcciones: el movimiento del mundo es digital, igual que con el teclado. */
function MoveStick() {
  const t = useT();
  useEffect(() => () => setVirtualMove(0, 0), []);
  return (
    <Stick
      className="touch__stick--move"
      label={t('touch.move')}
      onMove={(dx, dy, r, radius) => {
        if (r < radius * DEAD_ZONE) return setVirtualMove(0, 0);
        // Se redondea el ángulo al múltiplo de 45° más cercano
        const step = Math.round(Math.atan2(dy, dx) / (Math.PI / 4));
        setVirtualMove(Math.round(Math.cos(step * (Math.PI / 4))), Math.round(Math.sin(step * (Math.PI / 4))));
      }}
      onRelease={() => setVirtualMove(0, 0)}
    />
  );
}

/** Joystick derecho: gira la cámara alrededor del jugador (solo en horizontal; un toque corto la recoloca). */
function CameraStick() {
  const t = useT();
  useEffect(() => () => setCameraStick(0), []);
  return (
    <Stick
      className="touch__stick--camera"
      label={t('touch.camera')}
      onMove={(dx, _dy, _r, radius) => setCameraStick(stickTurn(dx, radius))}
      onRelease={({ tap }) => {
        setCameraStick(0);
        if (tap) resetCamera();
      }}
    />
  );
}

/**
 * Controles táctiles del mundo: a la izquierda el joystick de movimiento; a la derecha el de la cámara, con los botones
 * Hablar y Saltar justo encima (el menú de equipo ya tiene su botón arriba a la izquierda).
 */
export function TouchControls() {
  const t = useT();
  const near = useNearby((s) => s.npcId !== null);
  const kind = useNearby((s) => s.kind);
  const tap = (code: 'KeyE' | 'Space') => (e: PointerEvent) => {
    e.preventDefault();
    pressKey(code);
  };
  return (
    <div className="touch" onContextMenu={(e) => e.preventDefault()}>
      <MoveStick />
      <CameraStick />
      <div className="touch__buttons">
        <button type="button" className={near ? 'touch__btn touch__btn--talk touch__btn--pulse' : 'touch__btn touch__btn--talk'} onPointerDown={tap('KeyE')}>
          {t(kind === 'chest' ? 'touch.open' : kind === 'switch' ? 'touch.press' : 'touch.talk')}
        </button>
        <button type="button" className="touch__btn touch__btn--jump" onPointerDown={tap('Space')}>
          {t('touch.jump')}
        </button>
      </div>
    </div>
  );
}
