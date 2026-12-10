import { useTravel } from '@/game/travel';
import { useLang } from '@/i18n';
import { ZONES } from '@/world/zones';

/** Fundido a negro al cambiar de zona y cartel con el nombre de la zona a la que se llega. */
export function ZoneFade() {
  const phase = useTravel((s) => s.phase);
  const banner = useTravel((s) => s.banner);
  const lang = useLang((s) => s.lang);
  return (
    <>
      <div className={phase === 'out' ? 'zone-fade zone-fade--on' : 'zone-fade'} aria-hidden="true" />
      {banner && (
        <div className="zone-banner" role="status" key={banner}>
          {ZONES[banner].name[lang]}
        </div>
      )}
    </>
  );
}
