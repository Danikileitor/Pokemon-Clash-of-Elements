import { useEffect, useState } from 'react';
import { useT } from '@/i18n';
import { fetchAdminLog, type LogRow } from '@/data/admin';

/** Registro de lo que se ha hecho desde el panel: solo se lee (no se puede editar ni borrar). */
export function LogTab() {
  const t = useT();
  const [rows, setRows] = useState<LogRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchAdminLog().then(setRows).catch((e) => setError(e instanceof Error ? e.message : String(e)));
  }, []);

  if (error) return <p className="admin__msg admin__msg--error">{error}</p>;
  if (!rows) return <p>{t('common.loading')}</p>;
  if (rows.length === 0) return <p className="admin__hint">{t('admin.log.empty')}</p>;
  return (
    <table className="admin__table">
      <thead>
        <tr><th>{t('admin.log.when')}</th><th>{t('admin.log.action')}</th><th>{t('admin.log.target')}</th><th>{t('admin.log.details')}</th></tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.id}>
            <td>{new Date(r.created_at).toLocaleString()}</td>
            <td>{r.action}</td>
            <td>{r.target_type ? `${r.target_type}: ${r.target_id ?? ''}` : '—'}</td>
            <td><code>{r.details ? JSON.stringify(r.details) : ''}</code></td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
