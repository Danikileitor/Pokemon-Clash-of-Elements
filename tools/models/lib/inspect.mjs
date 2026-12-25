import { NodeIO } from '@gltf-transform/core';

/** Lee un .glb y saca lo que importa para el juego: triángulos, tamaño, caja envolvente, materiales y extras. */
export async function inspectGlb(bytes) {
  const io = new NodeIO();
  const doc = await io.readBinary(bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes));
  const root = doc.getRoot();
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  let triangles = 0;
  let vertices = 0;
  let nonTriangle = 0;
  let hasNormals = true;
  let hasColor = false;
  let primitivesWithoutColor = 0;
  for (const mesh of root.listMeshes()) {
    for (const prim of mesh.listPrimitives()) {
      if (prim.getMode() !== 4) nonTriangle++;
      const pos = prim.getAttribute('POSITION');
      if (!pos) continue;
      const idx = prim.getIndices();
      triangles += (idx ? idx.getCount() : pos.getCount()) / 3;
      vertices += pos.getCount();
      if (!prim.getAttribute('NORMAL')) hasNormals = false;
      if (prim.getAttribute('COLOR_0')) hasColor = true;
      else primitivesWithoutColor++;
      const v = [0, 0, 0];
      for (let i = 0; i < pos.getCount(); i++) {
        pos.getElement(i, v);
        for (let k = 0; k < 3; k++) {
          if (v[k] < min[k]) min[k] = v[k];
          if (v[k] > max[k]) max[k] = v[k];
        }
      }
    }
  }
  const extensions = root.listExtensionsUsed().map((e) => e.extensionName);
  return {
    sizeBytes: bytes.byteLength,
    triangles,
    vertices,
    min,
    max,
    size: [max[0] - min[0], max[1] - min[1], max[2] - min[2]],
    materials: root.listMaterials().map((m) => m.getName()),
    textures: root.listTextures().length,
    animations: root.listAnimations().length,
    cameras: root.listCameras().length,
    lights: extensions.includes('KHR_lights_punctual'),
    extensions,
    nonTriangle,
    hasNormals,
    hasColor,
    primitivesWithoutColor,
    meshes: root.listMeshes().length,
  };
}

/**
 * Comprueba una pieza contra las convenciones del juego y devuelve la lista de problemas (vacía si todo está bien).
 * `spec` viene del catálogo: { maxTris, maxKB, footprint, maxHeight, floating?, allowTextures? }.
 */
export function checkPiece(stats, spec) {
  const problems = [];
  const tol = 0.03;
  if (stats.triangles < 1) problems.push('No tiene triángulos.');
  if (stats.triangles > spec.maxTris) problems.push(`Tiene ${stats.triangles} triángulos y el máximo es ${spec.maxTris}.`);
  if (stats.sizeBytes > spec.maxKB * 1024) problems.push(`Pesa ${(stats.sizeBytes / 1024).toFixed(1)} KB y el máximo es ${spec.maxKB} KB.`);
  if (stats.nonTriangle) problems.push('Solo se admiten triángulos (hay líneas o puntos).');
  if (!stats.hasNormals) problems.push('Faltan las normales: exporta con «Normales» marcado.');
  if (stats.animations) problems.push('No lleva animaciones: el movimiento ambiental se hace en el juego.');
  if (stats.cameras) problems.push('No debe llevar cámaras.');
  if (stats.lights) problems.push('No debe llevar luces: la luz es del juego.');
  if (stats.textures && !spec.allowTextures) problems.push('No lleva texturas: usa colores de vértice (COLOR_0).');
  if (!stats.textures && stats.primitivesWithoutColor > 0 && !stats.materials.some((m) => m.startsWith('glow'))) {
    problems.push('Sin texturas, todas las formas necesitan colores de vértice (COLOR_0): activa «Atributos de color» al exportar.');
  }
  if (stats.materials.length > 4) problems.push(`Tiene ${stats.materials.length} materiales y el máximo es 4 (cada uno es una llamada de dibujo más).`);
  if (stats.meshes > 1) problems.push('Debe ser una sola malla (une los objetos antes de exportar).');
  if (stats.triangles > 0) {
    if (!spec.floating && Math.abs(stats.min[1]) > tol) problems.push(`La base debe estar en y = 0 (está en ${stats.min[1].toFixed(2)}): pon el origen en el suelo.`);
    const half = spec.footprint / 2 + tol;
    const off = Math.max(Math.abs(stats.min[0]), Math.abs(stats.max[0]), Math.abs(stats.min[2]), Math.abs(stats.max[2]));
    if (off > half) problems.push(`Se sale de su huella: llega a ${off.toFixed(2)} del centro y el máximo es ${(spec.footprint / 2).toFixed(2)} (1 unidad = 1 casilla).`);
    if (stats.max[1] > spec.maxHeight + tol) problems.push(`Mide ${stats.max[1].toFixed(2)} de alto y el máximo es ${spec.maxHeight}.`);
  }
  return problems;
}
