import { useEffect, useState } from 'react';
import { dialogueActive } from '@/game/dialogue';
import { useGame } from '@/game/store';
import { useStory } from '@/game/story';
import { travelTo, traveling } from '@/game/travel';
import { wantsTouchControls } from '@/game/touch';
import { useLang, useT } from '@/i18n';
import { ATLAS, ATLAS_SIZE, atlasEdges, canFastTravel, discovered } from '@/world/atlas';
import { ZONES, type ZoneId } from '@/world/zones';

const isTyping = (t: EventTarget | null) =>
  t instanceof HTMLElement && (t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName));

/** Botón «Mapa» del mundo y la pantalla del mapa: las zonas descubiertas y el viaje rápido a los campamentos con curandera. M lo abre y lo cierra. */
export function WorldMapScreen() {
  const open = useGame((s) => s.mapOpen);
  const setOpen = useGame((s) => s.setMapOpen);
  const current = useGame((s) => s.zoneId);
  const flags = useStory((s) => s.flags);
  const t = useT();
  const lang = useLang((s) => s.lang);
  const [selected, setSelected] = useState<ZoneId>(current);

  // M abre y cierra; Esc cierra. Mientras hay un diálogo, la tienda o el menú de equipo, no.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || isTyping(e.target)) return;
      const g = useGame.getState();
      if (e.code === 'Escape' && g.mapOpen) {
        e.preventDefault();
        setOpen(false);
        return;
      }
      if (e.code !== 'KeyM' || dialogueActive() || g.shopOpen || g.teamOpen || traveling()) return;
      setOpen(!g.mapOpen);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      setOpen(false);
    };
  }, [setOpen]);

  // Al abrir, se selecciona el lugar donde se está
  useEffect(() => {
    if (open) setSelected(current);
  }, [open, current]);

  const visible = (Object.keys(ZONES) as ZoneId[]).filter((z) => discovered(z, flags, current));
  const edges = atlasEdges().filter(([a, b]) => visible.includes(a) && visible.includes(b));
  const zone = ZONES[selected];
  const travelable = selected !== current && canFastTravel(selected, flags);

  const go = () => {
    const camp = zone.camp;
    if (!camp || !travelable) return;
    setOpen(false);
    void travelTo(selected, camp.arrive);
  };

  return (
    <>
      <button type="button" className="map-button" onClick={() => setOpen(!open)} aria-expanded={open}>
        {t('map.button')} {!wantsTouchControls() && <kbd>M</kbd>}
      </button>

      {open && (
        <div className="worldmap" role="dialog" aria-label={t('map.title')}>
          <div className="worldmap__panel">
            <header className="worldmap__header">
              <h2>{t('map.title')}</h2>
              <button type="button" className="team__close" onClick={() => setOpen(false)} aria-label={t('common.close')}>✕</button>
            </header>
            <p className="worldmap__hint">{t('map.hint')}</p>

            <svg className="worldmap__svg" viewBox={`0 0 ${ATLAS_SIZE.width} ${ATLAS_SIZE.height}`} role="group" aria-label={t('map.title')}>
              {edges.map(([a, b]) => (
                <line key={`${a}-${b}`} className="worldmap__road" x1={ATLAS[a].x} y1={ATLAS[a].y} x2={ATLAS[b].x} y2={ATLAS[b].y} />
              ))}
              {visible.map((id) => {
                const p = ATLAS[id];
                const camp = canFastTravel(id, flags);
                const cls = ['worldmap__node', id === selected ? 'worldmap__node--selected' : '', id === current ? 'worldmap__node--here' : '', camp ? 'worldmap__node--camp' : '']
                  .filter(Boolean)
                  .join(' ');
                return (
                  <g key={id} className={cls} tabIndex={0} role="button" aria-label={ZONES[id].name[lang]} onClick={() => setSelected(id)} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && setSelected(id)}>
                    <circle cx={p.x} cy={p.y} r={4.2} />
                    {camp && <text x={p.x} y={p.y + 1.4} textAnchor="middle" className="worldmap__glyph">⛺</text>}
                    <text x={p.x} y={p.y + 8.2} textAnchor="middle" className="worldmap__label">{ZONES[id].name[lang]}</text>
                  </g>
                );
              })}
            </svg>

            <div className="worldmap__info">
              <strong>{zone.name[lang]}</strong>
              {selected === current && <span className="badge">{t('map.here')}</span>}
              {zone.camp && flags[zone.camp.flag] && <span className="badge">⛺ {t('map.camp')}</span>}
              <div className="worldmap__actions">
                <button type="button" className="worldmap__go" disabled={!travelable} onClick={go}>
                  {t('map.travel')}
                </button>
                {!travelable && selected !== current && <span className="worldmap__note">{t('map.noTravel')}</span>}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
