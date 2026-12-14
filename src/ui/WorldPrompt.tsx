import { useGame } from '@/game/store';
import { useDialogue } from '@/game/dialogue';
import { useNearby } from '@/game/worldState';
import { wantsTouchControls } from '@/game/touch';
import { useT } from '@/i18n';

/** Aviso «E · Hablar» cuando hay alguien cerca. */
export function WorldPrompt() {
  const t = useT();
  const npc = useNearby((s) => s.npcId);
  const kind = useNearby((s) => s.kind);
  const teamOpen = useGame((s) => s.teamOpen);
  const talking = useDialogue((s) => s.runner !== null);
  // En táctil el botón «Hablar» ya avisa (parpadea), así que no se repite el aviso de la tecla.
  if (!npc || teamOpen || talking || wantsTouchControls()) return null;
  return (
    <div className="world-prompt" role="status">
      <kbd>E</kbd> {t(kind === 'chest' ? 'world.open' : kind === 'switch' ? 'world.press' : 'world.talk')}
    </div>
  );
}
