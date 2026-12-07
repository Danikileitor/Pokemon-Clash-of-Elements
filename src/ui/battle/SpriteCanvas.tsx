import { useEffect, useRef, useState } from 'react';
import { loadSpriteAnim, portraitUrl, type SpriteAnim } from '@/lib/sprites';

const cache = new Map<number, Promise<SpriteAnim>>();
const loadIdle = (dexId: number) => {
  let p = cache.get(dexId);
  if (!p) {
    p = loadSpriteAnim(dexId, ['Idle']);
    p.catch(() => cache.delete(dexId));
    cache.set(dexId, p);
  }
  return p;
};

interface Props {
  dexId: number;
  /** Fila de la hoja de sprites: 3 = arriba-derecha (jugador), 7 = abajo-izquierda (enemigo). */
  direction: number;
  scale?: number;
}

/** Sprite animado (Idle) dibujado en un canvas, con los píxeles sin suavizar y apoyado en la base. */
export function SpriteCanvas({ dexId, direction, scale = 2 }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [anim, setAnim] = useState<SpriteAnim | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setAnim(null);
    setFailed(false);
    loadIdle(dexId).then(
      (a) => !cancelled && setAnim(a),
      () => !cancelled && setFailed(true),
    );
    return () => {
      cancelled = true;
    };
  }, [dexId]);

  useEffect(() => {
    const c = canvas.current;
    const ctx = c?.getContext('2d');
    if (!anim || !c || !ctx) return;
    const { image, frameWidth: fw, frameHeight: fh, durations } = anim;
    const row = anim.directions === 1 ? 0 : Math.min(direction, anim.directions - 1);
    ctx.imageSmoothingEnabled = false;

    let frame = 0;
    let timer = 0;
    const draw = () => {
      ctx.clearRect(0, 0, fw, fh);
      ctx.drawImage(image, frame * fw, row * fh, fw, fh, 0, 0, fw, fh);
      timer = window.setTimeout(() => {
        frame = (frame + 1) % durations.length;
        draw();
      }, (durations[frame] / 60) * 1000);
    };
    draw();
    return () => window.clearTimeout(timer);
  }, [anim, direction]);

  if (failed) return <img className="sprite sprite--fallback" src={portraitUrl(dexId)} alt="" draggable={false} />;
  return (
    <canvas
      ref={canvas}
      className="sprite"
      width={anim?.frameWidth ?? 1}
      height={anim?.frameHeight ?? 1}
      style={{ width: (anim?.frameWidth ?? 1) * scale, height: (anim?.frameHeight ?? 1) * scale }}
    />
  );
}
