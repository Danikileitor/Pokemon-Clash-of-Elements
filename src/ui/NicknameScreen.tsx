import { KeyText } from '@/ui/KeyText';
import { useEffect, useState, type FormEvent } from 'react';
import { useGame } from '@/game/store';
import { wantsTouchControls } from '@/game/touch';
import { cleanNickname, loadPartyInfo, NICKNAME_MAX, saveNickname, type PartyMemberInfo } from '@/data/party';
import { Portrait } from '@/ui/Portrait';
import { useT } from '@/i18n';

/** Tras el cuestionario: el jugador (que es su Pokémon inicial) elige un mote, o se queda con el nombre de la especie. */
export function NicknameScreen() {
  const saveId = useGame((s) => s.saveId);
  const starterId = useGame((s) => s.starterId);
  const setScreen = useGame((s) => s.setScreen);
  const setHeroName = useGame((s) => s.setHeroName);
  const t = useT();

  const [member, setMember] = useState<PartyMemberInfo | null>(null);
  const [nick, setNick] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!saveId) return;
    loadPartyInfo(saveId).then(
      (info) => setMember(info.find((m) => m.speciesId === starterId) ?? info[0] ?? null),
      (e) => setError(e instanceof Error ? e.message : String(e)),
    );
  }, [saveId, starterId]);

  const finish = async (name: string | null) => {
    if (!member) return;
    setBusy(true);
    setError(null);
    try {
      const saved = name ? await saveNickname(member.id, name) : null;
      setHeroName(saved ?? member.speciesName);
      setScreen('world');
    } catch (e) {
      setError(t('team.saveError', { error: e instanceof Error ? e.message : String(e) }));
      setBusy(false);
    }
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    void finish(cleanNickname(nick));
  };

  return (
    <main className="quiz nickname">
      <h2>{t('nickname.title')}</h2>
      {member ? (
        <>
          <Portrait speciesId={member.speciesId} size={128} hp={1} maxHp={1} className="nickname__portrait" />
          <p className="quiz__count"><KeyText text={t(wantsTouchControls() ? 'nickname.subTouch' : 'nickname.sub', { species: member.speciesName })} /></p>
          <form className="quiz__form" onSubmit={submit}>
            <input
              type="text"
              placeholder={member.speciesName}
              value={nick}
              maxLength={NICKNAME_MAX}
              autoFocus
              onChange={(e) => setNick(e.target.value)}
              aria-label={t('nickname.label')}
            />
            <small>{t('nickname.hint', { max: NICKNAME_MAX })}</small>
            <button type="submit" disabled={busy || !cleanNickname(nick)}>
              {busy ? t('common.saving') : t('nickname.confirm')}
            </button>
          </form>
          <button className="secondary" onClick={() => void finish(null)} disabled={busy}>
            {t('nickname.skip', { species: member.speciesName })}
          </button>
        </>
      ) : (
        !error && <p>{t('common.loading')}</p>
      )}
      {error && <p className="quiz__msg quiz__msg--error" role="alert">{error}</p>}
    </main>
  );
}
