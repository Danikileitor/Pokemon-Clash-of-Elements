import { L, type Text } from './types.ts';

/** Las seis Brasas del Eco: una por Guardián. Solo cuentan para la historia y el acceso, sin bonus de combate. */
export type EmberId = 'moltres' | 'entei' | 'articuno' | 'suicune' | 'zapdos' | 'raikou';

export interface EmberDef {
  id: EmberId;
  /** Quién la entrega. */
  guardian: Text;
  name: Text;
  /** Lo que dice la carta al recibirla. */
  blurb: Text;
  /** Color del brillo (CSS). */
  color: string;
}

/** En el orden en que se consiguen (capítulos 4 a 9). */
export const EMBERS: readonly EmberDef[] = [
  {
    id: 'moltres',
    guardian: L('Moltres', 'Moltres'),
    name: L('Brasa del Alba', 'Ember of Dawn'),
    blurb: L('La llama que despierta el alba aprende a escuchar.', 'The flame that wakes the dawn learns to listen.'),
    color: '#ff9a3c',
  },
  {
    id: 'entei',
    guardian: L('Entei', 'Entei'),
    name: L('Brasa del Volcán', 'Ember of the Volcano'),
    blurb: L('El volcán que camina guarda un calor que ya no quema.', 'The walking volcano keeps a warmth that no longer burns.'),
    color: '#e8553d',
  },
  {
    id: 'articuno',
    guardian: L('Articuno', 'Articuno'),
    name: L('Brasa de la Escarcha', 'Ember of Frost'),
    blurb: L('La escarcha eterna se deja tocar por primera vez.', 'The eternal frost lets itself be touched for the first time.'),
    color: '#7fd6ff',
  },
  {
    id: 'suicune',
    guardian: L('Suicune', 'Suicune'),
    name: L('Brasa de la Aurora', 'Ember of the Aurora'),
    blurb: L('La aurora de las aguas devuelve el reflejo del cielo.', 'The aurora of the waters gives the sky its reflection back.'),
    color: '#4aa8ff',
  },
  {
    id: 'zapdos',
    guardian: L('Zapdos', 'Zapdos'),
    name: L('Brasa del Trueno', 'Ember of Thunder'),
    blurb: L('El trueno que rasga el cielo guarda silencio un instante.', 'The thunder that tears the sky is silent for a moment.'),
    color: '#ffd84a',
  },
  {
    id: 'raikou',
    guardian: L('Raikou', 'Raikou'),
    name: L('Brasa de la Tormenta', 'Ember of the Storm'),
    blurb: L('La tormenta encarnada reconoce, al fin, otra voz.', 'The storm made flesh finally recognises another voice.'),
    color: '#b58cff',
  },
];

/** Bandera de la historia que marca que se tiene una Brasa. */
export const emberFlag = (id: EmberId): string => `ember_${id}`;

export const EMBER_BY_ID: Record<EmberId, EmberDef> = Object.fromEntries(EMBERS.map((e) => [e.id, e])) as Record<EmberId, EmberDef>;

/** Cuántas Brasas se tienen según las banderas de la historia. */
export const countEmbers = (flags: Record<string, boolean>): number => EMBERS.filter((e) => flags[emberFlag(e.id)]).length;
