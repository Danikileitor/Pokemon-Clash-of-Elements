import { useMusic } from '@/game/music';

/** Botón fijo en una esquina para silenciar o activar la música. */
export function MusicButton() {
  const enabled = useMusic((s) => s.enabled);
  const setEnabled = useMusic((s) => s.setEnabled);
  return (
    <button
      type="button"
      className="music-toggle"
      aria-pressed={enabled}
      aria-label={enabled ? 'Silenciar música' : 'Activar música'}
      title={enabled ? 'Silenciar música' : 'Activar música'}
      onClick={() => setEnabled(!enabled)}
    >
      {enabled ? '🔊' : '🔇'}
    </button>
  );
}
