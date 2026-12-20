import { useGame } from '@/game/store';
import { useLang, useT } from '@/i18n';
import { ReleasePicker } from '@/ui/battle/ReleasePicker';
import { CAST } from '@/story/cast';
import { finishGuardianRecruit, guardianSpecies, postponeGuardianRecruit } from '@/game/guardianRecruit';

/** Popup del mundo: un Guardián quiere unirse y no hay sitio; elige a quién liberar (los de la historia salen oscurecidos). */
export function GuardianRecruit() {
  const g = useGame((s) => s.guardianPick);
  const saveId = useGame((s) => s.saveId);
  const lang = useLang((s) => s.lang);
  const t = useT();
  if (!g || !saveId) return null;
  const name = CAST[g].name?.[lang] ?? g;
  return (
    <ReleasePicker
      saveId={saveId}
      incoming={{ name, level: 50, speciesId: guardianSpecies(g) }}
      onPick={(m) => {
        useGame.getState().setGuardianPick(null);
        void finishGuardianRecruit(g, m.id).catch((e) => console.error('[Guardianes]', t('battle.recruitFailed', { error: e instanceof Error ? e.message : String(e) })));
      }}
      onCancel={() => void postponeGuardianRecruit(g)}
    />
  );
}
