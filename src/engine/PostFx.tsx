import { useEffect } from 'react';
import { CameraFrame, type Entity as PcEntity } from 'playcanvas';
import { useApp } from '@playcanvas/react/hooks';
import { FOCUS_DISTANCE, FpsGovernor, TIER_FX, startTier, type FxTier } from '@/world/fx';
import { useGraphics } from '@/game/graphics';
import { useFx } from '@/game/fx';
import { useRenderer } from '@/engine/renderers';
import { wantsTouchControls } from '@/game/touch';
import type { ZoneId } from '@/world/zones';

function applyTier(frame: CameraFrame, tier: FxTier): void {
  const fx = TIER_FX[tier];
  frame.enabled = tier !== 'off';
  frame.vignette.enabled = fx.vignette.intensity > 0;
  frame.vignette.intensity = fx.vignette.intensity;
  frame.vignette.inner = fx.vignette.inner;
  frame.vignette.outer = fx.vignette.outer;
  frame.grading.enabled = tier !== 'off';
  frame.grading.saturation = fx.grading.saturation;
  frame.grading.contrast = fx.grading.contrast;
  frame.grading.brightness = fx.grading.brightness;
  frame.bloom.intensity = fx.bloom.intensity;
  frame.bloom.threshold = fx.bloom.threshold;
  frame.bloom.blurLevel = fx.bloom.blurLevel;
  frame.dof.enabled = fx.dof.on;
  frame.dof.focusDistance = FOCUS_DISTANCE;
  frame.dof.focusRange = fx.dof.focusRange;
  frame.dof.blurRadius = fx.dof.blurRadius;
  frame.dof.nearBlur = fx.dof.nearBlur;
}

/**
 * Los efectos de pantalla HD-2D: solo con el dibujo mejorado (el clásico se queda sin efectos, como siempre). Con
 * `Automático` un control mide los fotogramas y baja un nivel si van lentos; con `Mejorado` queda el nivel de partida.
 * Si la tarjeta gráfica no puede con ellos, se apagan sin tocar el resto del dibujo mejorado.
 */
export function PostFx({ zone }: { zone: ZoneId }) {
  const app = useApp();
  const renderer = useRenderer();
  const quality = useGraphics((s) => s.quality);
  const effects = useGraphics((s) => s.options.effects);

  useEffect(() => {
    if (renderer !== 'enhanced' || !effects) {
      useFx.getState().setTier('off');
      return;
    }
    let frame: CameraFrame | null = null;
    let dead = false;
    const governor = new FpsGovernor(startTier(wantsTouchControls()));
    const auto = quality === 'auto';

    const tick = (dt: number) => {
      if (dead) return;
      if (!frame) {
        const camera = (app.root.findByName('MainCamera') as PcEntity | null)?.camera;
        if (!camera) return;
        try {
          frame = new CameraFrame(app, camera);
          applyTier(frame, governor.tier);
          useFx.getState().setTier(governor.tier);
        } catch (e) {
          console.warn('[Gráficos] No se pudieron activar los efectos de pantalla:', e);
          dead = true;
          useFx.getState().setTier('off');
        }
        return;
      }
      if (!auto) return;
      const next = governor.push(dt);
      if (next) {
        applyTier(frame, next);
        useFx.getState().setTier(next);
        console.info(`[Gráficos] Fotogramas bajos: efectos de pantalla a nivel «${next}».`);
      }
    };
    app.on('update', tick);
    return () => {
      dead = true;
      app.off('update', tick);
      frame?.destroy();
      frame = null;
      useFx.getState().setTier('off');
      app.renderNextFrame = true;
    };
  }, [app, renderer, quality, effects, zone]);

  return null;
}
