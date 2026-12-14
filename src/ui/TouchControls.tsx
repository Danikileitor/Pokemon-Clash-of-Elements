import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { setVirtualMove } from '@/game/input';
import { pressKey } from '@/game/touch';
import { useNearby } from '@/game/worldState';
import { useT } from '@/i18n';

/** Radio del joystick (px) y fracción central en la que no se mueve. */
const RADIUS = 60;
const DEAD_ZONE = 0.28;

/** Joystick virtual de ocho direcciones: el movimiento del mundo es digital, igual que con el teclado. */
function Joystick() {
  const base = useRef<HTMLDivElement>(null);
  const active = useRef<number | null>(null);
  const [thumb, setThumb] = useState({ x: 0, y: 0 });

  useEffect(() => () => setVirtualMove(0, 0), []);

  const update = (e: PointerEvent) => {
    const rect = base.current!.getBoundingClientRect();
    const dx = e.clientX - (rect.left + rect.width / 2);
    const dy = e.clientY - (rect.top + rect.height / 2);
    const r = Math.hypot(dx, dy);
    const k = r > RADIUS ? RADIUS / r : 1;
    setThumb({ x: dx * k, y: dy * k });
    if (r < RADIUS * DEAD_ZONE) return setVirtualMove(0, 0);
    // Se redondea el ángulo al múltiplo de 45° más cercano
    const step = Math.round(Math.atan2(dy, dx) / (Math.PI / 4));
    setVirtualMove(Math.round(Math.cos(step * (Math.PI / 4))), Math.round(Math.sin(step * (Math.PI / 4))));
  };
  const release = () => {
    active.current = null;
    setThumb({ x: 0, y: 0 });
    setVirtualMove(0, 0);
  };

  return (
    <div
      ref={base}
      className="touch__stick"
      onPointerDown={(e) => {
        if (active.current !== null) return;
        active.current = e.pointerId;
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

/** Controles táctiles del mundo: joystick, Hablar y Saltar (el menú de equipo ya tiene su botón arriba a la izquierda). */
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
      <Joystick />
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
