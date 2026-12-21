import { useEffect, useMemo, useState } from 'react';
import { useT, useLang, type TextKey } from '@/i18n';
import { activeSection, buildIndex, flattenIds, sectionId } from '@/ui/admin/settingsIndex';

/** Línea de lectura: lo que ya pasó esta distancia desde el borde superior de la ventana cuenta como leído. */
const READING_LINE = 140;

/**
 * Índice fijo de la pestaña Ajustes: siempre a la vista mientras se baja, marca la sección que se está leyendo y salta
 * a cualquiera con un clic. En pantallas estrechas pasa a una barra horizontal fija arriba, solo con los grupos.
 */
export function SettingsIndex({ ready }: { ready: boolean }) {
  const t = useT();
  const lang = useLang((s) => s.lang);
  const entries = useMemo(
    () => buildIndex(lang, (g) => t(`admin.group.${g}` as TextKey), t('admin.shop.title')),
    [lang, t],
  );
  const ids = useMemo(() => flattenIds(entries), [entries]);
  const [active, setActive] = useState<string | null>(null);

  // La sección activa se recalcula al desplazarse; solo cuando ya están pintadas todas las secciones.
  useEffect(() => {
    if (!ready) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const tops: Record<string, number> = {};
      for (const id of ids) {
        const el = document.getElementById(sectionId(id));
        if (el) tops[id] = el.getBoundingClientRect().top;
      }
      setActive(activeSection(tops, ids, READING_LINE));
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [ready, ids]);

  const go = (id: string) => {
    document.getElementById(sectionId(id))?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setActive(id);
  };

  return (
    <nav className="admin__index" aria-label={t('admin.index')}>
      <b className="admin__index-title">{t('admin.index')}</b>
      <ul>
        {entries.map((e) => {
          const open = active === e.id || (e.children ?? []).some((c) => c.id === active);
          return (
            <li key={e.id}>
              <button type="button" className={active === e.id ? 'admin__index-link admin__index-link--on' : 'admin__index-link'} onClick={() => go(e.id)} aria-current={active === e.id ? 'true' : undefined}>
                {e.label}
              </button>
              {e.children && open && (
                <ul className="admin__index-sub">
                  {e.children.map((c) => (
                    <li key={c.id}>
                      <button type="button" className={active === c.id ? 'admin__index-link admin__index-link--on' : 'admin__index-link'} onClick={() => go(c.id)} aria-current={active === c.id ? 'true' : undefined}>
                        {c.label}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
