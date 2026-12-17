import { L, say, type Script } from './types.ts';

/** Capítulo 10 · La Voz que Calla: las Ruinas de la Torre Ceniza y la revelación de El Silencio. */

/** El camino a las Ruinas, cerrado hasta que las seis Brasas arden juntas. */
export const RUINAS_BLOCKED: Script = [
  say('hero', L(
    'Al este de la ruta, el viento se apaga de golpe y una cortina de ceniza inmóvil cierra el camino. Todavía no oigo bastantes voces para cruzarla: me faltan Brasas.',
    'East of the road, the wind dies all at once and a motionless curtain of ash closes the way. I do not yet hear enough voices to cross it: I am missing Embers.',
  ), 'Worried'),
];
