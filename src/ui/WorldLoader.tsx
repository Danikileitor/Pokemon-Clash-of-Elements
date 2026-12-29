import { useEffect, useState } from 'react';
import { useGame } from '@/game/store';
import { useT } from '@/i18n';
import { ZONES } from '@/world/zones';
import { loadLeadSpecies } from '@/data/party';
import { preloadSprites } from '@/lib/preload';
import { resolveRenderer, useGraphics } from '@/game/graphics';
import { MODELS_TIMEOUT_MS } from '@/engine/models/timeouts';

// El cargador de modelos arrastra PlayCanvas (3 MB): solo se descarga si hace falta, no con el menú.

const withTimeout = (p: Promise<unknown>, ms: number): Promise<unknown> =>
  Promise.race([p.catch(() => null), new Promise((resolve) => setTimeout(resolve, ms))]);

/**
 * Pantalla de «Cargando» al entrar en el mundo: espera a que estén listos los sprites del Pokémon líder
 * y de los personajes de la zona, para que nadie aparezca sin sprite y de golpe al rato.
 * Solo tapa la primera entrada de cada partida; después el mundo ya tiene todo en caché.
 */
export function WorldLoader() {
  const t = useT();
  const saveId = useGame((s) => s.saveId);
  const zoneId = useGame((s) => s.zoneId);
  const [readyFor, setReadyFor] = useState<string | null>(null);

  useEffect(() => {
    if (!saveId || readyFor === saveId) return;
    let cancelled = false;
    (async () => {
      const state = useGame.getState();
      let lead = state.leadId;
      try {
        lead = (await loadLeadSpecies(saveId)) ?? lead ?? state.starterId;
        if (lead !== null) useGame.getState().setLeadId(lead);
      } catch {
        // sin el líder se usa el inicial, que es lo que ya hay en el store
      }
      const ids = [lead ?? state.starterId, ...ZONES[zoneId].npcs.flatMap((n) => [n.speciesId, ...(n.forms ?? [])])].filter(
        (id): id is number => id != null,
      );
      // Con el dibujo mejorado, el mundo no se destapa hasta que los modelos están descargados y colocados
      const { quality, enhancedFailed } = useGraphics.getState();
      const models =
        resolveRenderer(quality, true, enhancedFailed) === 'enhanced'
          ? import('@/engine/models/loader').then(async (m) => {
              await m.preloadModelBytes();
              await m.modelsReady();
            })
          : Promise.resolve();
      await Promise.all([preloadSprites(ids), withTimeout(models, MODELS_TIMEOUT_MS + 2000)]);
      if (!cancelled) setReadyFor(saveId);
    })();
    return () => {
      cancelled = true;
    };
    // zoneId se lee al empezar la carga; viajar entre zonas no vuelve a tapar el mundo.
  }, [saveId, readyFor]);

  if (!saveId || readyFor === saveId) return null;
  return <div className="world-loader"><p>{t('common.loading')}</p></div>;
}
