import { useEffect, useRef, useState } from 'react';
import { useMusic } from '@/game/music';
import { CHANNELS, type Channel } from '@/game/volumeMix';
import { sfx } from '@/game/sfx';
import { playCry } from '@/game/cries';
import { useT } from '@/i18n';
import type { TextKey } from '@/i18n';

/** Sonido de muestra al soltar una barra, para oír cómo ha quedado esa categoría (la música ya suena sola). */
const SAMPLE: Record<Channel, (() => void) | null> = {
  music: null,
  sfx: () => sfx.cue('item'),
  cries: () => playCry(25), // Pikachu
};

const LABEL: Record<Channel, TextKey> = { music: 'volume.music', sfx: 'volume.sfx', cries: 'volume.cries' };

/**
 * Botón de volumen en una esquina. Al pulsarlo se abre un panel con el volumen general y una barra por categoría
 * (música, efectos y gritos de los Pokémon), más el botón de silencio.
 */
export function MusicButton() {
  const t = useT();
  const enabled = useMusic((s) => s.enabled);
  const volume = useMusic((s) => s.volume);
  const levels = useMusic((s) => s.levels);
  const setEnabled = useMusic((s) => s.setEnabled);
  const setVolume = useMusic((s) => s.setVolume);
  const setLevel = useMusic((s) => s.setLevel);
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
  const wake = (v: number) => {
    if (!enabled && v > 0) setEnabled(true); // mover una barra reactiva el sonido
  };
  const slider = (id: string, label: string, value: number, onChange: (v: number) => void, onRelease?: () => void) => (
    <div className="music__row" key={id}>
      <label className="music__label" htmlFor={id}>
        {label} <span>{Math.round(value * 100)} %</span>
      </label>
      <input
        id={id}
        type="range"
        min={0}
        max={100}
        value={Math.round(value * 100)}
        onChange={(e) => onChange(Number(e.target.value) / 100)}
        onPointerUp={onRelease}
        onKeyUp={(e) => e.key.startsWith('Arrow') && onRelease?.()}
      />
    </div>
  );

  return (
    <div className="music" ref={root}>
      <button
        type="button"
        className="music__toggle"
        aria-expanded={open}
        aria-haspopup="true"
        aria-label={t('volume.title')}
        title={t('volume.title')}
        onClick={() => setOpen((o) => !o)}
      >
        {silent ? '🔇' : volume < 0.5 ? '🔉' : '🔊'}
      </button>

      {open && (
        <div className="music__panel" role="group" aria-label={t('volume.title')}>
          {slider('vol-master', t('volume.master'), volume, (v) => { setVolume(v); wake(v); })}
          <hr className="music__sep" />
          {CHANNELS.map((c) =>
            slider(`vol-${c}`, t(LABEL[c]), levels[c], (v) => { setLevel(c, v); wake(v); }, () => SAMPLE[c]?.()),
          )}
          <button type="button" className="music__mute" aria-pressed={!enabled} onClick={() => setEnabled(!enabled)}>
            {enabled ? t('volume.mute') : t('volume.unmute')}
          </button>
        </div>
      )}
    </div>
  );
}
