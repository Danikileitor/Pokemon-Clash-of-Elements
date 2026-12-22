import { useEffect, useState } from 'react';
import { useGame } from '@/game/store';
import { loadGame } from '@/game/flow';
import { MAX_SAVES, deleteSave, loadSaves, type SaveSummary } from '@/data/saves';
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
  // La partida cuyo borrado se está confirmando (nunca se borra sin pasar por el diálogo)
  const [confirming, setConfirming] = useState<SaveSummary | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadSaves().then((s) => { if (!cancelled) setSaves(s); }).catch((e) => { if (!cancelled) setError(e instanceof Error ? e.message : String(e)); });
    loadSpeciesNames().then((n) => { if (!cancelled) setNames(n); }).catch(() => undefined);
    return () => { cancelled = true; };
  }, []);

  // Esc cierra el diálogo de borrar si está abierto; si no, vuelve a la portada
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== 'Escape' || busy || deleting) return;
      if (confirming) setConfirming(null);
      else setScreen('title');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [busy, deleting, confirming, setScreen]);

  const open = (id: string) => {
    setBusy(id);
    void loadGame(id).finally(() => setBusy(null));
  };

  const remove = () => {
    if (!confirming) return;
    const target = confirming;
    setDeleting(true);
    setDeleteError(null);
    deleteSave(target.id)
      .then(() => setSaves((list) => (list ? list.filter((s) => s.id !== target.id) : list)))
      .catch((e) => setDeleteError(e instanceof Error ? e.message : String(e)))
      .finally(() => { setDeleting(false); setConfirming(null); });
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
      {deleteError && <p className="title__notice" role="alert">{t('err.deleteSave', { error: deleteError })}</p>}
      {!saves && !error && <p>{t('common.loading')}</p>}
      {saves && saves.length === 0 && <p className="load__empty">{t('title.noSaves')}</p>}
      <ul className="load__list">
        {saves?.map((s, i) => (
          <li key={s.id} className="load__row">
            <button type="button" className="load__card" disabled={busy !== null || deleting} onClick={() => open(s.id)}>
              {s.starter && <Portrait speciesId={s.starter.speciesId} size={64} className="load__portrait" />}
              <span className="load__main">
                <b>{nameOf(s)}{s.starter && <small> · {t('load.level', { n: s.starter.level })}</small>}</b>
                <span>{stageText(s)} · {isZoneId(s.zoneId) ? ZONES[s.zoneId].name[lang] : s.zoneId}</span>
                <small>{t('load.money', { n: s.money })} · {t('load.played', { when: when(s.lastPlayedAt) })}</small>
              </span>
              {i === 0 && <span className="load__badge">{t('load.latest')}</span>}
              {busy === s.id && <span className="load__badge">{t('common.loading')}</span>}
            </button>
            <button
              type="button"
              className="load__trash"
              aria-label={t('load.delete', { name: nameOf(s) })}
              title={t('load.delete', { name: nameOf(s) })}
              disabled={busy !== null || deleting}
              onClick={() => setConfirming(s)}
            >
              <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 6h18" /><path d="M8 6V4h8v2" /><path d="M6 6l1 14h10l1-14" /><path d="M10 11v6" /><path d="M14 11v6" />
              </svg>
            </button>
          </li>
        ))}
      </ul>
      {confirming && (
        <div className="load__overlay" role="presentation">
          <div className="load__confirm" role="alertdialog" aria-modal="true" aria-labelledby="load-del-title" aria-describedby="load-del-body">
            <h3 id="load-del-title">{t('load.deleteTitle')}</h3>
            <p id="load-del-body">{t('load.deleteBody', { name: nameOf(confirming), stage: stageText(confirming) })}</p>
            <div className="load__confirm-actions">
              <button type="button" className="load__confirm-cancel" autoFocus disabled={deleting} onClick={() => setConfirming(null)}>{t('load.deleteCancel')}</button>
              <button type="button" className="danger" disabled={deleting} onClick={remove}>{deleting ? t('load.deleting') : t('load.deleteConfirm')}</button>
            </div>
          </div>
        </div>
      )}
      <button type="button" className="load__back" disabled={busy !== null || deleting} onClick={() => setScreen('title')}>{t('common.back')}</button>
    </main>
  );
}
