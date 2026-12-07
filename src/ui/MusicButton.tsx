import { useEffect, useRef, useState } from 'react';
import { useMusic } from '@/game/music';

/** Botón de música en una esquina. Al pulsarlo se abre un panel debajo con el volumen y el silencio. */
export function MusicButton() {
  const enabled = useMusic((s) => s.enabled);
  const volume = useMusic((s) => s.volume);
  const setEnabled = useMusic((s) => s.setEnabled);
  const setVolume = useMusic((s) => s.setVolume);
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  // Se cierra al pulsar fuera o con Escape.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const silent = !enabled || volume === 0;
  const percent = Math.round(volume * 100);

  return (
    <div className="music" ref={root}>
      <button
        type="button"
        className="music__toggle"
        aria-expanded={open}
        aria-haspopup="true"
        aria-label="Música"
        title="Música"
        onClick={() => setOpen((o) => !o)}
      >
        {silent ? '🔇' : volume < 0.5 ? '🔉' : '🔊'}
      </button>

      {open && (
        <div className="music__panel" role="group" aria-label="Volumen de la música">
          <label className="music__label" htmlFor="music-volume">
            Volumen <span>{enabled ? `${percent} %` : 'silenciado'}</span>
          </label>
          <input
            id="music-volume"
            type="range"
            min={0}
            max={100}
            value={percent}
            onChange={(e) => {
              const v = Number(e.target.value) / 100;
              setVolume(v);
              if (!enabled && v > 0) setEnabled(true); // mover la barra reactiva el sonido
            }}
          />
          <button type="button" className="music__mute" aria-pressed={!enabled} onClick={() => setEnabled(!enabled)}>
            {enabled ? '🔇 Silenciar' : '🔊 Activar sonido'}
          </button>
        </div>
      )}
    </div>
  );
}
