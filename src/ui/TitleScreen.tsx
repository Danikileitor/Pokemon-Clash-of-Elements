import { useGame } from '@/game/store';

export function TitleScreen() {
  const setScreen = useGame((s) => s.setScreen);

  return (
    <main className="title">
      <h1>Pokémon</h1>
      <h2>Clash of Elements</h2>
      <p>Fuego · Hielo/Agua · Rayo</p>
      <button onClick={() => setScreen('world')}>Comenzar</button>
    </main>
  );
}
