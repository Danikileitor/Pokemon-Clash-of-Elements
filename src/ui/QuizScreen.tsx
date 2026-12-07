import { useEffect, useMemo, useState } from 'react';
import { useGame } from '@/game/store';
import { useAuth } from '@/game/auth';
import { QUIZ, rankStarters } from '@/game/starterQuiz';
import { displayName, fetchStarterCandidates } from '@/data/starters';
import { createNewGame } from '@/data/saves';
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
  const setSaveId = useGame((s) => s.setSaveId);
  const username = useAuth((s) => s.username);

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
      const save = await createNewGame(c, username ?? 'Entrenador');
      setSaveId(save.id);
      setStarter(c.id);
      setScreen('world');
    } catch (e) {
      setSaveError(`No se pudo guardar tu partida: ${e instanceof Error ? e.message : String(e)}`);
      setSaving(false);
    }
  };

  if (error) {
    return (
      <main className="quiz">
        <p>No se han podido cargar los Pokémon iniciales.</p>
        <pre className="quiz__error">{error}</pre>
        <button onClick={() => setScreen('title')}>Volver</button>
      </main>
    );
  }
  if (!candidates) return <main className="quiz"><p>Cargando…</p></main>;

  if (phase === 'questions') {
    const q = QUIZ[step];
    return (
      <main className="quiz">
        <progress value={step} max={QUIZ.length} />
        <p className="quiz__count">Pregunta {step + 1} de {QUIZ.length}</p>
        <h2>{q.text}</h2>
        <div className="quiz__options">
          {q.options.map((o, i) => (
            <button key={i} onClick={() => answer(i)}>{o.text}</button>
          ))}
        </div>
      </main>
    );
  }

  if (phase === 'result' && suggestion) {
    return (
      <main className="quiz">
        <p className="quiz__count">Tu Pokémon afín es…</p>
        <Portrait id={suggestion.id} name={suggestion.name} />
        <h2>{displayName(suggestion.name)}</h2>
        <p>Tipo: {suggestion.types.join(' / ')}</p>
        <div className="quiz__actions">
          <button disabled={saving} onClick={() => void accept(suggestion)}>
            {saving ? 'Guardando…' : 'Aceptar'}
          </button>
          <button className="secondary" disabled={saving} onClick={() => setPhase('pick')}>Elegir otro</button>
        </div>
        {saveError && <p className="quiz__msg quiz__msg--error" role="alert">{saveError}</p>}
      </main>
    );
  }

  // phase === 'pick'
  const list = candidates.filter((c) => displayName(c.name).toLowerCase().includes(filter.toLowerCase()));
  return (
    <main className="quiz quiz--wide">
      <h2>Elige tu Pokémon inicial</h2>
      <input
        type="search"
        placeholder="Buscar…"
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
            <Portrait id={c.id} name={c.name} />
            <span>{displayName(c.name)}</span>
          </button>
        ))}
      </div>
      <div className="quiz__actions">
        <button disabled={!chosen || saving} onClick={() => chosen && void accept(chosen)}>
          {saving ? 'Guardando…' : chosen ? `Elegir a ${displayName(chosen.name)}` : 'Elige uno'}
        </button>
        <button className="secondary" disabled={saving} onClick={() => setPhase('result')}>Volver</button>
      </div>
      {saveError && <p className="quiz__msg quiz__msg--error" role="alert">{saveError}</p>}
    </main>
  );
}
