import { useEffect } from 'react';
import { Color, FOG_LINEAR, FOG_NONE, type Entity as PcEntity } from 'playcanvas';
import { useApp } from '@playcanvas/react/hooks';
import type { ZoneId } from '@/world/zones';
import { SHADOW_DISTANCE, lookFor, shadowResolution } from '@/world/look';
import { useRenderer } from '@/engine/renderers';
import { wantsTouchControls } from '@/game/touch';
import { useGraphics } from '@/game/graphics';

/**
 * Aplica el ambiente de la zona a la escena: cielo, luz ambiente, sol, niebla y sombras. Con el dibujo clásico pone
 * siempre el aspecto de siempre, así que cambiar de calidad (o caer al clásico por un fallo) deja el juego como estaba.
 */
export function Atmosphere({ zone }: { zone: ZoneId }) {
  const app = useApp();
  const renderer = useRenderer();
  const shadowsOn = useGraphics((s) => s.options.shadows);

  useEffect(() => {
    const look = { ...lookFor(zone, renderer) };
    if (!shadowsOn) look.shadows = false;
    const apply = () => {
      const scene = app.scene;
      scene.ambientLight = new Color(look.ambient[0], look.ambient[1], look.ambient[2]);

      const camera = (app.root.findByName('MainCamera') as PcEntity | null)?.camera;
      if (camera) camera.clearColor = new Color().fromString(look.sky);

      if (look.fog) {
        scene.fog.type = FOG_LINEAR;
        scene.fog.color = new Color().fromString(look.fog.color);
        scene.fog.start = look.fog.start;
        scene.fog.end = look.fog.end;
      } else {
        scene.fog.type = FOG_NONE;
      }

      const sun = app.root.findByName('Sun') as PcEntity | null;
      if (sun?.light) {
        sun.setEulerAngles(look.sun.pitch, look.sun.yaw, 0);
        sun.light.color = new Color().fromString(look.sun.color);
        sun.light.intensity = look.sun.intensity;
        sun.light.castShadows = look.shadows;
        if (look.shadows) {
          sun.light.shadowResolution = shadowResolution(wantsTouchControls());
          sun.light.shadowDistance = SHADOW_DISTANCE;
          sun.light.shadowBias = 0.2;
          sun.light.normalOffsetBias = 0.05;
        }
      }
      app.renderNextFrame = true;
    };
    // La cámara y el sol los crea React a la vez que este componente y puede volver a aplicar sus propiedades al montarlos
    // (también al montar dos veces en desarrollo): se reaplica el ambiente durante los primeros fotogramas, que es barato,
    // y así queda el último en ganar.
    let frames = 0;
    const settle = () => {
      apply();
      if (++frames >= 45) app.off('update', settle);
    };
    apply();
    app.on('update', settle);
    return () => {
      app.off('update', settle);
    };
  }, [app, zone, renderer, shadowsOn]);

  return null;
}
