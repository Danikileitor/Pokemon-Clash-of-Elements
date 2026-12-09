// Sprites y retratos de SpriteCollab (https://sprites.pmdcollab.org/, repositorio PMDCollab/SpriteCollab).
//
// Estructura de cada especie (código de 4 dígitos, p. ej. 0025 = Pikachu):
//   sprite/0025/AnimData.xml        tamaño de frame y duración de cada animación
//   sprite/0025/<Anim>-Anim.png     hoja: frames de izquierda a derecha, direcciones de arriba abajo
//   portrait/0025/<Emoción>.png     retratos para diálogos
//
// La ruta base se puede cambiar con VITE_SPRITES_BASE_URL (p. ej. para servir los sprites desde
// nuestro propio almacenamiento cuando se fije la lista de especies del juego).

const BASE =
  (import.meta.env.VITE_SPRITES_BASE_URL as string | undefined) ??
  'https://raw.githubusercontent.com/PMDCollab/SpriteCollab/master';

/** Código de 4 dígitos usado por SpriteCollab (p. ej. 25 -> "0025"). */
export const spriteCode = (dexId: number) => String(dexId).padStart(4, '0');

export const portraitUrl = (dexId: number, emotion = 'Normal') =>
  `${BASE}/portrait/${spriteCode(dexId)}/${emotion}.png`;

const spriteFileUrl = (dexId: number, file: string) => `${BASE}/sprite/${spriteCode(dexId)}/${file}`;

/**
 * Orden de las filas de una hoja de 8 direcciones (estándar PMD, empezando por abajo y girando
 * en sentido antihorario). Si una hoja tuviera una sola dirección, siempre se usa la fila 0.
 */
export const DIRECTION = {
  down: 0,
  downRight: 1,
  right: 2,
  upRight: 3,
  up: 4,
  upLeft: 5,
  left: 6,
  downLeft: 7,
} as const;

/** Una animación definida en AnimData.xml. */
export interface AnimInfo {
  name: string;
  /** Nombre de la hoja PNG: igual que `name`, salvo en las animaciones que son copia de otra. */
  sheet: string;
  frameWidth: number;
  frameHeight: number;
  /** Duración de cada frame en sesentavos de segundo. */
  durations: number[];
}

export type ShadowSize = 'small' | 'medium' | 'large';

/** Una animación lista para dibujar. */
export interface SpriteAnim extends AnimInfo {
  image: HTMLImageElement;
  /** Filas de la hoja: 8 direcciones o 1. */
  directions: number;
  /** Punto del frame (en píxeles, desde la esquina superior izquierda) que toca el suelo (dirección 0, frame 0). */
  anchor: Anchor;
  /** Punto de apoyo de cada frame: anchors[fila de dirección][frame]. */
  anchors: Anchor[][];
  shadow: ShadowSize;
}

const text = (el: Element, tag: string) => el.getElementsByTagName(tag)[0]?.textContent?.trim() ?? '';

/** Interpreta un AnimData.xml (también resuelve las animaciones con <CopyOf>). */
export function parseAnimData(xml: string): Map<string, AnimInfo> {
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  if (doc.getElementsByTagName('parsererror').length > 0) throw new Error('AnimData.xml no es válido');

  const elements = Array.from(doc.getElementsByTagName('Anim'));
  const byName = new Map<string, Element>(elements.map((el) => [text(el, 'Name'), el]));
  const result = new Map<string, AnimInfo>();

  for (const [name, el] of byName) {
    const copyOf = text(el, 'CopyOf');
    const source = copyOf ? byName.get(copyOf) : el;
    if (!source) continue;
    const durations = Array.from(source.getElementsByTagName('Duration')).map((d) => Number(d.textContent));
    const frameWidth = Number(text(source, 'FrameWidth'));
    const frameHeight = Number(text(source, 'FrameHeight'));
    if (!frameWidth || !frameHeight || durations.length === 0) continue;
    result.set(name, { name, sheet: copyOf || name, frameWidth, frameHeight, durations });
  }
  return result;
}

const animDataCache = new Map<number, Promise<Map<string, AnimInfo>>>();
const imageCache = new Map<string, Promise<HTMLImageElement>>();

function fetchAnimData(dexId: number) {
  let cached = animDataCache.get(dexId);
  if (!cached) {
    cached = fetch(spriteFileUrl(dexId, 'AnimData.xml'))
      .then((res) => {
        if (!res.ok) throw new Error(`No hay sprites para la especie ${dexId} (HTTP ${res.status})`);
        return res.text();
      })
      .then(parseAnimData);
    animDataCache.set(dexId, cached);
    cached.catch(() => animDataCache.delete(dexId)); // permite reintentar
  }
  return cached;
}

function fetchImage(url: string) {
  let cached = imageCache.get(url);
  if (!cached) {
    cached = new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous'; // necesario para usarla como textura WebGL
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error(`No se pudo cargar ${url}`));
      img.src = url;
    });
    imageCache.set(url, cached);
    cached.catch(() => imageCache.delete(url));
  }
  return cached;
}

/** Punto de un frame (en píxeles, desde su esquina superior izquierda). */
export interface Anchor {
  x: number;
  y: number;
}

/**
 * Lee `<Anim>-Shadow.png`, con la misma disposición que la hoja (una fila por dirección y un frame por columna).
 * En cada frame, el píxel blanco es el punto que toca el suelo y el color indica el tamaño de la sombra
 * (verde pequeña, rojo normal, azul grande). Devuelve el punto de apoyo de cada frame de cada dirección, porque
 * al andar el Pokémon sube y baja y no todas las filas coinciden con la primera.
 * Devuelve null si no hay archivo o no se puede leer.
 */
async function readShadow(url: string, frameWidth: number, frameHeight: number, frames: number) {
  try {
    const img = await fetchImage(url);
    const canvas = document.createElement('canvas');
    canvas.width = img.width;
    canvas.height = img.height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0);
    const { data } = ctx.getImageData(0, 0, img.width, img.height);
    const rows = Math.max(1, Math.round(img.height / frameHeight));

    let size: ShadowSize | null = null;
    let first: Anchor | null = null;
    const anchors: (Anchor | null)[][] = [];
    for (let row = 0; row < rows; row++) {
      const line: (Anchor | null)[] = [];
      for (let f = 0; f < frames; f++) {
        let center: Anchor | null = null;
        let anyColor: Anchor | null = null;
        const ox = f * frameWidth;
        const oy = row * frameHeight;
        if (ox + frameWidth <= img.width) {
          for (let y = 0; y < frameHeight; y++) {
            for (let x = 0; x < frameWidth; x++) {
              const i = ((oy + y) * img.width + ox + x) * 4;
              const [r, g, b, a] = [data[i], data[i + 1], data[i + 2], data[i + 3]];
              if (a < 128) continue;
              if (r > 200 && g > 200 && b > 200) center ??= { x, y };
              else if (b > 200 && r < 100 && g < 100) { if (row === 0 && f === 0) size = 'large'; anyColor ??= { x, y }; }
              else if (r > 200 && g < 100 && b < 100) { if (row === 0 && f === 0 && size !== 'large') size = 'medium'; anyColor ??= { x, y }; }
              else if (g > 200 && r < 100 && b < 100) { if (row === 0 && f === 0) size ??= 'small'; anyColor ??= { x, y }; }
            }
          }
        }
        const found = center ?? anyColor;
        first ??= found;
        line.push(found);
      }
      anchors.push(line);
    }
    if (!first) return null;
    // Los frames sin marca usan el primero que sí la tenga.
    const filled: Anchor[][] = anchors.map((line) => line.map((a) => a ?? first!));
    return { anchors: filled, shadow: size ?? ('medium' as ShadowSize) };
  } catch {
    return null;
  }
}

/**
 * Carga la primera animación disponible de la lista `preferred` (por defecto Idle y luego Walk).
 * Falla si la especie no tiene sprites en SpriteCollab.
 */
export async function loadSpriteAnim(
  dexId: number,
  preferred: string[] = ['Idle', 'Walk'],
): Promise<SpriteAnim> {
  const anims = await fetchAnimData(dexId);
  const info = preferred.map((n) => anims.get(n)).find((a): a is AnimInfo => a !== undefined);
  if (!info) throw new Error(`La especie ${dexId} no tiene ninguna de estas animaciones: ${preferred.join(', ')}`);

  const image = await fetchImage(spriteFileUrl(dexId, `${info.sheet}-Anim.png`));
  const directions = Math.max(1, Math.round(image.height / info.frameHeight));
  const shadow = await readShadow(
    spriteFileUrl(dexId, `${info.sheet}-Shadow.png`),
    info.frameWidth,
    info.frameHeight,
    info.durations.length,
  );
  const fallback = { x: info.frameWidth / 2, y: info.frameHeight * 0.75 };
  return {
    ...info,
    image,
    directions,
    // Sin Shadow.png se asume que pisa a tres cuartos de la altura del frame.
    anchor: shadow?.anchors[0][0] ?? fallback,
    anchors: shadow?.anchors ?? [[fallback]],
    shadow: shadow?.shadow ?? 'medium',
  };
}
