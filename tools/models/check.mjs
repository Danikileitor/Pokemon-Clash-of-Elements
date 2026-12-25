// Comprueba modelos .glb contra las convenciones del juego. `npm run models:check [archivo.glb …]`
//   · sin argumentos: todas las piezas del catálogo (tienen que existir y cumplirlo);
//   · con archivos: cada uno (por ejemplo, el que acabas de exportar de Blender antes de copiarlo a
//     public/models/generated/). Si el nombre no está en el catálogo, se avisa y se usan los límites de un adorno.
import { existsSync, readFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { PIECES } from '../../src/engine/models/catalog.ts';
import { checkPiece, inspectGlb } from './lib/inspect.mjs';

const DIR = join(import.meta.dirname, '..', '..', 'public', 'models', 'generated');
const DEFAULT_SPEC = { category: 'prop', maxTris: 800, maxKB: 100, footprint: 1.3, maxHeight: 2.5 };

export async function checkFile(file, spec) {
  const bytes = readFileSync(file);
  const stats = await inspectGlb(bytes);
  return { stats, problems: checkPiece(stats, spec) };
}

async function main(argv) {
  const files = argv.filter((a) => !a.startsWith('-'));
  const targets = files.length
    ? files.map((f) => resolve(f))
    : Object.keys(PIECES).map((id) => join(DIR, `${id}.glb`));
  let bad = 0;
  for (const file of targets) {
    const id = basename(file, '.glb');
    const name = `${id}.glb`.padEnd(22);
    if (!existsSync(file)) {
      console.log(`✘ ${name} no existe (npm run models:generate la crea)`);
      bad++;
      continue;
    }
    const known = id in PIECES;
    const spec = known ? PIECES[id] : DEFAULT_SPEC;
    const { stats, problems } = await checkFile(file, spec);
    const info = `${String(stats.triangles).padStart(5)} triángulos  ${(stats.sizeBytes / 1024).toFixed(1).padStart(6)} KB  ${stats.size.map((v) => v.toFixed(2)).join(' × ')}`;
    if (problems.length) {
      console.log(`✘ ${name} ${info}\n    ${problems.join('\n    ')}`);
      bad++;
    } else {
      console.log(`✔ ${name} ${info}${known ? '' : '  (no está en el catálogo: añádelo a src/engine/models/catalog.ts para usarlo)'}`);
    }
  }
  console.log(bad ? `\n${bad} con problemas.` : '\nTodo en orden.');
  return bad ? 1 : 0;
}

if (import.meta.url === `file://${process.argv[1]}`) process.exit(await main(process.argv.slice(2)));
