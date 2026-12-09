import { useState } from 'react';
import { emotionChain, emotionFor, type PortraitState } from '@/lib/emotion';
import { portraitUrl } from '@/lib/sprites';

interface Props extends Partial<PortraitState> {
  speciesId: number;
  size: number;
  className?: string;
}

/**
 * Retrato de un Pokémon cuya expresión depende de su vida y su estado alterado. Si la especie no tiene
 * esa expresión se prueba con una parecida y, al final, con «Normal».
 */
export function Portrait({ speciesId, size, className, hp = 1, maxHp = 1, status, confused }: Props) {
  const emotion = emotionFor({ hp, maxHp, status, confused });
  // La clave reinicia los intentos cada vez que cambia la especie o la expresión
  return <Attempts key={`${speciesId}-${emotion}`} speciesId={speciesId} size={size} className={className} chain={emotionChain(emotion)} />;
}

function Attempts({ speciesId, size, className, chain }: { speciesId: number; size: number; className?: string; chain: string[] }) {
  const [attempt, setAttempt] = useState(0);
  const emotion = chain[Math.min(attempt, chain.length - 1)];
  return (
    <img
      className={className}
      src={portraitUrl(speciesId, emotion)}
      alt=""
      width={size}
      height={size}
      draggable={false}
      onError={() => setAttempt((a) => (a < chain.length - 1 ? a + 1 : a))}
    />
  );
}
