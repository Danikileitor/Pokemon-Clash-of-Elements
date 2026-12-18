import { useEffect, useState } from 'react';
import { useAuth } from '@/game/auth';
import { useT } from '@/i18n';
import type { TextKey } from '@/i18n';
import { SettingsTab } from '@/ui/admin/SettingsTab';
import { SavesTab } from '@/ui/admin/SavesTab';
import { LogTab } from '@/ui/admin/LogTab';
import { MetricsTab } from '@/ui/admin/MetricsTab';

type Tab = 'settings' | 'saves' | 'metrics' | 'log';
const TABS: Tab[] = ['settings', 'saves', 'metrics', 'log'];

/**
 * Panel de administración. Solo se monta si la base de datos ha confirmado que la cuenta es administradora
 * (ver `AdminRoute`); aun así, todo lo que lee o escribe pasa por las políticas RLS de Supabase.
 */
export default function AdminPage() {
  const t = useT();
  const username = useAuth((s) => s.username);
  const [tab, setTab] = useState<Tab>('settings');
  const [savesQuery, setSavesQuery] = useState('');

  // El panel no debe aparecer en buscadores
  useEffect(() => {
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex, nofollow';
    document.head.appendChild(meta);
    return () => meta.remove();
  }, []);

  return (
    <div className="admin">
      <header className="admin__header">
        <h1>{t('admin.title')}</h1>
        <span className="admin__who">{t('admin.signedAs', { name: username ?? '' })}</span>
        <a href="/">{t('admin.back')}</a>
      </header>
      <nav className="admin__tabs" role="tablist">
        {TABS.map((id) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            className={tab === id ? 'admin__tab admin__tab--on' : 'admin__tab'}
            onClick={() => { if (id === 'saves') setSavesQuery(''); setTab(id); }}
          >
            {t(`admin.tab.${id}` as TextKey)}
          </button>
        ))}
      </nav>
      <main className="admin__body">
        {tab === 'settings' && <SettingsTab />}
        {tab === 'saves' && <SavesTab initialQuery={savesQuery} />}
        {tab === 'metrics' && <MetricsTab onOpenSaves={(name) => { setSavesQuery(name); setTab('saves'); }} />}
        {tab === 'log' && <LogTab />}
      </main>
    </div>
  );
}
