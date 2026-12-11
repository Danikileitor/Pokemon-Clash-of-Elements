/**
 * Reclutar con el equipo completo: qué miembros se pueden liberar para hacer sitio y cómo quedan los huecos.
 * Lógica pura; la base de datos aplica lo mismo en `release_party_member`.
 */

export interface ReleaseCandidate {
  id: string;
  isStarter: boolean;
  storyLocked: boolean;
}

export type ReleaseBlock = 'starter' | 'story';

/** Motivo por el que NO se puede liberar a este miembro, o null si se puede. */
export function releaseBlock(m: Pick<ReleaseCandidate, 'isStarter' | 'storyLocked'>): ReleaseBlock | null {
  return m.isStarter ? 'starter' : m.storyLocked ? 'story' : null;
}

/** ¿Hay al menos un miembro que se pueda liberar? Si no, no tiene sentido ofrecer el reclutamiento. */
export function hasReleasable(team: ReleaseCandidate[]): boolean {
  return team.some((m) => releaseBlock(m) === null);
}

/** Quita a un miembro y recoloca los huecos sin dejar vacíos (0, 1, 2…), como hace la base de datos. */
export function removeAndCompact<T extends { id: string; slot: number }>(rows: T[], id: string): T[] {
  return rows
    .filter((r) => r.id !== id)
    .sort((a, b) => a.slot - b.slot)
    .map((r, slot) => ({ ...r, slot }));
}
