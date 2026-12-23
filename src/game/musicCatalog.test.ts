import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ZONES } from '@/world/zones';
import {
  DUEL_IDS, ORIGINAL_TRACKS, ZONE_GROUP, allTracks, battleTrack, duelTrack, fallbackTrack, trackFile, trackFor, worldTrack,
} from './musicCatalog';

const MUSIC_DIR = 'public/audio/music';
const GENERATED_DIR = 'public/audio/music/generated';
const sql = readdirSync('supabase/migrations').sort().map((f) => readFileSync(join('supabase/migrations', f), 'utf8')).join('\n');
const serverDuels = [...sql.matchAll(/insert into public\.duels[^;]*;/g)]
  .flatMap((b) => [...b[0].matchAll(/\('([a-z0-9_]+)',\s*'\[/g)])
  .map((m) => m[1]!);

describe('catálogo de música', () => {
  it('toda zona tiene grupo, pista de mundo y pista de combate', () => {
    for (const z of Object.keys(ZONES)) {
      expect(ZONE_GROUP[z as keyof typeof ZONE_GROUP], z).toBeDefined();
      expect(worldTrack(z as never), z).toBeTruthy();
      expect(battleTrack(z as never, null), z).toBeTruthy();
    }
  });

  it('cada duelo del servidor tiene su pista y no hay duelos de más', () => {
    expect(serverDuels.length).toBeGreaterThan(0);
    for (const id of serverDuels) expect(duelTrack(id), `duelo ${id} sin pista`).not.toBeNull();
    for (const id of DUEL_IDS) expect(serverDuels.includes(id), `pista de un duelo inexistente: ${id}`).toBe(true);
  });

  it('las pistas de duelo son todas distintas', () => {
    const ids = DUEL_IDS.map((d) => duelTrack(d));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('los santuarios suenan distinto al resto de su grupo y entre sí', () => {
    const sanct = ['santuario_alba', 'caldera', 'cumbre_escarcha', 'santuario_aurora', 'cumbre_tormenta', 'santuario_rayo'] as const;
    const tracks = sanct.map((z) => worldTrack(z));
    expect(new Set(tracks).size).toBe(sanct.length);
    expect(worldTrack('meadow')).toBe('world-prado');
  });

  it('cada zona de casa tiene su música de mundo y de combate, distinta de las demás', () => {
    const home = ['meadow', 'sendero', 'aldea', 'camino', 'vigias'] as const;
    const world = home.map((z) => worldTrack(z));
    const battle = home.map((z) => battleTrack(z, null));
    expect(new Set(world).size).toBe(home.length);
    expect(new Set(battle).size).toBe(home.length);
    for (const t of [...world, ...battle]) expect(ORIGINAL_TRACKS.includes(t), `${t} es una de las de siempre`).toBe(false);
  });

  it('las pistas de siempre viven fuera de generated y el resto dentro', () => {
    expect(trackFile('menu')).toBe('audio/music/menu.ogg');
    expect(trackFile('meadow')).toBe('audio/music/meadow.ogg');
    expect(trackFile('battle')).toBe('audio/music/battle.ogg');
    expect(trackFile('world-fire')).toBe('audio/music/generated/world-fire.ogg');
    expect(trackFile('duel-trust-raikou')).toBe('audio/music/generated/duel-trust-raikou.ogg');
  });

  it('trackFor elige según pantalla, zona y duelo', () => {
    const base = { inGame: true, screen: 'world', zoneId: 'meadow' as const, duelId: null };
    expect(trackFor({ ...base, inGame: false })).toBe('menu');
    expect(trackFor({ ...base, screen: 'title' })).toBe('menu');
    expect(trackFor(base)).toBe('world-prado');
    expect(trackFor({ ...base, zoneId: 'caldera' })).toBe('sanctuary-caldera');
    expect(trackFor({ ...base, screen: 'battle' })).toBe('battle-prado');
    expect(trackFor({ ...base, screen: 'battle', zoneId: 'trueno' })).toBe('battle-thunder');
    expect(trackFor({ ...base, screen: 'battle', zoneId: 'trueno', duelId: 'zapdos' })).toBe('duel-zapdos');
    expect(trackFor({ ...base, screen: 'battle', duelId: 'choque_fuego' })).toBe('duel-choque-fuego');
  });

  it('si falta un archivo suena la pista de siempre más parecida', () => {
    expect(fallbackTrack('duel-zapdos')).toBe('battle');
    expect(fallbackTrack('battle-ice')).toBe('battle');
    expect(fallbackTrack('world-fire')).toBe('meadow');
    expect(fallbackTrack('sanctuary-rayo')).toBe('meadow');
    expect(fallbackTrack('menu')).toBe('menu');
  });
});

describe('archivos de música', () => {
  it('cada pista del catálogo tiene su .ogg válido', () => {
    for (const t of allTracks()) {
      const p = join('public', trackFile(t));
      expect(existsSync(p), `falta ${p}`).toBe(true);
      expect(readFileSync(p).subarray(0, 4).toString('latin1'), p).toBe('OggS');
      expect(statSync(p).size, p).toBeGreaterThan(50_000);
    }
  });

  it('no hay .ogg sin usar', () => {
    const used = new Set(allTracks().map((t) => `${t}.ogg`));
    for (const f of readdirSync(GENERATED_DIR)) expect(used.has(f), `generated/${f} no está en el catálogo`).toBe(true);
    for (const f of readdirSync(MUSIC_DIR).filter((x) => x.endsWith('.ogg'))) {
      expect(ORIGINAL_TRACKS.includes(f.replace('.ogg', '')), `${f} suelto fuera de generated`).toBe(true);
    }
  });

  it('las de siempre siguen ahí como respaldo', () => {
    for (const t of ORIGINAL_TRACKS) expect(existsSync(join(MUSIC_DIR, `${t}.ogg`)), t).toBe(true);
  });
});
