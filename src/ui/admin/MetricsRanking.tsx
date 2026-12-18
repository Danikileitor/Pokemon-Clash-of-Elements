import { useMemo, useState } from 'react';
import { useLang, useT } from '@/i18n';
import type { TextKey } from '@/i18n';
import type { MetricDef } from '@/data/adminMetrics';
import { filterSort, formatValue, playerPositions, ranking, type PlayerRow } from '@/ui/admin/metricsView';

const TOPS = [10, 25, 50, 0];

interface Props {
  defs: MetricDef[];
  players: PlayerRow[];
}

/** Ranking de jugadores en una métrica: puesto, nombre, valor y una barra; los empates comparten puesto. */
export function RankingView({ defs, players, onPickPlayer }: Props & { onPickPlayer: (userId: string) => void }) {
  const t = useT();
  const lang = useLang((s) => s.lang);
  const [metric, setMetric] = useState(defs.find((d) => d.key === 'battles_won')?.key ?? defs[0]?.key ?? '');
  const [top, setTop] = useState(10);
  const def = defs.find((d) => d.key === metric);
  const all = useMemo(() => ranking(players, metric), [players, metric]);
  if (!def) return null;
  const list = top === 0 ? all : all.slice(0, top);
  const best = all[0]?.value ?? 1;

  return (
    <section>
      <p className="admin__hint">{t('admin.metrics.rank.intro')}</p>
      <div className="metrics__filters">
        <label className="metrics__pick">
          {t('admin.metrics.chooseMetric')}
          <select value={metric} onChange={(e) => setMetric(e.target.value)}>
            {defs.map((d) => <option key={d.key} value={d.key}>{lang === 'es' ? d.name_es : d.name_en}</option>)}
          </select>
        </label>
        <label className="metrics__pick">
          {t('admin.metrics.rank.show')}
          <select value={top} onChange={(e) => setTop(Number(e.target.value))}>
            {TOPS.map((n) => <option key={n} value={n}>{n === 0 ? t('admin.metrics.rank.all') : t('admin.metrics.rank.topN', { n })}</option>)}
          </select>
        </label>
      </div>
      {all.length === 0 ? (
        <p className="admin__hint">{t('admin.metrics.rank.empty')}</p>
      ) : (
        <>
          <p className="admin__hint">{t('admin.metrics.rank.count', { n: all.length })}</p>
          <ol className="metrics__rank">
            {list.map((e) => (
              <li key={e.userId}>
                <button type="button" onClick={() => onPickPlayer(e.userId)}>
                  <span className={`metrics__pos${e.rank <= 3 ? ` metrics__pos--${e.rank}` : ''}`} aria-label={t('admin.metrics.rank.pos')}>{e.rank}</span>
                  <span className="metrics__who">{e.username}</span>
                  <span className="metrics__track"><span className="metrics__fill" style={{ width: `${(e.value / best) * 100}%` }} /></span>
                  <span className="metrics__val">{formatValue(e.value, def.unit, lang)}</span>
                </button>
              </li>
            ))}
          </ol>
        </>
      )}
    </section>
  );
}

/** Ficha de un jugador: todas sus métricas con su puesto en cada ranking y un enlace a sus partidas. */
export function PlayerCard({ defs, players, userId, onPick, onOpenSaves }: Props & {
  userId: string | null;
  onPick: (userId: string) => void;
  onOpenSaves: (username: string) => void;
}) {
  const t = useT();
  const lang = useLang((s) => s.lang);
  const [query, setQuery] = useState('');
  const player = players.find((p) => p.userId === userId) ?? null;
  const matches = useMemo(() => (query.trim() ? filterSort(players, query, 'username', 'asc').slice(0, 8) : []), [players, query]);
  const positions = useMemo(() => (player ? playerPositions(players, defs, player.userId) : []), [players, defs, player]);

  return (
    <section>
      <input
        className="admin__search" type="search" placeholder={t('admin.metrics.card.search')} aria-label={t('admin.metrics.card.search')}
        value={query} onChange={(e) => setQuery(e.target.value)}
      />
      {matches.length > 0 && (
        <ul className="metrics__matches">
          {matches.map((m) => (
            <li key={m.userId}><button type="button" onClick={() => { onPick(m.userId); setQuery(''); }}>{m.username}</button></li>
          ))}
        </ul>
      )}
      {!player ? (
        <p className="admin__hint">{t('admin.metrics.card.none')}</p>
      ) : (
        <div className="metrics__profile">
          <header>
            <h3>{player.username}</h3>
            <span className="admin__hint">{t('admin.metrics.lastActive')}: {new Date(player.lastActive).toLocaleString(lang)}</span>
            <button type="button" onClick={() => onOpenSaves(player.username)}>{t('admin.metrics.card.openSaves')}</button>
          </header>
          <div className="metrics__scroll">
            <table className="admin__table">
              <thead>
                <tr><th>{t('admin.metrics.metric')}</th><th>{t('admin.metrics.card.value')}</th><th>{t('admin.metrics.card.position')}</th></tr>
              </thead>
              <tbody>
                {defs.map((d, i) => {
                  const pos = positions[i];
                  const newCat = i === 0 || defs[i - 1].category !== d.category;
                  return (
                    <tr key={d.key} className={newCat ? 'metrics__cat' : undefined}>
                      <td>
                        {newCat && <small className="metrics__catname">{t(`admin.metrics.cat.${d.category}` as TextKey)}</small>}
                        {lang === 'es' ? d.name_es : d.name_en}
                      </td>
                      <td>{pos.rank === null ? '—' : formatValue(pos.value, d.unit, lang)}</td>
                      <td>{pos.rank === null ? t('admin.metrics.card.noValue') : t('admin.metrics.card.of', { pos: pos.rank, total: pos.of })}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
