import { hex, mix, shade } from './lib/color.mjs';
import { box, cone, cylinder, place, roof, sphere, wobble } from './lib/geometry.mjs';
import { Piece } from './lib/build.mjs';

/**
 * Las piezas del mundo, una función por pieza que recibe su generador de números con semilla y devuelve la `Piece`.
 * Colores en una paleta cálida y algo desaturada (estilo diorama) para que casen con los sprites de píxel.
 * Los nombres tienen que coincidir con los de `src/engine/models/catalog.ts` (lo comprueba una prueba).
 */

export const PALETTE = {
  bark: hex('#6e4a2c'),
  barkDark: hex('#4f3520'),
  leafA: hex('#4f9a4a'),
  leafB: hex('#3f8a45'),
  leafC: hex('#62a84e'),
  pine: hex('#2f7a47'),
  pineDark: hex('#256339'),
  rock: hex('#8d8f96'),
  rockDark: hex('#6e7078'),
  moss: hex('#6f9a55'),
  plaster: hex('#dcc9a6'),
  timber: hex('#5a3d28'),
  foundation: hex('#8a8478'),
  tile: hex('#8f3d33'),
  glass: hex('#86b6d8'),
  stoneWall: hex('#9a9cab'),
  slate: hex('#4f5d80'),
  tower: hex('#6f7384'),
  towerDark: hex('#4d5163'),
  pole: hex('#5a4636'),
  banner: hex('#2f6fd0'),
  gold: hex('#e0b64a'),
  brazier: hex('#4a4650'),
  flameA: hex('#ff8a2b'),
  flameB: hex('#ffd27a'),
  stem: hex('#4a8a3e'),
  petalYellow: hex('#f4d03f'),
  petalPink: hex('#e8618c'),
  petalWhite: hex('#f3f0e6'),
  petalBlue: hex('#7a9ae0'),
  sandA: hex('#c99d66'),
  sandB: hex('#b8854f'),
  sandC: hex('#d8ad74'),
  basalt: hex('#4a3f45'),
  basaltDark: hex('#2f282d'),
  lava: hex('#ff5a14'),
  lavaHot: hex('#ffb347'),
  crust: hex('#3a1f1a'),
  dryGrass: hex('#b9a45a'),
  dryGrassB: hex('#a08a45'),
  pebble: hex('#5b5860'),
  pebbleDark: hex('#3f3d44'),
  ice: hex('#bfe6f5'),
  iceLight: hex('#e8f7fd'),
  iceCrack: hex('#86bdd8'),
  crystalA: hex('#9fdcf2'),
  crystalB: hex('#c6ecf9'),
  snow: hex('#eef3f8'),
  chestWood: hex('#8a5a2e'),
  chestWoodDark: hex('#5b3a1e'),
  chestIron: hex('#4a4650'),
  gateIron: hex('#3b3945'),
  switchStone: hex('#6c6f7c'),
  switchOff: hex('#2c3246'),
  rodMetal: hex('#8b8f9c'),
  waterBlue: hex('#4aa8ff'),
  plateBlue: hex('#8fd0ff'),
  slateRock: hex('#5c5868'),
  slateRockDark: hex('#403d4c'),
  deadWood: hex('#5b4a40'),
  deadWoodDark: hex('#3e3029'),
  ruinStone: hex('#8a8695'),
  ruinStoneDark: hex('#615e6e'),
  ruinMoss: hex('#5f7a52'),
  stormA: hex('#ffd93b'),
  stormB: hex('#fff3a0'),
  scorch: hex('#2c2830'),
  scorchLight: hex('#3d3842'),
  frostRock: hex('#7d8aa0'),
  frostRockDark: hex('#5d6a82'),
  reed: hex('#5f8f4a'),
  cattail: hex('#6e4a2c'),
  pad: hex('#3f8f4f'),
  padDark: hex('#2f7440'),
};

/**
 * Casa de 4×3 casillas (la huella de las `W` del mapa), con la puerta hacia +Z. Cuerpo con zócalo, vigas, tejado a dos
 * aguas, chimenea, puerta con escalón y ventanas en las cuatro fachadas. `style` cambia materiales y colores.
 */
function house(name, style) {
  const p = new Piece(name);
  const W = 3.62, D = 2.62, H = 1.1, BASE = 0.16;
  p.add(place(box(W + 0.22, BASE, D + 0.22), { at: [0, 0, 0] }), style.foundation);
  p.add(place(box(W, H, D), { at: [0, BASE, 0] }), style.wall);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.add(place(box(0.14, H, 0.14), { at: [sx * (W / 2 - 0.02), BASE, sz * (D / 2 - 0.02)] }), style.timber);
  p.add(place(box(W + 0.06, 0.1, D + 0.06), { at: [0, BASE + H - 0.08, 0] }), style.timber);
  const zf = D / 2;
  p.add(place(box(0.74, 0.96, 0.05), { at: [0, BASE, zf + 0.005] }), style.timber);
  p.add(place(box(0.6, 0.86, 0.07), { at: [0, BASE, zf + 0.012] }), style.door);
  p.add(place(box(0.05, 0.06, 0.08), { at: [0.2, BASE + 0.42, zf + 0.05] }), PALETTE.gold);
  p.add(place(box(0.95, 0.07, 0.3), { at: [0, 0, zf + 0.12] }), style.foundation);
  const win = (x, z, rotY) => {
    p.add(place(box(0.5, 0.46, 0.05), { at: [x, BASE + 0.4, z], rot: [0, rotY, 0] }), style.timber);
    p.add(place(box(0.38, 0.34, 0.07), { at: [x, BASE + 0.46, z], rot: [0, rotY, 0] }), PALETTE.glass);
  };
  win(-1.15, zf, 0);
  win(1.15, zf, 0);
  win(0, -zf, 0);
  win(-W / 2 - 0.005, 0, 90);
  win(W / 2 + 0.005, 0, 90);
  p.add(place(roof(W + 0.5, 0.98, D + 0.5), { at: [0, BASE + H, 0] }), style.roof, { top: shade(style.roof, 1.35) });
  p.add(place(box(W + 0.54, 0.07, 0.1), { at: [0, BASE + H + 0.98, 0] }), style.timber);
  p.add(place(box(0.34, 0.74, 0.34), { at: [W / 4, BASE + H + 0.35, -D / 5] }), style.chimney);
  p.add(place(box(0.42, 0.07, 0.42), { at: [W / 4, BASE + H + 1.07, -D / 5] }), style.foundation);
  return p;
}

/** Un interruptor del mundo (apagado o encendido): pedestal de piedra y un remate que cambia de estilo y de color. */
function switchPiece(name, style, on) {
  const p = new Piece(name);
  const lit = { brazier: PALETTE.flameA, rod: PALETTE.stormA, plate: PALETTE.plateBlue, wheel: PALETTE.waterBlue }[style];
  const litHot = { brazier: PALETTE.flameB, rod: PALETTE.stormB, plate: PALETTE.iceLight, wheel: PALETTE.plateBlue }[style];
  const dark = PALETTE.switchOff;
  if (style === 'plate') {
    p.add(place(box(0.7, 0.08, 0.7), { at: [0, 0, 0] }), PALETTE.switchStone, { top: shade(PALETTE.switchStone, 1.2) });
    p.add(place(box(0.5, 0.05, 0.5), { at: [0, 0.08, 0] }), on ? lit : dark, on ? { glow: true } : { top: shade(dark, 1.4) });
    if (on) p.add(place(box(0.3, 0.02, 0.3), { at: [0, 0.13, 0] }), litHot, { glow: true });
    return p;
  }
  p.add(place(cylinder({ radius: 0.27, radiusTop: 0.22, height: 0.34, sides: 8 }), { at: [0, 0, 0] }), PALETTE.switchStone, { top: shade(PALETTE.switchStone, 1.2) });
  if (style === 'brazier') {
    p.add(place(cylinder({ radius: 0.2, radiusTop: 0.28, height: 0.16, sides: 8 }), { at: [0, 0.34, 0] }), PALETTE.brazier, { top: shade(PALETTE.brazier, 1.3) });
    if (on) {
      p.add(place(cone({ radius: 0.2, height: 0.42, sides: 6 }), { at: [0, 0.5, 0] }), lit, { glow: true });
      p.add(place(cone({ radius: 0.11, height: 0.3, sides: 5 }), { at: [0.02, 0.52, 0.01] }), litHot, { glow: true });
    }
  } else if (style === 'rod') {
    p.add(place(cylinder({ radius: 0.035, radiusTop: 0.02, height: 0.8, sides: 5 }), { at: [0, 0.34, 0] }), PALETTE.rodMetal);
    p.add(place(cone({ radius: 0.05, height: 0.1, sides: 5 }), { at: [0, 1.12, 0] }), on ? lit : PALETTE.rodMetal, on ? { glow: true } : {});
    p.add(place(box(0.34, 0.025, 0.025), { at: [0, 0.8, 0] }), PALETTE.rodMetal);
    if (on) {
      p.add(place(sphere({ radius: 0.09, rings: 2, sides: 6 }), { at: [0, 1.1, 0] }), litHot, { glow: true });
      p.add(place(cylinder({ radius: 0.2, height: 0.012, sides: 8 }), { at: [0, 0.35, 0] }), lit, { glow: true });
    }
  } else {
    p.add(place(cylinder({ radius: 0.04, height: 0.5, sides: 5 }), { at: [0, 0.34, 0] }), PALETTE.rodMetal);
    const cy = 0.66;
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2;
      p.add(place(box(0.16, 0.06, 0.06), { at: [Math.cos(a) * 0.27, cy + Math.sin(a) * 0.27 - 0.03, 0], rot: [0, 0, (a * 180) / Math.PI + 90] }), on ? lit : dark, on ? { glow: true } : {});
    }
    for (let k = 0; k < 4; k++) {
      p.add(place(box(0.5, 0.04, 0.04), { at: [0, cy - 0.02, 0], rot: [0, 0, k * 45] }), on ? litHot : PALETTE.rodMetal, on ? { glow: true } : {});
    }
  }
  return p;
}

export const PIECE_BUILDERS = {
  /** Árbol de copa redonda: tronco y tres masas de hojas apiladas. */
  'tree-round-a': (name, rand) => {
    const p = new Piece(name);
    p.add(cylinder({ radius: 0.13, radiusTop: 0.09, height: 0.75, sides: 6 }), PALETTE.bark);
    p.add(place(cylinder({ radius: 0.17, radiusTop: 0.13, height: 0.14, sides: 6 }), { at: [0, 0, 0] }), PALETTE.barkDark);
    const blob = (r, y, dx, dz, color, seed) =>
      p.add(wobble(place(sphere({ radius: r, rings: 4, sides: 8, sy: 0.9 }), { at: [dx, y, dz] }), 0.085, seed), color, { top: shade(color, 1.4) });
    blob(0.5, 0.5, 0, 0, PALETTE.leafB, 11);
    blob(0.27, 0.6, 0.34, -0.1, PALETTE.leafB, 5);
    blob(0.25, 0.64, -0.33, 0.12, PALETTE.leafA, 8);
    blob(0.4, 0.92, rand.range(-0.08, 0.08), rand.range(-0.08, 0.08), PALETTE.leafA, 23);
    blob(0.28, 1.3, rand.range(-0.05, 0.05), rand.range(-0.05, 0.05), PALETTE.leafC, 37);
    return p;
  },

  /** Pino: tronco corto y tres pisos de conos. */
  'tree-pine-a': (name, rand) => {
    const p = new Piece(name);
    p.add(cylinder({ radius: 0.11, radiusTop: 0.08, height: 0.5, sides: 6 }), PALETTE.bark);
    const tier = (r, h, y, color, seed) =>
      p.add(wobble(place(cone({ radius: r, height: h, sides: 7 }), { at: [0, y, 0], rot: [0, rand.range(0, 60), 0] }), 0.03, seed), color, { top: shade(color, 1.3) });
    tier(0.56, 0.72, 0.3, PALETTE.pineDark, 5);
    tier(0.44, 0.66, 0.72, PALETTE.pine, 9);
    tier(0.3, 0.62, 1.12, mix(PALETTE.pine, PALETTE.leafC, 0.25), 13);
    return p;
  },

  /** Arbusto bajo: tres masas pequeñas de hojas. */
  'bush-a': (name, rand) => {
    const p = new Piece(name);
    const blob = (r, x, z, color, seed) =>
      p.add(wobble(place(sphere({ radius: r, rings: 3, sides: 7, sy: 0.85 }), { at: [x, 0, z] }), 0.05, seed), color, { top: shade(color, 1.4) });
    blob(0.34, 0, 0, PALETTE.leafB, 3);
    blob(0.27, -0.3, 0.12, PALETTE.leafA, 7);
    blob(0.25, 0.29, -0.08 + rand.range(-0.04, 0.04), PALETTE.leafC, 19);
    blob(0.2, 0.05, 0.3, PALETTE.leafA, 21);
    return p;
  },

  /** Roca grande con dos piedras pequeñas al lado. */
  'rock-a': (name, rand) => {
    const p = new Piece(name);
    p.add(wobble(sphere({ radius: 0.4, rings: 4, sides: 8, sy: 0.78 }), 0.1, 2), PALETTE.rock, { top: mix(PALETTE.rock, PALETTE.moss, 0.35) });
    p.add(wobble(place(sphere({ radius: 0.25, rings: 3, sides: 7, sy: 0.7 }), { at: [0.36, 0, 0.14] }), 0.07, 4), PALETTE.rockDark, { top: PALETTE.rock });
    p.add(wobble(place(sphere({ radius: 0.15, rings: 3, sides: 6, sy: 0.7 }), { at: [-0.34, 0, 0.3 + rand.range(-0.03, 0.03)] }), 0.04, 6), PALETTE.rock);
    return p;
  },

  /** Casa de madera y yeso con tejado de teja roja (la Aldea). */
  'house-a': (name) =>
    house(name, { wall: PALETTE.plaster, foundation: PALETTE.foundation, timber: PALETTE.timber, door: hex('#7a4a2a'), roof: PALETTE.tile, chimney: PALETTE.rockDark }),

  /** Edificio de piedra con tejado de pizarra (los puestos del Paso de los Vigías). */
  'house-b': (name) =>
    house(name, { wall: PALETTE.stoneWall, foundation: PALETTE.rockDark, timber: PALETTE.barkDark, door: PALETTE.bark, roof: PALETTE.slate, chimney: PALETTE.towerDark }),

  /** Torre de vigía redonda con almenas y tejado cónico. */
  'tower-a': (name) => {
    const p = new Piece(name);
    p.add(cylinder({ radius: 0.46, radiusTop: 0.38, height: 1.65, sides: 8 }), PALETTE.tower, { top: shade(PALETTE.tower, 1.3) });
    p.add(cylinder({ radius: 0.5, radiusTop: 0.5, height: 0.1, sides: 8 }), PALETTE.towerDark);
    p.add(place(cylinder({ radius: 0.5, radiusTop: 0.5, height: 0.2, sides: 8 }), { at: [0, 1.6, 0] }), PALETTE.towerDark);
    for (const [y, rot] of [[0.55, 0], [1.1, 90]]) p.add(place(box(0.08, 0.28, 0.05), { at: [0, y, 0.4], rot: [0, rot, 0] }), hex('#25272f'));
    p.add(place(cone({ radius: 0.56, height: 0.7, sides: 8 }), { at: [0, 1.8, 0] }), PALETTE.tile, { top: shade(PALETTE.tile, 1.3) });
    p.add(place(cylinder({ radius: 0.02, radiusTop: 0.02, height: 0.18, sides: 4 }), { at: [0, 2.5, 0] }), PALETTE.pole);
    return p;
  },

  /** Poste con estandarte azul. */
  'banner-a': (name) => {
    const p = new Piece(name);
    p.add(cylinder({ radius: 0.16, radiusTop: 0.13, height: 0.14, sides: 6 }), PALETTE.rockDark);
    p.add(cylinder({ radius: 0.04, radiusTop: 0.035, height: 1.72, sides: 5 }), PALETTE.pole);
    p.add(place(sphere({ radius: 0.07, rings: 2, sides: 6 }), { at: [0, 1.74, 0] }), PALETTE.gold);
    p.add(place(box(0.36, 0.62, 0.035), { at: [0.2, 1.0, 0] }), PALETTE.banner);
    p.add(place(box(0.16, 0.16, 0.04), { at: [0.2, 1.24, 0] }), PALETTE.gold);
    return p;
  },

  /** Brasero de piedra con llama. */
  'brazier-a': (name) => {
    const p = new Piece(name);
    p.add(cylinder({ radius: 0.22, radiusTop: 0.12, height: 0.3, sides: 6 }), PALETTE.brazier);
    p.add(place(cylinder({ radius: 0.3, radiusTop: 0.34, height: 0.2, sides: 7 }), { at: [0, 0.3, 0] }), PALETTE.rockDark, { top: PALETTE.brazier });
    p.add(place(cone({ radius: 0.24, height: 0.52, sides: 6 }), { at: [0, 0.48, 0] }), PALETTE.flameA, { glow: true });
    p.add(place(cone({ radius: 0.13, height: 0.34, sides: 5 }), { at: [0.03, 0.5, 0.02] }), PALETTE.flameB, { glow: true });
    return p;
  },

  /** Mata de flores: tallos finos con corolas amarillas, rosas, blancas y azules. */
  'flowers-a': (name, rand) => {
    const p = new Piece(name);
    const petals = [PALETTE.petalYellow, PALETTE.petalPink, PALETTE.petalWhite, PALETTE.petalYellow, PALETTE.petalPink, PALETTE.petalBlue];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + rand.range(-0.4, 0.4);
      const r = rand.range(0.12, 0.34);
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      const h = rand.range(0.16, 0.3);
      p.add(place(cylinder({ radius: 0.014, radiusTop: 0.01, height: h, sides: 4 }), { at: [x, 0, z], rot: [rand.range(-8, 8), 0, rand.range(-8, 8)] }), PALETTE.stem);
      p.add(place(sphere({ radius: 0.062, rings: 2, sides: 5, sy: 0.7 }), { at: [x, h, z] }), petals[i], { top: shade(petals[i], 1.15) });
      p.add(place(sphere({ radius: 0.025, rings: 2, sides: 4 }), { at: [x, h + 0.025, z] }), PALETTE.gold);
    }
    for (let i = 0; i < 3; i++) {
      const a = rand.range(0, Math.PI * 2);
      p.add(place(sphere({ radius: 0.09, rings: 2, sides: 5, sy: 0.5 }), { at: [Math.cos(a) * 0.2, 0, Math.sin(a) * 0.2] }), PALETTE.leafB);
    }
    return p;
  },

  /** Mata de hierba alta: unas hojas finas inclinadas hacia fuera. */
  'tuft-a': (name, rand) => {
    const p = new Piece(name);
    const greens = [PALETTE.leafA, PALETTE.leafC, PALETTE.moss, PALETTE.leafB];
    for (let i = 0; i < 6; i++) {
      const a = ((i / 6) * 360 + rand.range(-20, 20)) * (Math.PI / 180);
      const lean = rand.range(8, 24);
      p.add(
        place(cone({ radius: 0.045, height: rand.range(0.2, 0.34), sides: 3 }), { at: [Math.cos(a) * 0.05, 0, Math.sin(a) * 0.05], rot: [lean * Math.sin(a), 0, -lean * Math.cos(a)] }),
        greens[i % greens.length],
        { top: shade(greens[i % greens.length], 1.3) },
      );
    }
    return p;
  },

  /** Mesa de arenisca: tres capas apiladas, cada vez más estrechas (las dunas de la Ruta de la Ceniza). */
  'rock-b': (name, rand) => {
    const p = new Piece(name);
    const layers = [[0.46, 0.34, PALETTE.sandB], [0.4, 0.3, PALETTE.sandA], [0.33, 0.34, PALETTE.sandC], [0.24, 0.22, PALETTE.sandA]];
    let y = 0;
    layers.forEach(([r, h, c], i) => {
      p.add(wobble(place(cylinder({ radius: r, radiusTop: r * 0.92, height: h, sides: 7 }), { at: [rand.range(-0.03, 0.03), y, rand.range(-0.03, 0.03)], rot: [0, i * 23, 0] }), 0.04, 3 + i), c, { top: shade(c, 1.25) });
      y += h - 0.02;
    });
    p.add(wobble(place(sphere({ radius: 0.17, rings: 3, sides: 6, sy: 0.7 }), { at: [0.46, 0, 0.2] }), 0.04, 9), PALETTE.sandB);
    return p;
  },

  /** Roca volcánica: lascas de basalto oscuro con una grieta de brasa. */
  'rock-c': (name, rand) => {
    const p = new Piece(name);
    const shard = (r, h, x, z, c, seed, lean) =>
      p.add(wobble(place(cone({ radius: r, height: h, sides: 5 }), { at: [x, 0.05, z], rot: [lean[0], rand.range(0, 70), lean[1]] }), 0.035, seed), c, { top: shade(c, 1.45) });
    shard(0.34, 0.74, 0, 0, PALETTE.basalt, 2, [0, 0]);
    shard(0.24, 0.5, 0.3, 0.12, PALETTE.basaltDark, 5, [0, -10]);
    shard(0.2, 0.42, -0.27, 0.2, PALETTE.basalt, 8, [8, 6]);
    shard(0.15, 0.3, 0.05, -0.32, PALETTE.basaltDark, 11, [-8, 0]);
    p.add(place(box(0.05, 0.36, 0.05), { at: [0.06, 0.06, 0.3], rot: [14, 0, 8] }), PALETTE.lava, { glow: true });
    p.add(place(box(0.04, 0.22, 0.04), { at: [-0.12, 0.1, 0.26], rot: [10, 0, -12] }), PALETTE.lavaHot, { glow: true });
    return p;
  },

  /** Una casilla de lava: losa brillante con costras oscuras y brasas. Las vecinas se unen sin costuras. */
  'lava-a': (name, rand) => {
    const p = new Piece(name);
    p.add(place(box(1, 0.05, 1), { at: [0, 0, 0] }), PALETTE.lava, { glow: true });
    for (let i = 0; i < 3; i++) {
      const x = rand.range(-0.28, 0.28);
      const z = rand.range(-0.28, 0.28);
      p.add(place(cylinder({ radius: rand.range(0.14, 0.24), height: 0.02, sides: 6 }), { at: [x, 0.05, z], rot: [0, rand.range(0, 60), 0] }), PALETTE.crust);
    }
    for (let i = 0; i < 3; i++) p.add(place(cylinder({ radius: rand.range(0.04, 0.08), height: 0.012, sides: 5 }), { at: [rand.range(-0.4, 0.4), 0.052, rand.range(-0.4, 0.4)] }), PALETTE.lavaHot, { glow: true });
    return p;
  },

  /** Mata de hierba seca para las dunas. */
  'drygrass-a': (name, rand) => {
    const p = new Piece(name);
    const cols = [PALETTE.dryGrass, PALETTE.dryGrassB, PALETTE.sandC];
    for (let i = 0; i < 5; i++) {
      const a = ((i / 5) * 360 + rand.range(-25, 25)) * (Math.PI / 180);
      const lean = rand.range(10, 28);
      p.add(
        place(cone({ radius: 0.04, height: rand.range(0.18, 0.32), sides: 3 }), { at: [Math.cos(a) * 0.05, 0, Math.sin(a) * 0.05], rot: [lean * Math.sin(a), 0, -lean * Math.cos(a)] }),
        cols[i % cols.length],
        { top: shade(cols[i % cols.length], 1.25) },
      );
    }
    return p;
  },

  /** Guijarros oscuros sueltos (ceniza y piedra). */
  'pebbles-a': (name, rand) => {
    const p = new Piece(name);
    for (let i = 0; i < 4; i++) {
      p.add(
        wobble(place(sphere({ radius: rand.range(0.05, 0.1), rings: 2, sides: 5, sy: 0.55 }), { at: [rand.range(-0.28, 0.28), 0, rand.range(-0.28, 0.28)] }), 0.015, 2 + i),
        i % 2 ? PALETTE.pebble : PALETTE.pebbleDark,
        { top: shade(i % 2 ? PALETTE.pebble : PALETTE.pebbleDark, 1.3) },
      );
    }
    return p;
  },

  /** Roca helada: gris azulado con casquete de nieve. */
  'rock-d': (name, rand) => {
    const p = new Piece(name);
    p.add(wobble(sphere({ radius: 0.4, rings: 4, sides: 8, sy: 0.78 }), 0.1, 2), PALETTE.frostRock, { top: PALETTE.snow });
    p.add(wobble(place(sphere({ radius: 0.25, rings: 3, sides: 7, sy: 0.7 }), { at: [0.36, 0, 0.14] }), 0.07, 4), PALETTE.frostRockDark, { top: PALETTE.snow });
    p.add(wobble(place(sphere({ radius: 0.15, rings: 3, sides: 6, sy: 0.7 }), { at: [-0.34, 0, 0.3 + rand.range(-0.03, 0.03)] }), 0.04, 6), PALETTE.frostRock, { top: PALETTE.snow });
    return p;
  },

  /** Una casilla de hielo: losa pálida con grietas y manchas de escarcha. Las vecinas se unen sin costuras. */
  'ice-a': (name, rand) => {
    const p = new Piece(name);
    p.add(place(box(1, 0.05, 1), { at: [0, 0, 0] }), PALETTE.ice, { top: PALETTE.iceLight });
    for (let i = 0; i < 2; i++) {
      p.add(place(box(rand.range(0.45, 0.85), 0.004, 0.018), { at: [rand.range(-0.15, 0.15), 0.05, rand.range(-0.3, 0.3)], rot: [0, rand.range(0, 180), 0] }), PALETTE.iceCrack);
    }
    for (let i = 0; i < 2; i++) {
      p.add(place(cylinder({ radius: rand.range(0.1, 0.2), height: 0.004, sides: 7 }), { at: [rand.range(-0.3, 0.3), 0.05, rand.range(-0.3, 0.3)] }), PALETTE.iceLight);
    }
    return p;
  },

  /** Montoncito de nieve. */
  'snowmound-a': (name, rand) => {
    const p = new Piece(name);
    p.add(wobble(place(sphere({ radius: 0.28, rings: 3, sides: 7, sy: 0.42 }), { at: [0, 0, 0] }), 0.025, 3), PALETTE.snow);
    p.add(wobble(place(sphere({ radius: 0.17, rings: 3, sides: 6, sy: 0.45 }), { at: [0.24, 0, 0.1 + rand.range(-0.03, 0.03)] }), 0.02, 5), PALETTE.snow);
    return p;
  },

  /** Racimo de cristales de hielo. */
  'icecrystal-a': (name, rand) => {
    const p = new Piece(name);
    const shard = (r, h, x, z, c, lean) =>
      p.add(place(cone({ radius: r, height: h, sides: 5 }), { at: [x, 0.03, z], rot: [lean[0], rand.range(0, 70), lean[1]] }), c, { top: shade(c, 1.15) });
    shard(0.1, 0.46, 0, 0, PALETTE.crystalA, [0, 0]);
    shard(0.07, 0.3, 0.14, 0.06, PALETTE.crystalB, [0, -12]);
    shard(0.06, 0.24, -0.12, 0.09, PALETTE.crystalA, [10, 6]);
    return p;
  },

  /** Cañas con espadañas para las orillas. */
  'reeds-a': (name, rand) => {
    const p = new Piece(name);
    for (let i = 0; i < 6; i++) {
      const a = rand.range(0, Math.PI * 2);
      const r = rand.range(0.05, 0.28);
      const h = rand.range(0.5, 0.82);
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      const lx = rand.range(-7, 7);
      const lz = rand.range(-7, 7);
      p.add(place(cylinder({ radius: 0.014, radiusTop: 0.009, height: h, sides: 4 }), { at: [x, 0, z], rot: [lx, 0, lz] }), PALETTE.reed);
      if (i % 2 === 0) p.add(place(cylinder({ radius: 0.032, radiusTop: 0.026, height: 0.12, sides: 5 }), { at: [x + Math.sin((lz * Math.PI) / 180) * -h * 0.98, h * 0.88, z + Math.sin((lx * Math.PI) / 180) * h * 0.98] }), PALETTE.cattail);
    }
    return p;
  },

  /** Nenúfares: hojas planas con una flor rosa. Se coloca sobre el agua. */
  'lilypad-a': (name, rand) => {
    const p = new Piece(name);
    const pad = (x, z, r, c) => p.add(place(cylinder({ radius: r, height: 0.012, sides: 8 }), { at: [x, 0, z], rot: [0, rand.range(0, 45), 0] }), c, { top: shade(c, 1.3) });
    pad(0, 0, 0.2, PALETTE.pad);
    pad(0.28, 0.16, 0.14, PALETTE.padDark);
    pad(-0.22, 0.24, 0.12, PALETTE.pad);
    p.add(place(sphere({ radius: 0.045, rings: 2, sides: 5, sy: 0.8 }), { at: [0.02, 0.012, -0.02] }), PALETTE.petalPink);
    return p;
  },

  /** Roca de pizarra oscura con vetas violáceas: la de las ruinas y el camino de la Grieta. */
  'rock-e': (name, rand) => {
    const p = new Piece(name);
    p.add(wobble(sphere({ radius: 0.4, rings: 4, sides: 7, sy: 0.82 }), 0.12, 2), PALETTE.slateRock, { top: shade(PALETTE.slateRock, 1.25) });
    p.add(wobble(place(sphere({ radius: 0.24, rings: 3, sides: 6, sy: 0.75 }), { at: [0.35, 0, 0.12] }), 0.08, 4), PALETTE.slateRockDark);
    p.add(wobble(place(sphere({ radius: 0.14, rings: 3, sides: 5, sy: 0.7 }), { at: [-0.33, 0, 0.28 + rand.range(-0.03, 0.03)] }), 0.04, 6), PALETTE.slateRock);
    return p;
  },

  /** Árbol muerto: tronco retorcido y ramas sin hojas. */
  'tree-dead-a': (name, rand) => {
    const p = new Piece(name);
    p.add(wobble(cylinder({ radius: 0.13, radiusTop: 0.06, height: 1.2, sides: 6 }), 0.02, 3), PALETTE.deadWood);
    const branch = (y, ang, len, tilt) =>
      p.add(place(cylinder({ radius: 0.045, radiusTop: 0.012, height: len, sides: 4 }), { at: [0, y, 0], rot: [tilt, ang, 0] }), PALETTE.deadWoodDark);
    branch(0.75, rand.range(0, 60), 0.62, 42);
    branch(0.95, rand.range(120, 180), 0.5, -40);
    branch(1.1, rand.range(240, 300), 0.42, 38);
    p.add(place(cylinder({ radius: 0.05, radiusTop: 0.01, height: 0.45, sides: 4 }), { at: [0, 1.15, 0], rot: [rand.range(-14, 14), 0, rand.range(-14, 14)] }), PALETTE.deadWood);
    return p;
  },

  /** Escombros: un montón de bloques rotos de piedra. */
  'rubble-a': (name, rand) => {
    const p = new Piece(name);
    for (let i = 0; i < 5; i++) {
      const w = rand.range(0.14, 0.3);
      const h = rand.range(0.08, 0.2);
      const c = i % 2 ? PALETTE.ruinStone : PALETTE.ruinStoneDark;
      p.add(wobble(place(box(w, h, rand.range(0.12, 0.26)), { at: [rand.range(-0.28, 0.28), 0, rand.range(-0.28, 0.28)], rot: [rand.range(-8, 8), rand.range(0, 90), rand.range(-8, 8)] }), 0.015, i + 3), c, { top: shade(c, 1.25) });
    }
    p.add(wobble(place(sphere({ radius: 0.1, rings: 2, sides: 5, sy: 0.4 }), { at: [rand.range(-0.2, 0.2), 0, rand.range(-0.2, 0.2)] }), 0.02, 9), PALETTE.ruinMoss);
    return p;
  },

  /** Columna rota: base, fuste partido en diagonal y un tambor caído al lado. */
  'column-a': (name, rand) => {
    const p = new Piece(name);
    p.add(place(box(0.5, 0.12, 0.5), { at: [0, 0, 0] }), PALETTE.ruinStoneDark, { top: shade(PALETTE.ruinStoneDark, 1.2) });
    p.add(wobble(cylinder({ radius: 0.19, radiusTop: 0.17, height: 0.62 + rand.range(0, 0.25), sides: 8 }), 0.012, 2), PALETTE.ruinStone, { top: shade(PALETTE.ruinStone, 1.2) });
    p.add(place(cylinder({ radius: 0.17, radiusTop: 0.16, height: 0.3, sides: 8 }), { at: [0.38, 0.17, 0.2], rot: [0, rand.range(0, 90), 82] }), PALETTE.ruinStone);
    p.add(wobble(place(sphere({ radius: 0.09, rings: 2, sides: 5, sy: 0.5 }), { at: [-0.28, 0.0, -0.26] }), 0.02, 7), PALETTE.ruinMoss);
    return p;
  },

  /** Racimo de cristales de tormenta: amarillos y brillantes. */
  'stormcrystal-a': (name, rand) => {
    const p = new Piece(name);
    const shard = (r, h, x, z, c, lean) =>
      p.add(place(cone({ radius: r, height: h, sides: 5 }), { at: [x, 0.03, z], rot: [lean[0], rand.range(0, 70), lean[1]] }), c, { glow: true, top: shade(c, 1.1) });
    p.add(wobble(sphere({ radius: 0.2, rings: 2, sides: 6, sy: 0.3 }), 0.02, 5), PALETTE.slateRock, { top: shade(PALETTE.slateRock, 1.2) });
    shard(0.1, 0.5, 0, 0, PALETTE.stormA, [0, 0]);
    shard(0.07, 0.32, 0.14, 0.06, PALETTE.stormB, [0, -14]);
    shard(0.06, 0.26, -0.13, 0.08, PALETTE.stormA, [12, 6]);
    return p;
  },

  /** Una casilla chamuscada: losa oscura con grietas de rayo brillantes. Las vecinas se unen sin costuras. */
  'scorch-a': (name, rand) => {
    const p = new Piece(name);
    p.add(place(box(1, 0.04, 1), { at: [0, 0, 0] }), PALETTE.scorch, { top: PALETTE.scorchLight });
    for (let i = 0; i < 3; i++) {
      p.add(place(box(rand.range(0.35, 0.8), 0.006, 0.03), { at: [rand.range(-0.2, 0.2), 0.04, rand.range(-0.3, 0.3)], rot: [0, rand.range(0, 180), 0] }), PALETTE.stormA, { glow: true });
    }
    p.add(place(cylinder({ radius: 0.1, height: 0.006, sides: 6 }), { at: [rand.range(-0.25, 0.25), 0.04, rand.range(-0.25, 0.25)] }), PALETTE.stormB, { glow: true });
    return p;
  },

  /** Verja de hierro: dos pilares de piedra, barrotes con punta de lanza y dos travesaños. Ocupa la casilla a lo ancho (eje x). */
  'gate-a': (name) => {
    const p = new Piece(name);
    p.add(place(box(1, 0.05, 0.3), { at: [0, 0, 0] }), PALETTE.foundation, { top: shade(PALETTE.foundation, 1.2) });
    for (const sx of [-0.45, 0.45]) {
      p.add(place(box(0.12, 1.25, 0.2), { at: [sx, 0.05, 0] }), PALETTE.stoneWall, { top: shade(PALETTE.stoneWall, 1.2) });
      p.add(place(cone({ radius: 0.06, height: 0.14, sides: 4 }), { at: [sx, 1.3, 0] }), PALETTE.towerDark);
    }
    for (const bx of [-0.27, -0.09, 0.09, 0.27]) {
      p.add(place(cylinder({ radius: 0.025, height: 1.05, sides: 4 }), { at: [bx, 0.07, 0] }), PALETTE.gateIron);
      p.add(place(cone({ radius: 0.04, height: 0.12, sides: 4 }), { at: [bx, 1.12, 0] }), PALETTE.gateIron);
    }
    p.add(place(box(0.78, 0.07, 0.07), { at: [0, 0.2, 0] }), PALETTE.gateIron);
    p.add(place(box(0.78, 0.07, 0.07), { at: [0, 0.85, 0] }), PALETTE.gateIron);
    return p;
  },

  /** Cofre (el cuerpo): madera con refuerzos de hierro y cerradura dorada al frente (+z). La tapa es otra pieza. */
  'chest-a': (name) => {
    const p = new Piece(name);
    p.add(place(box(0.62, 0.34, 0.46), { at: [0, 0, 0] }), PALETTE.chestWood, { top: shade(PALETTE.chestWood, 1.15) });
    for (const sx of [-0.2, 0.2]) p.add(place(box(0.07, 0.35, 0.48), { at: [sx, 0, 0] }), PALETTE.chestIron, { top: shade(PALETTE.chestIron, 1.2) });
    p.add(place(box(0.12, 0.12, 0.04), { at: [0, 0.16, 0.235] }), PALETTE.gold);
    p.add(place(box(0.03, 0.05, 0.045), { at: [0, 0.19, 0.24] }), PALETTE.chestWoodDark);
    return p;
  },

  /** Tapa del cofre con el origen en la bisagra (atrás y arriba del cuerpo): el juego la gira alrededor de x al abrirlo. */
  'chestlid-a': (name) => {
    const p = new Piece(name);
    p.add(place(box(0.64, 0.1, 0.48), { at: [0, 0, 0.24] }), PALETTE.chestWood, { top: shade(PALETTE.chestWood, 1.2) });
    p.add(place(box(0.58, 0.05, 0.4), { at: [0, 0.1, 0.24] }), PALETTE.chestWood, { top: shade(PALETTE.chestWood, 1.25) });
    for (const sx of [-0.2, 0.2]) p.add(place(box(0.07, 0.16, 0.5), { at: [sx, 0, 0.24] }), PALETTE.chestIron, { top: shade(PALETTE.chestIron, 1.2) });
    p.add(place(box(0.1, 0.08, 0.04), { at: [0, 0.02, 0.5] }), PALETTE.gold);
    return p;
  },

  ...Object.fromEntries(
    ['brazier', 'rod', 'plate', 'wheel'].flatMap((style) =>
      [false, true].map((on) => [`sw-${style}-${on ? 'on' : 'off'}`, (name) => switchPiece(name, style, on)]),
    ),
  ),
};
