/**
 * Ajustes y variables del juego que se pueden cambiar desde el panel de administrador (tabla `game_settings`).
 * Módulo puro: guarda los valores en uso y los valida. Sin ajustes cargados (o si la carga falla) el juego usa los
 * valores por defecto de aquí, que son los de siempre.
 */
export type SettingGroup = 'combat' | 'economy' | 'friendship' | 'world' | 'zones';

export interface SettingDef {
  key: string;
  group: SettingGroup;
  default: number;
  min: number;
  max: number;
  step: number;
  /** Solo valores enteros. */
  integer?: boolean;
  label: { es: string; en: string };
  desc: { es: string; en: string };
}

const zoneLevels = (zone: string, name: { es: string; en: string }, min: number, max: number): SettingDef[] => [
  {
    key: `wild.${zone}.min`, group: 'zones', default: min, min: 1, max: 100, step: 1, integer: true,
    label: { es: `${name.es}: nivel mínimo salvaje`, en: `${name.en}: minimum wild level` },
    desc: { es: 'Nivel más bajo de los Pokémon salvajes de la zona.', en: 'Lowest level of the zone’s wild Pokémon.' },
  },
  {
    key: `wild.${zone}.max`, group: 'zones', default: max, min: 1, max: 100, step: 1, integer: true,
    label: { es: `${name.es}: nivel máximo salvaje`, en: `${name.en}: maximum wild level` },
    desc: { es: 'Nivel más alto de los Pokémon salvajes de la zona.', en: 'Highest level of the zone’s wild Pokémon.' },
  },
];

export const SETTING_DEFS: SettingDef[] = [
  {
    key: 'exp.per_enemy_level', group: 'combat', default: 12, min: 0, max: 500, step: 1, integer: true,
    label: { es: 'Experiencia por nivel del rival', en: 'Experience per enemy level' },
    desc: { es: 'Experiencia total que da cada rival derrotado = su nivel × este valor.', en: 'Total experience for each defeated enemy = its level × this value.' },
  },
  {
    key: 'recruit.chance', group: 'combat', default: 0.35, min: 0, max: 1, step: 0.05,
    label: { es: 'Probabilidad de reclutar', en: 'Recruit chance' },
    desc: { es: 'Probabilidad (0 a 1) de que un rival derrotado pida unirse al equipo.', en: 'Chance (0 to 1) that a defeated enemy asks to join the team.' },
  },
  {
    key: 'money.per_enemy_level', group: 'economy', default: 6, min: 0, max: 1000, step: 1, integer: true,
    label: { es: 'Esquirlas por nivel del rival', en: 'Shards per enemy level' },
    desc: { es: 'Esquirlas que da cada rival derrotado = su nivel × este valor.', en: 'Shards for each defeated enemy = its level × this value.' },
  },
  {
    key: 'shop.buy_multiplier', group: 'economy', default: 1, min: 0.1, max: 10, step: 0.1,
    label: { es: 'Multiplicador de precios de compra', en: 'Buy price multiplier' },
    desc: { es: 'Multiplica el precio de todo lo que vende el mercader (1 = precios base).', en: 'Multiplies the price of everything the merchant sells (1 = base prices).' },
  },
  {
    key: 'shop.sell_ratio', group: 'economy', default: 0.5, min: 0, max: 1, step: 0.05,
    label: { es: 'Proporción al vender objetos', en: 'Item sell ratio' },
    desc: { es: 'Fracción del precio base que paga el mercader por un objeto (0 a 1).', en: 'Fraction of the base price the merchant pays for an item (0 to 1).' },
  },
  {
    key: 'shop.material_price', group: 'economy', default: 8, min: 0, max: 1000, step: 1, integer: true,
    label: { es: 'Precio de venta de un material', en: 'Material sell price' },
    desc: { es: 'Esquirlas que paga el mercader por cada material.', en: 'Shards the merchant pays for each material.' },
  },
  {
    key: 'friendship.start', group: 'friendship', default: 70, min: 0, max: 255, step: 1, integer: true,
    label: { es: 'Amistad inicial', en: 'Starting friendship' },
    desc: { es: 'Amistad (0 a 255) con la que se une un Pokémon nuevo.', en: 'Friendship (0 to 255) a new Pokémon joins with.' },
  },
  {
    key: 'friendship.per_win', group: 'friendship', default: 2, min: 0, max: 50, step: 1, integer: true,
    label: { es: 'Amistad por victoria', en: 'Friendship per win' },
    desc: { es: 'Amistad que gana cada participante al ganar un combate.', en: 'Friendship each participant gains after winning a battle.' },
  },
  {
    key: 'friendship.per_level_up', group: 'friendship', default: 3, min: 0, max: 50, step: 1, integer: true,
    label: { es: 'Amistad extra por subir de nivel', en: 'Extra friendship per level-up' },
    desc: { es: 'Amistad adicional si además sube de nivel.', en: 'Additional friendship if it also levels up.' },
  },
  {
    key: 'friendship.to_evolve', group: 'friendship', default: 220, min: 0, max: 255, step: 1, integer: true,
    label: { es: 'Amistad para evolucionar', en: 'Friendship to evolve' },
    desc: { es: 'Amistad necesaria para las evoluciones por amistad.', en: 'Friendship needed for friendship evolutions.' },
  },
  {
    key: 'encounter.chance', group: 'world', default: 0.09, min: 0, max: 1, step: 0.01,
    label: { es: 'Probabilidad de encuentro por casilla', en: 'Encounter chance per tile' },
    desc: { es: 'Probabilidad (0 a 1) de combate salvaje al pisar una casilla de hierba.', en: 'Chance (0 to 1) of a wild battle on each grass tile.' },
  },
  {
    key: 'encounter.grace_steps', group: 'world', default: 6, min: 0, max: 50, step: 1, integer: true,
    label: { es: 'Casillas de gracia', en: 'Grace steps' },
    desc: { es: 'Casillas sin encuentros tras un combate o al cambiar de zona.', en: 'Tiles without encounters after a battle or when changing zone.' },
  },
  ...zoneLevels('meadow', { es: 'Prado del Eco', en: 'Echo Meadow' }, 3, 6),
  ...zoneLevels('sendero', { es: 'Sendero de las Brasas', en: 'Ember Trail' }, 5, 8),
  ...zoneLevels('aldea', { es: 'Aldea de Ceniza', en: 'Ashen Village' }, 6, 9),
  ...zoneLevels('camino', { es: 'Camino de Escarcha', en: 'Frost Road' }, 8, 11),
  ...zoneLevels('alba', { es: 'Risco del Alba', en: 'Dawn Cliff' }, 11, 14),
  ...zoneLevels('ceniza', { es: 'Ruta de la Ceniza', en: 'Ash Road' }, 14, 17),
  ...zoneLevels('escarcha', { es: 'Senda de Escarcha', en: 'Frost Trail' }, 17, 20),
  ...zoneLevels('orilla', { es: 'Orilla de la Aurora', en: 'Dawnshore' }, 20, 23),
  ...zoneLevels('trueno', { es: 'Senda del Trueno', en: 'Thunder Trail' }, 23, 26),
  ...zoneLevels('llanura', { es: 'Llanura de la Tormenta', en: 'Storm Plain' }, 26, 29),
  ...zoneLevels('ruinas', { es: 'Ruinas de la Torre Ceniza', en: 'Ruins of Ash Tower' }, 30, 34),
  ...zoneLevels('camino_grieta', { es: 'Camino de la Grieta', en: 'Rift Road' }, 36, 40),
];

export const SETTING_GROUPS: SettingGroup[] = ['combat', 'economy', 'friendship', 'world', 'zones'];

const DEFS = new Map(SETTING_DEFS.map((d) => [d.key, d]));
export const settingDef = (key: string) => DEFS.get(key);

/** Valores en uso: solo las claves cambiadas respecto a los de por defecto. */
let overrides: Record<string, number> = {};

/** El valor en uso de un ajuste (el cambiado por un administrador o, si no, el de por defecto). */
export function getSetting(key: string): number {
  const def = DEFS.get(key);
  if (!def) throw new Error(`Ajuste desconocido: ${key}`);
  return overrides[key] ?? def.default;
}

export type ParseResult = { ok: true; value: number } | { ok: false; error: 'nan' | 'range' | 'integer' };

/** Valida lo que escribe el administrador: un número dentro del rango (y entero si toca). */
export function parseSetting(def: SettingDef, raw: string | number): ParseResult {
  const text = typeof raw === 'string' ? raw.trim().replace(',', '.') : raw;
  if (text === '' || text === null) return { ok: false, error: 'nan' };
  const value = Number(text);
  if (!Number.isFinite(value)) return { ok: false, error: 'nan' };
  if (def.integer && !Number.isInteger(value)) return { ok: false, error: 'integer' };
  if (value < def.min || value > def.max) return { ok: false, error: 'range' };
  return { ok: true, value };
}

/**
 * Aplica las filas de `game_settings`. Lo desconocido o inválido (borrado a mano, fuera de rango…) se ignora
 * en vez de romper el juego: ese ajuste simplemente conserva su valor por defecto.
 */
export function applySettings(rows: { key: string; value: unknown }[]): void {
  const next: Record<string, number> = {};
  for (const r of rows) {
    const def = DEFS.get(r.key);
    if (!def || typeof r.value !== 'number') continue;
    const parsed = parseSetting(def, r.value);
    if (parsed.ok) next[r.key] = parsed.value;
  }
  overrides = next;
}

export const resetSettings = () => {
  overrides = {};
};

/** Niveles de los Pokémon salvajes de una zona (el máximo nunca baja del mínimo). */
export function wildLevels(zoneId: string, fallback: { min: number; max: number }): { min: number; max: number } {
  if (!DEFS.has(`wild.${zoneId}.min`)) return fallback;
  const min = getSetting(`wild.${zoneId}.min`);
  return { min, max: Math.max(min, getSetting(`wild.${zoneId}.max`)) };
}
