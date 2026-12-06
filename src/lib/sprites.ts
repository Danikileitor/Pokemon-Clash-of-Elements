// Los sprites y retratos vienen de https://sprites.pmdcollab.org/
// Más adelante se añadirá aquí el cargador de animaciones (AnimData.xml + hojas PNG).

const BASE = 'https://sprites.pmdcollab.org';

/** Código de 4 dígitos usado por SpriteCollab (p. ej. 25 -> "0025"). */
export const spriteCode = (dexId: number) => String(dexId).padStart(4, '0');

export const portraitUrl = (dexId: number, emotion = 'Normal') =>
  `${BASE}/portrait/${spriteCode(dexId)}/${emotion}.png`;
