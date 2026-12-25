// Genera los modelos del mundo en public/models/generated/. `npm run models:generate [pieza…]`
// Es determinista: cada pieza usa una semilla sacada de su nombre, así que repetirlo da los mismos bytes.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { PIECES } from '../../src/engine/models/catalog.ts';
import { inspectGlb, checkPiece } from './lib/inspect.mjs';
import { rng, seedOf } from './lib/rng.mjs';
import { PIECE_BUILDERS } from './pieces.mjs';

const OUT = join(import.meta.dirname, '..', '..', 'public', 'models', 'generated');

export async function buildPiece(name) {
  const build = PIECE_BUILDERS[name];
  if (!build) throw new Error(`No hay generador para «${name}».`);
  return build(name, rng(seedOf(name))).toGlb();
}

async function main(argv) {
  const only = argv.filter((a) => !a.startsWith('-'));
  const names = only.length ? only : Object.keys(PIECE_BUILDERS).filter((n) => !PIECES[n]?.custom);
  const unknown = names.filter((n) => !(n in PIECES) || !(n in PIECE_BUILDERS));
  if (unknown.length) {
    console.error(`Piezas desconocidas (deben estar en el catálogo y en pieces.mjs): ${unknown.join(', ')}`);
    return 1;
  }
  const protectedPieces = names.filter((n) => PIECES[n]?.custom);
  if (protectedPieces.length) {
    console.error(`Son piezas propias (custom: true en el catálogo) y no se sobrescriben: ${protectedPieces.join(', ')}. Quita «custom» si quieres volver a la generada.`);
    return 1;
  }
  mkdirSync(OUT, { recursive: true });
  let bad = 0;
  for (const name of names) {
    const bytes = await buildPiece(name);
    writeFileSync(join(OUT, `${name}.glb`), bytes);
    const stats = await inspectGlb(bytes);
    const problems = checkPiece(stats, PIECES[name]);
    const line = `${name.padEnd(18)} ${String(stats.triangles).padStart(5)} triángulos  ${(bytes.byteLength / 1024).toFixed(1).padStart(6)} KB  alto ${stats.max[1].toFixed(2)}`;
    console.log(problems.length ? `✘ ${line}\n    ${problems.join('\n    ')}` : `✔ ${line}`);
    if (problems.length) bad++;
  }
  return bad ? 1 : 0;
}

if (import.meta.url === `file://${process.argv[1]}`) process.exit(await main(process.argv.slice(2)));
