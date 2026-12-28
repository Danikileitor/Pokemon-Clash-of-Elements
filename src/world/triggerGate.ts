/**
 * Qué hacer al entrar en una casilla nueva según el disparador de escena que haya y si el jugador aplazó uno («Aún no»):
 *  - `play`: lanzar el guion;
 *  - `hold`: hay un disparador pero estaba aplazado y se sigue dentro de su zona, no hacer nada;
 *  - `rearm`: ya no hay ninguno (se ha salido de la zona), así que se quita el aplazamiento y volverá a saltar al entrar;
 *  - `none`: nada que hacer.
 */
export type TriggerAction = 'play' | 'hold' | 'rearm' | 'none';

export const triggerAction = (hasTrigger: boolean, postponed: boolean): TriggerAction =>
  hasTrigger ? (postponed ? 'hold' : 'play') : postponed ? 'rearm' : 'none';
