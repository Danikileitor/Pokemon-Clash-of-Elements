import { useEffect, useState } from 'react';
import { Portrait } from '@/ui/Portrait';
import { useT } from '@/i18n';
import { loadPartyInfo, type PartyMemberInfo } from '@/data/party';
import { releaseBlock } from '@/battle/recruit';
import { PLAYER_ACTIVE } from '@/battle/engine';

interface Props {
  saveId: string;
  incoming: { name: string; level: number; speciesId: number };
  /** El jugador ha elegido a quién liberar. */
  onPick: (member: PartyMemberInfo) => void;
  /** No reclutar a nadie y no liberar nada. */
  onCancel: () => void;
}

/**
 * Popup con todo el equipo y la reserva para elegir a quién liberar y dejar sitio al nuevo Pokémon.
 * Los que no se pueden liberar (el inicial, los de la historia) salen con el retrato oscurecido.
 */
export function ReleasePicker({ saveId, incoming, onPick, onCancel }: Props) {
  const t = useT();
  const [team, setTeam] = useState<PartyMemberInfo[] | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadPartyInfo(saveId)
      .then((list) => !cancelled && setTeam(list))
      .catch((e) => !cancelled && setError(e instanceof Error ? e.message : String(e)));
    return () => {
      cancelled = true;
    };
  }, [saveId]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onCancel]);

  const chosen = team?.find((m) => m.id === selected) ?? null;

  return (
    <div className="releasepick" role="dialog" aria-modal="true" aria-label={t('recruit.pickTitle')}>
      <div className="releasepick__panel">
        <h2>{t('recruit.pickTitle')}</h2>
        <p className="releasepick__sub">{t('recruit.pickSub', { name: incoming.name, level: incoming.level })}</p>
        <div className="releasepick__incoming">
          <Portrait speciesId={incoming.speciesId} size={56} />
          <span>{incoming.name} · {t('level.short', { level: incoming.level })}</span>
        </div>
        {error && <p className="releasepick__error">{error}</p>}
        {!team && !error && <p className="releasepick__sub">{t('common.loading')}</p>}
        {team && (
          <div className="releasepick__grid">
            {team.map((m) => {
              const block = releaseBlock(m);
              const reason = block === 'starter' ? t('team.releaseStarter') : block === 'story' ? t('team.releaseStory') : null;
              return (
                <button
                  key={m.id}
                  type="button"
                  disabled={block !== null}
                  aria-pressed={m.id === selected}
                  title={reason ?? undefined}
                  className={`releasepick__card ${m.id === selected ? 'releasepick__card--on' : ''} ${block ? 'releasepick__card--locked' : ''} ${m.slot >= PLAYER_ACTIVE ? 'releasepick__card--reserve' : ''}`}
                  onClick={() => setSelected(m.id)}
                >
                  <Portrait speciesId={m.speciesId} size={56} hp={m.hp} maxHp={m.stats.hp} status={m.status} />
                  <b>{m.name}</b>
                  <small>{t('level.short', { level: m.level })}</small>
                  <small>{m.slot < PLAYER_ACTIVE ? t('recruit.active') : t('recruit.reserve')}</small>
                  {block && <small className="releasepick__lock">🔒</small>}
                </button>
              );
            })}
          </div>
        )}
        <div className="releasepick__actions">
          <button type="button" disabled={!chosen} onClick={() => chosen && onPick(chosen)}>
            {chosen ? t('recruit.confirm', { released: chosen.name, name: incoming.name }) : t('recruit.choose')}
          </button>
          <button type="button" className="secondary" onClick={onCancel}>{t('recruit.cancel', { name: incoming.name })}</button>
        </div>
      </div>
    </div>
  );
}
