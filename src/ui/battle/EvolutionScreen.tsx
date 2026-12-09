import { useEffect, useState } from 'react';
import type { EvolutionOption } from '@/data/battleData';
import { SpriteCanvas } from '@/ui/battle/SpriteCanvas';
import { useT } from '@/i18n';

/** Duración de la animación de evolución (ms). */
const ANIM_MS = 2600;

interface Props {
  /** Cómo se llama ahora el Pokémon (su mote o su especie) y su especie actual. */
  name: string;
  fromId: number;
  options: EvolutionOption[];
  /** Guarda la evolución; la pantalla espera a que acabe antes de mostrar el resultado. */
  perform: (to: EvolutionOption) => Promise<void>;
  /** Se llama al terminar (evolucionó o se paró). */
  onDone: () => void;
}

type Stage = { kind: 'ask' } | { kind: 'anim'; to: EvolutionOption } | { kind: 'done'; to: EvolutionOption } | { kind: 'error'; message: string };

/**
 * Pantalla de evolución: pregunta (si hay varias opciones, a cuál), la animación de destello con el cambio de
 * sprite y el resultado. Se puede parar la evolución, como en los juegos clásicos.
 */
export function EvolutionScreen({ name, fromId, options, perform, onDone }: Props) {
  const t = useT();
  const [stage, setStage] = useState<Stage>({ kind: 'ask' });
  const [shown, setShown] = useState(fromId);

  const start = (to: EvolutionOption) => {
    setStage({ kind: 'anim', to });
    const swap = window.setTimeout(() => setShown(to.id), ANIM_MS / 2);
    Promise.all([perform(to), new Promise((r) => window.setTimeout(r, ANIM_MS))])
      .then(() => setStage({ kind: 'done', to }))
      .catch((e) => {
        setShown(fromId);
        setStage({ kind: 'error', message: e instanceof Error ? e.message : String(e) });
      })
      .finally(() => window.clearTimeout(swap));
  };

  // Teclado: Espacio/Enter confirma cuando solo hay una opción o se ha terminado
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== 'Enter' && e.code !== 'Space') return;
      if (stage.kind === 'ask' && options.length === 1) start(options[0]);
      else if (stage.kind === 'done' || stage.kind === 'error') onDone();
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div className="evo" role="dialog" aria-live="polite">
      <div className={`evo__stage ${stage.kind === 'anim' ? 'evo__stage--anim' : ''}`}>
        <div className="evo__sprite">
          <SpriteCanvas dexId={shown} direction={2} scale={3} />
        </div>
      </div>

      {stage.kind === 'ask' && (
        <div className="evo__panel">
          <p>{t('evo.asking', { name })}</p>
          {options.length > 1 && <p className="evo__sub">{t('evo.choose')}</p>}
          <div className="evo__buttons">
            {options.map((o) => (
              <button key={o.id} type="button" onClick={() => start(o)}>
                {options.length === 1 ? t('evo.evolveTo', { to: o.name }) : o.name}
              </button>
            ))}
            <button type="button" className="secondary" onClick={onDone}>{t('evo.stop')}</button>
          </div>
        </div>
      )}
      {stage.kind === 'anim' && (
        <div className="evo__panel"><p>{t('evo.evolving', { name })}</p></div>
      )}
      {stage.kind === 'done' && (
        <div className="evo__panel">
          <p>{t('evo.done', { name, to: stage.to.name })}</p>
          <div className="evo__buttons"><button type="button" onClick={onDone}>{t('common.continue')}</button></div>
        </div>
      )}
      {stage.kind === 'error' && (
        <div className="evo__panel">
          <p>{t('evo.error', { error: stage.message })}</p>
          <div className="evo__buttons"><button type="button" onClick={onDone}>{t('common.continue')}</button></div>
        </div>
      )}
    </div>
  );
}
