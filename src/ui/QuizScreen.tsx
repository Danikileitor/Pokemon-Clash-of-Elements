import { useEffect, useMemo, useState } from 'react';
import { useStory } from '@/game/story';
import { useGame } from '@/game/store';
import { QUIZ, optionText, questionText, rankStarters } from '@/game/starterQuiz';
import { useLang, useT } from '@/i18n';
import { loadSpeciesNames, localName, type NameSet } from '@/data/names';
import { typeLabel } from '@/data/typeInfo';
import { fetchStarterCandidates } from '@/data/starters';
import { createNewGame } from '@/data/saves';
import { worldPosition } from '@/game/worldState';
import type { StarterCandidate } from '@/data/types';
import { portraitUrl } from '@/lib/sprites';

type Phase = 'questions' | 'result' | 'pick';

function Portrait({ id, name }: { id: number; name: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) return <div className="portrait portrait--empty" aria-hidden="true">?</div>;
  return (
    <img
      className="portrait"
      src={portraitUrl(id)}
      alt={name}
      onError={() => setFailed(true)}
    />
  );
}

export function QuizScreen() {
  const setScreen = useGame((s) => s.setScreen);
  const setStarter = useGame((s) => s.setStarter);
  const setHeroName = useGame((s) => s.setHeroName);
  const setSaveId = useGame((s) => s.setSaveId);
  const t = useT();
  const lang = useLang((s) => s.lang);
  const [names, setNames] = useState<Map<number, NameSet> | null>(null);
  const nameOf = (c: StarterCandidate) => (names?.get(c.id) ? localName(names.get(c.id)!, lang) : localName({ name: c.name }, lang));

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [candidates, setCandidates] = useState<StarterCandidate[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>('questions');
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);
  const [chosen, setChosen] = useState<StarterCandidate | null>(null);
  const [filter, setFilter] = useState('');

  useEffect(() => {
    let cancelled = false;
    loadSpeciesNames().then((n) => !cancelled && setNames(n), () => {});
    fetchStarterCandidates()
      .then((c) => !cancelled && setCandidates(c))
      .catch((e) => !cancelled && setError(e instanceof Error ? e.message : String(e)));
    return () => {
      cancelled = true;
    };
  }, []);

  const suggestion = useMemo(
    () => (phase !== 'questions' && candidates ? rankStarters(answers, candidates)[0] : null),
    [phase, answers, candidates],
  );

  const answer = (choice: number) => {
    const next = [...answers, choice];
    setAnswers(next);
    if (next.length === QUIZ.length) setPhase('result');
    else setStep(step + 1);
  };

  // Crea la partida en Supabase con el inicial elegido y entra al mundo.
  const accept = async (c: StarterCandidate) => {
    setSaving(true);
    setSaveError(null);
    try {
      const save = await createNewGame(c);
      useStory.getState().setAll({}); // partida nueva: la historia empieza de cero
      useGame.getState().setMoney(100); // y con el dinero inicial
      useGame.getState().setZoneId('meadow'); // en el prado, en su punto de salida
      worldPosition.current = null;
      setSaveId(save.id);
      setStarter(c.id);
      setHeroName(nameOf(c));
      setScreen('nickname'); // antes de salir al mundo se le pone mote
    } catch (e) {
      setSaveError(t('quiz.saveError', { error: e instanceof Error ? e.message : String(e) }));
      setSaving(false);
    }
  };

  if (error) {
    return (
      <main className="quiz">
        <p>{t('quiz.loadError')}</p>
        <pre className="quiz__error">{error}</pre>
        <button onClick={() => setScreen('title')}>{t('common.back')}</button>
      </main>
    );
  }
  if (!candidates) return <p className="loading-center">{t('common.loading')}</p>;

  if (phase === 'questions') {
    const q = QUIZ[step];
    return (
      <main className="quiz">
        <progress value={step} max={QUIZ.length} />
        <p className="quiz__count">{t('quiz.progress', { n: step + 1, total: QUIZ.length })}</p>
        <h2>{questionText(q, lang)}</h2>
        <div className="quiz__options">
          {q.options.map((_, i) => (
            <button key={i} onClick={() => answer(i)}>{optionText(q, i, lang)}</button>
          ))}
        </div>
        <button className="secondary" onClick={() => setScreen('title')}>{t('quiz.cancel')}</button>
      </main>
    );
  }

  if (phase === 'result' && suggestion) {
    return (
      <main className="quiz">
        <p className="quiz__count">{t('quiz.affine')}</p>
        <Portrait id={suggestion.id} name={nameOf(suggestion)} />
        <h2>{nameOf(suggestion)}</h2>
        <p>{t('quiz.type', { types: suggestion.types.map(typeLabel).join(' / ') })}</p>
        <div className="quiz__actions">
          <button disabled={saving} onClick={() => void accept(suggestion)}>
            {saving ? t('common.saving') : t('quiz.accept')}
          </button>
          <button className="secondary" disabled={saving} onClick={() => setPhase('pick')}>{t('quiz.pickOther')}</button>
          <button className="secondary" disabled={saving} onClick={() => setScreen('title')}>{t('quiz.cancel')}</button>
        </div>
        {saveError && <p className="quiz__msg quiz__msg--error" role="alert">{saveError}</p>}
      </main>
    );
  }

  // phase === 'pick'
  const list = candidates.filter((c) => nameOf(c).toLowerCase().includes(filter.toLowerCase()));
  return (
    <main className="quiz quiz--wide">
      <h2>{t('quiz.pickTitle')}</h2>
      <input
        type="search"
        placeholder={t('quiz.search')}
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
      />
      <div className="quiz__grid">
        {list.map((c) => (
          <button
            key={c.id}
            className={chosen?.id === c.id ? 'selected' : ''}
            onClick={() => setChosen(c)}
          >
            <Portrait id={c.id} name={nameOf(c)} />
            <span>{nameOf(c)}</span>
          </button>
        ))}
      </div>
      <div className="quiz__actions">
        <button disabled={!chosen || saving} onClick={() => chosen && void accept(chosen)}>
          {saving ? t('common.saving') : chosen ? t('quiz.chooseNamed', { name: nameOf(chosen) }) : t('quiz.chooseOne')}
        </button>
        <button className="secondary" disabled={saving} onClick={() => setPhase('result')}>{t('common.back')}</button>
      </div>
      {saveError && <p className="quiz__msg quiz__msg--error" role="alert">{saveError}</p>}
    </main>
  );
}
