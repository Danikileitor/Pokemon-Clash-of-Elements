import { getSetting } from '@/game/settings';
// Experiencia, niveles y reclutamiento (lógica pura, sin dependencias, fácil de probar).

export const MAX_LEVEL = 100;
/** Experiencia que da un rival derrotado por cada nivel que tiene. */
export const EXP_PER_ENEMY_LEVEL = 12; // valor por defecto: el real viene de los ajustes (exp.per_enemy_level)
/** Probabilidad de que un rival derrotado pida unirse al equipo. */
export const RECRUIT_CHANCE = 0.35;

/** Experiencia total necesaria para llegar a un nivel (curva «media rápida»: nivel³). */
export const expForLevel = (level: number) => level ** 3;

/** La experiencia guardada nunca baja de la mínima de su nivel (las partidas nuevas empiezan con exp 0). */
export const totalExp = (level: number, exp: number) => Math.max(exp, expForLevel(level));

export interface ExpResult {
  level: number;
  exp: number;
  /** Niveles ganados con esta experiencia. */
  gained: number;
}

export function applyExp(level: number, exp: number, gain: number): ExpResult {
  let total = totalExp(level, exp) + Math.max(0, Math.floor(gain));
  let lv = level;
  while (lv < MAX_LEVEL && total >= expForLevel(lv + 1)) lv += 1;
  if (lv === MAX_LEVEL) total = Math.max(total, expForLevel(MAX_LEVEL));
  return { level: lv, exp: total, gained: lv - level };
}

/** Experiencia total de derrotar a estos rivales. */
export const expForDefeated = (enemyLevels: number[]) =>
  enemyLevels.reduce((sum, l) => sum + l * getSetting('exp.per_enemy_level'), 0);

/** Reparte la experiencia a partes iguales entre los participantes (mínimo 1 cada uno). */
export const expShare = (total: number, participants: number) =>
  participants > 0 ? Math.max(1, Math.floor(total / participants)) : 0;
