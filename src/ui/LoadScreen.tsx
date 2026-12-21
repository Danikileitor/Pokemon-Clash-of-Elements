import { useEffect, useState } from 'react';
import { useGame } from '@/game/store';
import { loadGame } from '@/game/flow';
import { MAX_SAVES, loadSaves, type SaveSummary } from '@/data/saves';
import { loadSpeciesNames, localName, type NameSet } from '@/data/names';
import { storyStage } from '@/game/progress';
import { ZONES, isZoneId } from '@/world/zones';
import { Portrait } from '@/ui/Portrait';
import { useLang, useT } from '@/i18n';

/** «Cargar partida»: las partidas del jugador, la última jugada primero. Elegir una la abre. */
export function LoadScreen() {
  const t = useT();
  const lang = useLang((s) => s.lang);
  const setScreen = useGame((s) => s.setScreen);
  const [saves, setSaves] = useState<SaveSummary[] | null>(null);
  const [names, setNames] = useState<Map<number, NameSet> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadSaves().then((s) => { if (!cancelled) setSaves(s); }).catch((e) => { if (!cancelled) setError(e instanceof Error ? e.message : String(e)); });
    loadSpeciesNames().then((n) => { if (!cancelled) setNames(n); }).catch(() => undefined);
    return () => { cancelled = true; };
  }, []);

  // Esc vuelve a la portada
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.code === 'Escape' && !busy) setScreen('title'); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [busy, setScreen]);

  const open = (id: string) => {
    setBusy(id);
    void loadGame(id).finally(() => setBusy(null));
  };

  const stageText = (s: SaveSummary) => {
    const st = storyStage(s.flags);
    return st.kind === 'complete' ? t('load.stage.complete') : st.kind === 'start' ? t('load.stage.start') : t('load.stage.chapter', { n: st.n });
  };
  const nameOf = (s: SaveSummary) => {
    if (s.starter?.nickname) return s.starter.nickname;
    const row = s.starter ? names?.get(s.starter.speciesId) : undefined;
    return row ? localName(row, lang) : '…';
  };
  const when = (iso: string) => new Date(iso).toLocaleString(lang === 'es' ? 'es-ES' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' });

  return (
    <main className="load">
      <h2>{t('load.title')}</h2>
      {saves && <p className="load__count">{t('load.count', { n: saves.length, max: MAX_SAVES })}</p>}
      {error && <p className="title__notice" role="alert">{t('err.loadSave', { error })}</p>}
      {!saves && !error && <p>{t('common.loading')}</p>}
      {saves && saves.length === 0 && <p className="load__empty">{t('title.noSaves')}</p>}
      <ul className="load__list">
        {saves?.map((s, i) => (
          <li key={s.id}>
            <button type="button" className="load__card" disabled={busy !== null} onClick={() => open(s.id)}>
              {s.starter && <Portrait speciesId={s.starter.speciesId} size={64} className="load__portrait" />}
              <span className="load__main">
                <b>{nameOf(s)}{s.starter && <small> · {t('load.level', { n: s.starter.level })}</small>}</b>
                <span>{stageText(s)} · {isZoneId(s.zoneId) ? ZONES[s.zoneId].name[lang] : s.zoneId}</span>
                <small>{t('load.money', { n: s.money })} · {t('load.played', { when: when(s.lastPlayedAt) })}</small>
              </span>
              {i === 0 && <span className="load__badge">{t('load.latest')}</span>}
              {busy === s.id && <span className="load__badge">{t('common.loading')}</span>}
            </button>
          </li>
        ))}
      </ul>
      <button type="button" className="load__back" disabled={busy !== null} onClick={() => setScreen('title')}>{t('common.back')}</button>
    </main>
  );
}
