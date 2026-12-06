// Los sprites y retratos vienen de SpriteCollab (https://sprites.pmdcollab.org/).
// TODO: comprobar en el navegador que la ruta de los assets es correcta. Los retratos son
// opcionales en la interfaz (si no cargan, se ocultan), así que un fallo aquí no rompe nada.
// Más adelante se añadirá el cargador de animaciones (AnimData.xml + hojas PNG).

const ASSETS = 'https://spriteserver.pmdcollab.org/assets';

/** Código de 4 dígitos usado por SpriteCollab (p. ej. 25 -> "0025"). */
export const spriteCode = (dexId: number) => String(dexId).padStart(4, '0');

export const portraitUrl = (dexId: number, emotion = 'Normal') =>
  `${ASSETS}/${spriteCode(dexId)}/portrait/${emotion}.png`;
