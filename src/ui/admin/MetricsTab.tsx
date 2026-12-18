import { useEffect, useMemo, useState } from 'react';
import { useLang, useT } from '@/i18n';
import type { TextKey } from '@/i18n';
import {
  fetchDaily, fetchMetricDefs, fetchPlayerMetrics, fetchUsernames, MAX_ROWS,
  type DailyRow, type MetricDef,
} from '@/data/adminMetrics';
import { PlayerCard, RankingView } from '@/ui/admin/MetricsRanking';
import {
  activePlayers, buildPlayers, computeTotals, dailySeries, filterSort, formatValue, pageCount, paginate, visibleDefs,
  type PlayerRow, type SortKey,
} from '@/ui/admin/metricsView';

const PAGE_SIZE = 25;
const DAYS = 14;

type Sub = 'global' | 'ranking' | 'player';
const SUBS: Sub[] = ['global', 'ranking', 'player'];

/** Métricas de todos los jugadores: registro global, ranking por métrica y ficha de cada jugador. */
export function MetricsTab({ onOpenSaves }: { onOpenSaves: (username: string) => void }) {
  const t = useT();
  const lang = useLang((s) => s.lang);
  const [defs, setDefs] = useState<MetricDef[] | null>(null);
  const [players, setPlayers] = useState<PlayerRow[]>([]);
  const [daily, setDaily] = useState<DailyRow[]>([]);
  const [truncated, setTruncated] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sub, setSub] = useState<Sub>('global');
  const [picked, setPicked] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const [d, rows, dl] = await Promise.all([fetchMetricDefs(), fetchPlayerMetrics(), fetchDaily(DAYS + 1)]);
        const names = await fetchUsernames([...new Set(rows.map((r) => r.user_id))]);
        if (!alive) return;
        setDefs(d);
        setPlayers(buildPlayers(rows, names));
        setDaily(dl);
        setTruncated(rows.length >= MAX_ROWS);
      } catch (e) {
        if (alive) setError(e instanceof Error ? e.message : String(e));
      }
    })();
    return () => { alive = false; };
  }, []);

  const shown = useMemo(() => (defs ? visibleDefs(defs) : []), [defs]);
  const totals = useMemo(() => computeTotals(shown, players), [shown, players]);
  const name = (d: MetricDef) => (lang === 'es' ? d.name_es : d.name_en);
  const fmt = (v: number, d: MetricDef) => formatValue(v, d.unit, lang);

  if (error) return <p className="admin__msg admin__msg--error">{error}</p>;
  if (!defs) return <p>{t('common.loading')}</p>;
  if (players.length === 0) return <p className="admin__hint">{t('admin.metrics.empty')}</p>;

  const byKey = new Map(totals.map((x) => [x.key, x]));
  const defOf = (k: string) => shown.find((d) => d.key === k);
  const playTime = defOf('play_seconds');
  const wins = defOf('battles_won');

  return (
    <div className="metrics">
      <nav className="metrics__subtabs" role="tablist">
        {SUBS.map((id) => (
          <button
            key={id} type="button" role="tab" aria-selected={sub === id}
            className={sub === id ? 'metrics__subtab metrics__subtab--on' : 'metrics__subtab'}
            onClick={() => setSub(id)}
          >
            {t(`admin.metrics.sub.${id}` as TextKey)}
          </button>
        ))}
      </nav>
      {truncated && <p className="admin__msg admin__msg--error">{t('admin.metrics.truncated', { n: MAX_ROWS })}</p>}
      {sub === 'ranking' && <RankingView defs={shown} players={players} onPickPlayer={(id) => { setPicked(id); setSub('player'); }} />}
      {sub === 'player' && <PlayerCard defs={shown} players={players} userId={picked} onPick={setPicked} onOpenSaves={onOpenSaves} />}
      {sub === 'global' && (
        <>
      <p className="admin__hint">{t('admin.metrics.intro')}</p>

      <div className="metrics__cards">
        <Card label={t('admin.metrics.players')} value={players.length.toLocaleString(lang)} />
        <Card label={t('admin.metrics.active')} value={activePlayers(players, Date.now()).toLocaleString(lang)} />
        {playTime && <Card label={t('admin.metrics.playTime')} value={fmt(byKey.get(playTime.key)?.total ?? 0, playTime)} />}
        {wins && <Card label={t('admin.metrics.battles')} value={fmt(byKey.get(wins.key)?.total ?? 0, wins)} />}
      </div>

      <h3>{t('admin.metrics.global')}</h3>
      <div className="metrics__scroll">
        <table className="admin__table">
          <thead>
            <tr>
              <th>{t('admin.metrics.metric')}</th><th>{t('admin.metrics.total')}</th><th>{t('admin.metrics.playersCol')}</th>
              <th>{t('admin.metrics.average')}</th><th>{t('admin.metrics.leader')}</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((d, i) => {
              const x = byKey.get(d.key)!;
              const newCat = i === 0 || shown[i - 1].category !== d.category;
              return (
                <tr key={d.key} className={newCat ? 'metrics__cat' : undefined}>
                  <td>
                    {newCat && <small className="metrics__catname">{t(`admin.metrics.cat.${d.category}` as TextKey)}</small>}
                    {name(d)}
                  </td>
                  <td>{fmt(x.total, d)}{d.kind === 'max' && <small> ({t('admin.metrics.best')})</small>}</td>
                  <td>{x.players}</td>
                  <td>{x.players ? fmt(x.average, d) : '—'}</td>
                  <td>{x.topUser ? `${x.topUser} · ${fmt(x.topValue, d)}` : '—'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <Evolution defs={shown.filter((d) => d.kind === 'sum')} daily={daily} />
      <PlayersTable defs={shown} players={players} />
        </>
      )}
    </div>
  );
}

function Card({ label, value }: { label: string; value: string }) {
  return (
    <div className="metrics__card">
      <strong>{value}</strong>
      <span>{label}</span>
    </div>
  );
}

/** Barras de un día cada una con el total global de la métrica elegida. */
function Evolution({ defs, daily }: { defs: MetricDef[]; daily: DailyRow[] }) {
  const t = useT();
  const lang = useLang((s) => s.lang);
  const [metric, setMetric] = useState(defs.find((d) => d.key === 'battles_won')?.key ?? defs[0]?.key ?? '');
  const def = defs.find((d) => d.key === metric);
  const series = useMemo(() => dailySeries(daily, metric, DAYS, Date.now()), [daily, metric]);
  const max = Math.max(1, ...series.map((s) => s.total));
  if (!def) return null;
  return (
    <section>
      <h3>{t('admin.metrics.evolution')}</h3>
      <label className="metrics__pick">
        {t('admin.metrics.chooseMetric')}
        <select value={metric} onChange={(e) => setMetric(e.target.value)}>
          {defs.map((d) => <option key={d.key} value={d.key}>{lang === 'es' ? d.name_es : d.name_en}</option>)}
        </select>
      </label>
      <p className="admin__hint">{t('admin.metrics.days', { n: DAYS })}</p>
      <div className="metrics__bars" role="img" aria-label={t('admin.metrics.evolution')}>
        {series.map((s) => (
          <div key={s.day} className="metrics__bar" title={`${s.day}: ${formatValue(s.total, def.unit, lang)}`}>
            <span className="metrics__bar-fill" style={{ height: `${(s.total / max) * 100}%` }} />
            <small>{s.day.slice(5)}</small>
          </div>
        ))}
      </div>
    </section>
  );
}

/** Jugadores × métricas con búsqueda, orden por cualquier columna y paginación. */
function PlayersTable({ defs, players }: { defs: MetricDef[]; players: PlayerRow[] }) {
  const t = useT();
  const lang = useLang((s) => s.lang);
  const [query, setQuery] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('lastActive');
  const [dir, setDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(0);

  const rows = useMemo(() => filterSort(players, query, sortKey, dir), [players, query, sortKey, dir]);
  const pages = pageCount(rows.length, PAGE_SIZE);
  const current = Math.min(page, pages - 1);
  const sortBy = (k: SortKey) => {
    if (k === sortKey) setDir(dir === 'asc' ? 'desc' : 'asc');
    else { setSortKey(k); setDir(k === 'username' ? 'asc' : 'desc'); }
    setPage(0);
  };
  const arrow = (k: SortKey) => (k === sortKey ? (dir === 'asc' ? ' ▲' : ' ▼') : '');

  return (
    <section>
      <h3>{t('admin.metrics.table')}</h3>
      <input
        className="admin__search" type="search" placeholder={t('admin.metrics.search')} aria-label={t('admin.metrics.search')}
        value={query} onChange={(e) => { setQuery(e.target.value); setPage(0); }}
      />
      <p className="admin__hint">{t('admin.metrics.count', { shown: rows.length, total: players.length })}</p>
      <div className="metrics__scroll">
        <table className="admin__table">
          <thead>
            <tr>
              <th><button type="button" className="metrics__sort" onClick={() => sortBy('username')}>{t('admin.metrics.player')}{arrow('username')}</button></th>
              {defs.map((d) => (
                <th key={d.key}><button type="button" className="metrics__sort" onClick={() => sortBy(d.key)}>{lang === 'es' ? d.name_es : d.name_en}{arrow(d.key)}</button></th>
              ))}
              <th><button type="button" className="metrics__sort" onClick={() => sortBy('lastActive')}>{t('admin.metrics.lastActive')}{arrow('lastActive')}</button></th>
            </tr>
          </thead>
          <tbody>
            {paginate(rows, current, PAGE_SIZE).map((p) => (
              <tr key={p.userId}>
                <td>{p.username}</td>
                {defs.map((d) => <td key={d.key}>{p.values[d.key] ? formatValue(p.values[d.key], d.unit, lang) : '—'}</td>)}
                <td>{new Date(p.lastActive).toLocaleString(lang)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="admin__buttons metrics__pager">
        <button type="button" disabled={current === 0} onClick={() => setPage(current - 1)}>{t('admin.metrics.prev')}</button>
        <span>{t('admin.metrics.page', { n: current + 1, total: pages })}</span>
        <button type="button" disabled={current >= pages - 1} onClick={() => setPage(current + 1)}>{t('admin.metrics.next')}</button>
      </div>
    </section>
  );
}
