import { useEffect, useRef, useState } from 'react';
import { OPTION_KEYS, QUALITIES, resolveRenderer, useGraphics, type GraphicsOptions, type GraphicsQuality } from '@/game/graphics';
import { useFx } from '@/game/fx';
import { useT } from '@/i18n';
import type { TextKey } from '@/i18n';

const QUALITY_LABEL: Record<GraphicsQuality, [TextKey, TextKey]> = {
  classic: ['graphics.classic', 'graphics.classic.hint'],
  enhanced: ['graphics.enhanced', 'graphics.enhanced.hint'],
  auto: ['graphics.auto', 'graphics.auto.hint'],
};
const OPTION_LABEL: Record<keyof GraphicsOptions, TextKey> = {
  effects: 'graphics.effects',
  particles: 'graphics.particles',
  shadows: 'graphics.shadows',
};
const LEVEL_LABEL = { off: 'graphics.level.off', low: 'graphics.level.low', medium: 'graphics.level.medium', high: 'graphics.level.high' } as const;

/**
 * Botón de gráficos junto al de idioma y el de volumen. Abre un panel con la calidad del mundo (Clásico, Mejorado o
 * Automático) y los interruptores del dibujo mejorado (efectos de pantalla, partículas y sombras). Los cambios se
 * aplican al momento y se guardan en este dispositivo.
 */
export function GraphicsButton() {
  const t = useT();
  const quality = useGraphics((s) => s.quality);
  const options = useGraphics((s) => s.options);
  const failed = useGraphics((s) => s.enhancedFailed);
  const setQuality = useGraphics((s) => s.setQuality);
  const setOption = useGraphics((s) => s.setOption);
  // el dibujo mejorado existe (si algún día se quita, aquí hay que decirlo); no se importa `renderers` para no meter el motor en la portada
  const renderer = resolveRenderer(quality, true, failed);
  const tier = useFx((s) => s.tier);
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

  const enhanced = renderer === 'enhanced';

  return (
    <div className="gfx" ref={root}>
      <button
        type="button"
        className="gfx__toggle"
        aria-expanded={open}
        aria-haspopup="true"
        aria-label={t('graphics.title')}
        title={t('graphics.title')}
        onClick={() => setOpen((o) => !o)}
      >
        ⚙️
      </button>

      {open && (
        <div className="gfx__panel" role="group" aria-label={t('graphics.title')}>
          <div className="gfx__heading">{t('graphics.quality')}</div>
          <div className="gfx__qualities" role="radiogroup" aria-label={t('graphics.quality')}>
            {QUALITIES.map((q) => (
              <button
                key={q}
                type="button"
                role="radio"
                aria-checked={quality === q}
                className={`gfx__quality${quality === q ? ' gfx__quality--on' : ''}`}
                onClick={() => setQuality(q)}
              >
                <strong>{t(QUALITY_LABEL[q][0])}</strong>
                <span>{t(QUALITY_LABEL[q][1])}</span>
              </button>
            ))}
          </div>
          {failed && quality !== 'classic' && <p className="gfx__warn">{t('graphics.failed')}</p>}

          <hr className="music__sep" />
          <div className="gfx__heading">{t('graphics.options')}</div>
          {OPTION_KEYS.map((k) => (
            <label key={k} className={`gfx__option${enhanced ? '' : ' gfx__option--off'}`}>
              <input type="checkbox" checked={options[k]} disabled={!enhanced} onChange={(e) => setOption(k, e.target.checked)} />
              {t(OPTION_LABEL[k])}
            </label>
          ))}
          {enhanced ? (
            options.effects && <p className="gfx__note">{t('graphics.level', { level: t(LEVEL_LABEL[tier]) })}</p>
          ) : (
            <p className="gfx__note">{t('graphics.classicNote')}</p>
          )}
        </div>
      )}
    </div>
  );
}
