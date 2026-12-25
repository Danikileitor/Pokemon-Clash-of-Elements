import { useEffect, useMemo, type ReactElement } from 'react';
import { Color, StandardMaterial } from 'playcanvas';
import { Entity } from '@playcanvas/react';
import { Render } from '@playcanvas/react/components';
import { tileToWorld, type Tile, type WorldMapData } from '@/world/map';

const COLORS = {
  grass: '#4f9a4a',
  path: '#c9b27c',
  water: '#2f6fb5',
  trunk: '#6b4423',
  leaves: '#2e7d32',
  rock: '#8b8d93',
  wall: '#1f3d1c',
  petalA: '#f4d03f',
  petalB: '#e8618c',
  ash: '#76727a',
  dune: '#d4b26c',
  ruin: '#4a4654',
  scorch: '#2b2321',
  snow: '#e6edf4',
  stone: '#a3a6b3',
  tower: '#6f7384',
  towerTop: '#4d5163',
  pole: '#5a4636',
  banner: '#2f6fd0',
  house: '#8a6a52',
  roof: '#6a3030',
  brazier: '#4a4650',
  flame: '#ff8a2b',
  lava: '#e4491c',
  lavaCrust: '#3a1c14',
  ice: '#bfe6f5',
  bars: '#5a5f6e',
} as const;

type Palette = Record<keyof typeof COLORS, StandardMaterial>;

function usePalette(): Palette {
  const palette = useMemo(() => {
    const out = {} as Palette;
    for (const [key, hex] of Object.entries(COLORS)) {
      const m = new StandardMaterial();
      m.diffuse = new Color().fromString(hex);
      m.gloss = 0;
      if (key === 'flame' || key === 'lava') m.emissive = new Color().fromString(hex); // las brasas brillan por sí solas
      m.metalness = 0;
      m.update();
      out[key as keyof typeof COLORS] = m;
    }
    return out;
  }, []);
  useEffect(() => () => Object.values(palette).forEach((m) => m.destroy()), [palette]);
  return palette;
}

type V3 = [number, number, number];

/**
 * Terreno y decorado de un mapa con figuras simples (cajas, cilindros, esferas y conos). Es el dibujo «Clásico»:
 * se conserva tal cual como respaldo del dibujo con modelos 3D. Los obstáculos de aquí coinciden con los de `collides`.
 * `skip` (opcional) deja sin dibujar esas casillas y `ground={false}` quita el suelo plano de fondo: los usa el dibujo
 * mejorado para lo que ya pinta con modelos y con su propio terreno.
 */
export function WorldMapClassic({
  map,
  skip,
  skipAt,
  ground = true,
}: {
  map: WorldMapData;
  skip?: ReadonlySet<Tile>;
  /** Casillas concretas (`"tx,tz"`) que tampoco se dibujan. */
  skipAt?: ReadonlySet<string>;
  ground?: boolean;
}) {
  const palette = usePalette();

  const pieces = useMemo(() => {
    const out: ReactElement[] = [];
    let n = 0;
    const add = (type: 'box' | 'cylinder' | 'sphere' | 'cone', position: V3, scale: V3, material: StandardMaterial) =>
      out.push(
        <Entity key={n++} position={position} scale={scale}>
          <Render type={type} material={material} />
        </Entity>,
      );

    // Suelo bajo todo el mapa: hierba, o nieve en los mapas helados (así las rocas y los pinos no se apoyan en verde)
    const scorched = map.tiles.some((row) => row.includes('lava'));
    const dusty = map.tiles.some((row) => row.includes('dune'));
    const ruined = map.tiles.some((row) => row.includes('ruin'));
    const snowy = !scorched && map.tiles.some((row) => row.includes('snow') || row.includes('stone'));
    if (ground) add('box', [0, -0.1, 0], [map.width, 0.2, map.height], scorched || ruined ? palette.scorch : dusty ? palette.dune : snowy ? palette.snow : palette.grass);

    map.tiles.forEach((row, tz) =>
      row.forEach((tile, tx) => {
        if (skip?.has(tile) || skipAt?.has(`${tx},${tz}`)) return;
        const { x, z } = tileToWorld(map, tx, tz);
        const edge = tx === 0 || tz === 0 || tx === map.width - 1 || tz === map.height - 1;
        // Variación determinista para que bosques y flores no parezcan en rejilla.
        const jitter = ((tx * 73 + tz * 151) % 7) / 7;

        switch (tile) {
          case 'path':
            add('box', [x, 0.005, z], [1, 0.02, 1], palette.path);
            break;
          case 'water':
            add('box', [x, -0.04, z], [1, 0.1, 1], palette.water);
            break;
          case 'tree':
            if (edge) {
              // Muro de árboles del borde: más oscuro y alto, para cerrar el mapa
              add('box', [x, 0.9, z], [1, 1.8, 1], palette.wall);
            } else {
              add('cylinder', [x, 0.35, z], [0.28, 0.7, 0.28], palette.trunk);
              add('sphere', [x, 1.15 + jitter * 0.15, z], [0.95, 0.95, 0.95], palette.leaves);
            }
            break;
          case 'rock':
            add('sphere', [x, 0.22, z], [0.7, 0.45, 0.6], palette.rock);
            break;
          case 'ash':
            add('box', [x, 0.006, z], [1, 0.02, 1], palette.ash);
            break;
          case 'snow':
            add('box', [x, 0.01, z], [1, 0.04, 1], palette.snow);
            break;
          case 'dune':
            add('box', [x, 0.008, z], [1, 0.03, 1], palette.dune);
            if (jitter > 0.55) add('sphere', [x + (jitter - 0.7) * 0.5, 0.05, z], [0.5, 0.12, 0.4], palette.dune);
            break;
          case 'ruin':
            add('box', [x, 0.008, z], [1, 0.03, 1], palette.ruin);
            if (jitter > 0.45) add('sphere', [x + (jitter - 0.7) * 0.5, 0.05, z - 0.1], [0.4, 0.1, 0.3], palette.ash);
            break;
          case 'stone':
            add('box', [x, 0.012, z], [1, 0.05, 1], palette.stone);
            break;
          case 'tower':
            add('box', [x, 0.012, z], [1, 0.05, 1], palette.stone);
            add('cylinder', [x, 0.9, z], [0.8, 1.8, 0.8], palette.tower);
            add('cylinder', [x, 1.9, z], [1, 0.2, 1], palette.towerTop);
            add('cone', [x, 2.25, z], [0.9, 0.6, 0.9], palette.towerTop);
            break;
          case 'banner':
            add('box', [x, 0.012, z], [1, 0.05, 1], palette.stone);
            add('cylinder', [x, 0.8, z], [0.08, 1.6, 0.08], palette.pole);
            add('box', [x + 0.2, 1.25, z], [0.32, 0.55, 0.04], palette.banner);
            break;
          case 'wall':
            add('box', [x, 0.6, z], [1, 1.2, 1], palette.house);
            add('box', [x, 1.3, z], [1.12, 0.22, 1.12], palette.roof);
            break;
          case 'ember':
            add('box', [x, 0.005, z], [1, 0.02, 1], palette.path); // los braseros están en la plaza
            add('cylinder', [x, 0.25, z], [0.5, 0.5, 0.5], palette.brazier);
            add('sphere', [x, 0.68 + jitter * 0.06, z], [0.42, 0.5, 0.42], palette.flame);
            break;
          case 'lava':
            add('box', [x, -0.04, z], [1, 0.1, 1], palette.lava);
            if (jitter > 0.4) add('box', [x + (jitter - 0.6) * 0.4, 0.0, z], [0.3, 0.06, 0.24], palette.lavaCrust);
            break;
          case 'ice':
            add('box', [x, 0.014, z], [1, 0.05, 1], palette.ice);
            break;
          case 'gate':
            add('box', [x, 0.01, z], [1, 0.04, 1], palette.stone);
            for (const dx of [-0.36, -0.12, 0.12, 0.36]) add('cylinder', [x + dx, 0.55, z], [0.09, 1.1, 0.09], palette.bars);
            add('box', [x, 1.08, z], [1, 0.12, 0.14], palette.bars);
            add('box', [x, 0.2, z], [1, 0.1, 0.14], palette.bars);
            break;
          case 'flower':
            add('sphere', [x - 0.15, 0.08, z - 0.1], [0.14, 0.14, 0.14], palette.petalA);
            add('sphere', [x + 0.2, 0.08, z + 0.12], [0.14, 0.14, 0.14], palette.petalB);
            break;
        }
      }),
    );
    return out;
  }, [map, palette, skip, skipAt, ground]);

  return <>{pieces}</>;
}
