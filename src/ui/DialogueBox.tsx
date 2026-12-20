import { useEffect, useRef, useState } from 'react';
import { useDialogue } from '@/game/dialogue';
import { useGame } from '@/game/store';
import { useLang, useT } from '@/i18n';
import { CAST } from '@/story/cast';
import type { Text } from '@/story/types';
import { Portrait } from '@/ui/Portrait';
import { sfx } from '@/game/sfx';
import { KeyText, plainKeys } from '@/ui/KeyText';
import { EMBER_BY_ID } from '@/story/embers';
import { lumenSpecies } from '@/story/postgame';
import { useStory } from '@/game/story';
import { CREDITS_SECTIONS, CREDITS_THANKS, CREDITS_TITLE, EPILOGUE } from '@/story/credits';

/** Velocidad de la máquina de escribir (caracteres por segundo). */
const CPS = 42;

/** Texto en el idioma actual, con `{hero}` sustituido por el mote del protagonista. */
export const storyText = (text: Text, lang: 'es' | 'en', hero: string): string => text[lang].replaceAll('{hero}', hero);

/**
 * Caja de diálogo: retrato a la izquierda, nombre y texto que se va escribiendo. Espacio, Enter, E o un clic
 * completan la línea y, si ya está completa, pasan a la siguiente. La Voz (narrador) sale centrada sobre fondo oscuro.
 */
export function DialogueBox() {
  const runner = useDialogue((s) => s.runner);
  const next = useDialogue((s) => s.next);
  const pick = useDialogue((s) => s.pick);
  const lang = useLang((s) => s.lang);
  const t = useT();
  const hero = useGame((s) => s.heroName) ?? '…';
  const starterId = useGame((s) => s.starterId);
  const flags = useStory((s) => s.flags);

  const step = runner?.current ?? null;
  const raw = step?.kind === 'say' ? storyText(step.text, lang, hero) : '';
  const full = plainKeys(raw); // sin marcas de tecla: sirve para medir cuánto texto falta por escribir
  const [shown, setShown] = useState(0);
  const done = shown >= full.length;
  const doneRef = useRef(done);
  doneRef.current = done;

  // Máquina de escribir: se reinicia con cada línea nueva
  useEffect(() => {
    setShown(0);
    if (!full) return;
    const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      setShown(full.length);
      return;
    }
    const started = performance.now();
    let last = 0;
    const id = window.setInterval(() => {
      const n = Math.min(full.length, Math.floor(((performance.now() - started) / 1000) * CPS));
      if (n !== last) {
        if (n % 3 === 0 && full[n - 1]?.trim()) sfx.cue('blip');
        last = n;
        setShown((prev) => Math.max(prev, n));
      }
      if (n >= full.length) window.clearInterval(id);
    }, 20);
    return () => window.clearInterval(id);
  }, [step, full]);

  const advanceOrFinish = () => {
    if (!doneRef.current) setShown(full.length);
    else next();
  };

  // La carta de una Brasa suena al aparecer, y los créditos con su acorde
  useEffect(() => {
    if (step?.kind === 'ember' || step?.kind === 'credits') sfx.cue('ember');
  }, [step]);

  // Los créditos no se saltan por accidente: la pulsación que cerró la escena anterior no cuenta
  const [creditsReady, setCreditsReady] = useState(false);
  useEffect(() => {
    setCreditsReady(false);
    if (step?.kind !== 'credits') return;
    const id = window.setTimeout(() => setCreditsReady(true), 1500);
    return () => window.clearTimeout(id);
  }, [step]);

  // Teclado
  useEffect(() => {
    if (!step) return;
    const onKey = (e: KeyboardEvent) => {
      if (step.kind === 'choice') {
        const n = Number(e.key);
        if (n >= 1 && n <= step.options.length) {
          e.preventDefault();
          pick(n - 1);
        }
        return;
      }
      if (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyE') {
        e.preventDefault();
        e.stopPropagation();
        if (step.kind === 'credits' && !creditsReady) return;
        advanceOrFinish();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  });

  if (!step) return null;

  if (step.kind === 'choice') {
    return (
      <div className="dialogue dialogue--choice" role="dialog">
        {step.prompt && <p className="dialogue__prompt"><KeyText text={storyText(step.prompt, lang, hero)} /></p>}
        <div className="dialogue__options">
          {step.options.map((o, i) => (
            <button key={i} onClick={() => pick(i)}>
              <kbd className="key">{i + 1}</kbd> <KeyText text={storyText(o.text, lang, hero)} />
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (step.kind === 'credits') {
    const epilogue = EPILOGUE[step.ending];
    return (
      <div className="dialogue dialogue--credits" role="dialog">
        <div className="credits__roll">
          <h2 className="credits__title">{CREDITS_TITLE[lang]}</h2>
          <h3 className="credits__ending">{epilogue.title[lang]}</h3>
          <p className="credits__epilogue">{epilogue.text[lang].replaceAll('{hero}', hero)}</p>
          {CREDITS_SECTIONS.map((s, i) => (
            <section key={i} className="credits__section">
              <h4>{s.heading[lang]}</h4>
              {s.lines.map((l, j) => <p key={j}>{l[lang]}</p>)}
            </section>
          ))}
          <p className="credits__thanks">{CREDITS_THANKS[lang]}</p>
        </div>
        <button className="credits__continue" disabled={!creditsReady} onClick={advanceOrFinish}>
          {t('credits.continue')} <kbd className="key">E</kbd>
        </button>
      </div>
    );
  }

  if (step.kind === 'ember') {
    const def = EMBER_BY_ID[step.id];
    return (
      <div className="dialogue dialogue--ember" role="dialog" onClick={advanceOrFinish} style={{ ['--ember' as string]: def.color }}>
        <div className="ember-card">
          <span className="ember-card__gem" aria-hidden="true" />
          <p className="ember-card__kicker">{t('ember.received')}</p>
          <h2 className="ember-card__name">{def.name[lang]}</h2>
          <p className="ember-card__guardian">{def.guardian[lang]}</p>
          <p className="ember-card__blurb">{def.blurb[lang]}</p>
        </div>
        <span className="dialogue__more" aria-hidden="true">▼</span>
      </div>
    );
  }

  const speaker = CAST[step.who];
  const speciesId = step.who === 'hero' ? starterId : step.who === 'lumen' ? lumenSpecies(flags) : speaker.speciesId;
  const name = step.who === 'hero' ? hero : speaker.name?.[lang] ?? null;

  if (step.who === 'narrator') {
    return (
      <div className="dialogue dialogue--narrator" role="dialog" onClick={advanceOrFinish}>
        <p><KeyText text={raw} limit={shown} /></p>
        {done && <span className="dialogue__more" aria-hidden="true">▼</span>}
      </div>
    );
  }

  return (
    <div className="dialogue" role="dialog" onClick={advanceOrFinish}>
      {speciesId !== null && (
        <Portrait speciesId={speciesId} size={112} emotion={step.emotion ?? 'Normal'} className="dialogue__portrait" />
      )}
      <div className="dialogue__body">
        {name && <div className="dialogue__name">{name}</div>}
        <p><KeyText text={raw} limit={shown} /></p>
        {done && <span className="dialogue__more" aria-hidden="true">▼</span>}
      </div>
    </div>
  );
}
