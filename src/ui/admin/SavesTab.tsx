import { useEffect, useMemo, useState } from 'react';
import { useT } from '@/i18n';
import { localName, loadSpeciesNames, type NameSet } from '@/data/names';
import { listSaves, LIST_LIMIT, type AdminSaveRow } from '@/data/adminSaves';
import { matchesSearch } from '@/ui/admin/saveEdit';
import { SaveDetail } from '@/ui/admin/SaveDetail';

/** Lista de partidas de todos los jugadores, con búsqueda; al elegir una se abre su detalle editable. */
export function SavesTab({ initialQuery = '' }: { initialQuery?: string }) {
  const t = useT();
  const [saves, setSaves] = useState<AdminSaveRow[] | null>(null);
  const [names, setNames] = useState<Map<number, NameSet>>(new Map());
  const [query, setQuery] = useState(initialQuery);
  const [selected, setSelected] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reload = () =>
    listSaves().then(setSaves).catch((e) => setError(e instanceof Error ? e.message : String(e)));
  useEffect(() => {
    void reload();
    loadSpeciesNames().then(setNames).catch(() => undefined);
  }, []);

  const speciesName = (id: number | null) => (id !== null && names.get(id) ? localName(names.get(id)!) : id === null ? '—' : `#${id}`);
  const shown = useMemo(
    () => (saves ?? []).filter((s) => matchesSearch([s.username, s.player_name, speciesName(s.starter_species_id), s.zone_id], query)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [saves, query, names],
  );

  if (error) return <p className="admin__msg admin__msg--error">{error}</p>;
  if (!saves) return <p>{t('common.loading')}</p>;

  if (selected) {
    return (
      <SaveDetail
        id={selected}
        names={names}
        onBack={() => { setSelected(null); void reload(); }}
        onDeleted={() => { setSelected(null); void reload(); }}
      />
    );
  }

  return (
    <div>
      <input
        className="admin__search"
        type="search"
        placeholder={t('admin.saves.search')}
        aria-label={t('admin.saves.search')}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <p className="admin__hint">
        {t('admin.saves.count', { shown: shown.length, total: saves.length })}
        {saves.length >= LIST_LIMIT && ` ${t('admin.saves.limit', { n: LIST_LIMIT })}`}
      </p>
      {shown.length === 0 ? (
        <p className="admin__hint">{t('admin.saves.none')}</p>
      ) : (
        <table className="admin__table admin__table--click">
          <thead>
            <tr>
              <th>{t('admin.saves.user')}</th><th>{t('admin.saves.player')}</th><th>{t('admin.saves.starter')}</th>
              <th>{t('admin.saves.zone')}</th><th>{t('admin.saves.money')}</th><th>{t('admin.saves.updated')}</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((s) => (
              <tr key={s.id} tabIndex={0} onClick={() => setSelected(s.id)} onKeyDown={(e) => e.key === 'Enter' && setSelected(s.id)}>
                <td>{s.username ?? '—'}</td><td>{s.player_name}</td><td>{speciesName(s.starter_species_id)}</td>
                <td>{s.zone_id}</td><td>{s.money}</td><td>{new Date(s.updated_at).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

