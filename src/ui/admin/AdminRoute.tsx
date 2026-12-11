import { lazy, Suspense, useEffect } from 'react';
import { useAuth } from '@/game/auth';
import { useT } from '@/i18n';
import { App } from '@/ui/App';


// El código del panel va aparte: quien no es administrador no lo descarga.
const AdminPage = lazy(() => import('@/ui/admin/AdminPage'));

/**
 * Ruta /admin. Quien no sea administrador no ve nada distinto: se le devuelve a la portada de siempre, sin
 * mensaje de «acceso denegado» que delate que la página existe.
 */
export function AdminRoute() {
  const t = useT();
  const status = useAuth((s) => s.status);
  const isAdmin = useAuth((s) => s.isAdmin);
  const decided = status !== 'loading' && isAdmin !== null;
  const allowed = decided && status === 'ready' && isAdmin === true;

  useEffect(() => {
    if (decided && !allowed) window.history.replaceState(null, '', '/');
  }, [decided, allowed]);

  if (!decided) return <main className="title"><p>{t('common.loading')}</p></main>;
  if (!allowed) return <App />;
  return (
    <Suspense fallback={<main className="title"><p>{t('common.loading')}</p></main>}>
      <AdminPage />
    </Suspense>
  );
}
