import { wantsTouchControls } from '@/game/touch';
import { useT } from '@/i18n';
import type { TextKey } from '@/i18n';

/**
 * Texto con teclas marcadas como `[[E]]` o `[[Esc]]`: cada marca se dibuja como el badge de tecla que aparece
 * junto a los personajes («E · Hablar»), en lugar de poner la tecla entre paréntesis.
 * En pantallas táctiles no hay teclado: la marca se sustituye por el nombre del botón que hace lo mismo.
 */
const TOUCH_BUTTON: Record<string, TextKey> = { E: 'touch.talk', Space: 'touch.jump', Esc: 'team.button' };

const KEY = /\[\[([^\]]+)\]\]/g;

type Seg = { text: string } | { key: string };

function parse(raw: string): Seg[] {
  const out: Seg[] = [];
  let last = 0;
  for (const m of raw.matchAll(KEY)) {
    if (m.index > last) out.push({ text: raw.slice(last, m.index) });
    out.push({ key: m[1] });
    last = m.index + m[0].length;
  }
  if (last < raw.length) out.push({ text: raw.slice(last) });
  return out;
}

/** El texto tal como se lee, sin marcas (para medir su largo en la máquina de escribir). */
export const plainKeys = (raw: string): string => raw.replace(KEY, '$1');

/** Dibuja el texto; con `limit` solo los primeros caracteres visibles (una tecla cuenta por su nombre y sale entera). */
export function KeyText({ text, limit = Infinity }: { text: string; limit?: number }) {
  const t = useT();
  const touch = wantsTouchControls();
  let left = limit;
  const nodes = [];
  for (const [i, seg] of parse(text).entries()) {
    if (left <= 0) break;
    if ('key' in seg) {
      if (left >= seg.key.length) {
        const button = touch ? TOUCH_BUTTON[seg.key] : undefined;
        nodes.push(
          button ? <span key={i} className="key key--button">{t(button)}</span> : <kbd key={i} className="key">{seg.key}</kbd>,
        );
      }
      left -= seg.key.length;
    } else {
      nodes.push(seg.text.slice(0, left));
      left -= seg.text.length;
    }
  }
  return <>{nodes}</>;
}
