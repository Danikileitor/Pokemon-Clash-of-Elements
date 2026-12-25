import { Document, NodeIO } from '@gltf-transform/core';
import { clean, faceNormal } from './geometry.mjs';
import { mix } from './color.mjs';

/**
 * Una pieza se arma añadiendo formas con un color. Cada forma pasa a vértices con color propio (COLOR_0) y normal de
 * cara (aspecto facetado). Todas las formas «normales» comparten un solo material blanco, así que la pieza entera
 * se dibuja en una sola llamada. Lo que brilla por sí solo (lava, brasas) va aparte con un material emisivo.
 */
export class Piece {
  constructor(name) {
    this.name = name;
    /** material → { positions, normals, colors } */
    this.groups = new Map();
  }

  /**
   * @param tris triángulos de la forma
   * @param color color base (lineal)
   * @param opts.glow la forma emite luz propia con ese color
   * @param opts.top color de las caras que miran hacia arriba (luz de cielo horneada); por defecto, el color aclarado
   * @param opts.sides si hay `sides`, las caras laterales usan ese color (p. ej. un tronco más oscuro que su tapa)
   */
  add(tris, color, { glow = false, top = null, bottom = null } = {}) {
    const key = glow ? `glow:${color.map((v) => v.toFixed(3)).join(',')}` : 'base';
    if (!this.groups.has(key)) this.groups.set(key, { positions: [], normals: [], colors: [], glowColor: glow ? color : null });
    const g = this.groups.get(key);
    for (const t of clean(tris)) {
      const n = faceNormal(t);
      // Iluminación horneada muy suave: arriba un poco más claro, abajo más oscuro. Da volumen sin depender de la luz.
      const up = Math.max(0, n[1]);
      const down = Math.max(0, -n[1]);
      let c = color;
      if (!glow) {
        c = mix(color, top ?? color.map((v) => Math.min(1, v * 1.18)), up);
        c = mix(c, bottom ?? color.map((v) => v * 0.6), down);
      }
      for (const p of t) {
        g.positions.push(...p);
        g.normals.push(...n);
        g.colors.push(...c);
      }
    }
    return this;
  }

  /** Triángulos totales de la pieza. */
  get triangles() {
    let n = 0;
    for (const g of this.groups.values()) n += g.positions.length / 9;
    return n;
  }

  /** Genera el archivo .glb (binario). Con las mismas formas, siempre los mismos bytes. */
  async toGlb() {
    const doc = new Document();
    doc.getRoot().getAsset().generator = 'Clash of Elements · tools/models';
    const buffer = doc.createBuffer();
    const mesh = doc.createMesh(this.name);
    for (const [key, g] of this.groups) {
      const count = g.positions.length / 3;
      const mat = doc.createMaterial(key === 'base' ? 'palette' : key.replace(/[^a-z0-9:.,-]/gi, ''));
      mat.setMetallicFactor(0).setRoughnessFactor(1);
      if (g.glowColor) {
        mat.setBaseColorFactor([...g.glowColor, 1]).setEmissiveFactor(g.glowColor);
      } else {
        mat.setBaseColorFactor([1, 1, 1, 1]);
      }
      const acc = (type, data) => doc.createAccessor().setType(type).setArray(new Float32Array(data)).setBuffer(buffer);
      const indices = doc.createAccessor().setType('SCALAR').setArray(new Uint16Array(Array.from({ length: count }, (_, i) => i))).setBuffer(buffer);
      const prim = doc
        .createPrimitive()
        .setAttribute('POSITION', acc('VEC3', g.positions))
        .setAttribute('NORMAL', acc('VEC3', g.normals))
        .setIndices(indices)
        .setMaterial(mat);
      if (!g.glowColor) prim.setAttribute('COLOR_0', acc('VEC3', g.colors));
      mesh.addPrimitive(prim);
    }
    const node = doc.createNode(this.name).setMesh(mesh);
    doc.createScene('escena').addChild(node);
    return new NodeIO().writeBinary(doc);
  }
}
