// Mide la música y escribe `src/game/audioLevels.data.ts` con la sonoridad de cada pista y de cada efecto de sonido.
// Se ejecuta con `npm run audio:levels` cada vez que se añade o sustituye una pista de `public/audio/music/`.
// Los efectos son sintetizados: su medida sale de `measure-sfx.cjs` y está en `sfx-levels.json` (solo hay que repetirla si
// se cambia `src/game/sfx.ts`).
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loudness, peakDb } from '../../src/game/loudness.ts';
import { decode } from './pcm.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const musicDir = join(root, 'public', 'audio', 'music');
const files = [
  ...readdirSync(musicDir).filter((f) => f.endsWith('.ogg')).map((f) => join(musicDir, f)),
  ...readdirSync(join(musicDir, 'generated')).filter((f) => f.endsWith('.ogg')).map((f) => join(musicDir, 'generated', f)),
];

const music = {};
for (const f of files.sort()) {
  const { channels, sampleRate } = decode(f);
  const id = f.split('/').pop().replace(/\.ogg$/, '');
  music[id] = { lufs: +loudness(channels, sampleRate).toFixed(2), peak: +peakDb(channels).toFixed(2) };
  process.stdout.write(`${id.padEnd(28)} ${music[id].lufs.toFixed(2)} LUFS  pico ${music[id].peak.toFixed(1)}\n`);
}
const sfx = JSON.parse(readFileSync(join(root, 'tools', 'audio', 'sfx-levels.json'), 'utf8'));

const lines = [];
lines.push('// GENERADO por `npm run audio:levels` (tools/audio/build-levels.mjs). No se edita a mano.');
lines.push('// Sonoridad (LUFS) y pico (dBFS) medidos de cada pista de música y de cada efecto de sonido.');
lines.push('');
lines.push('export const MUSIC_LEVELS: Readonly<Record<string, readonly [lufs: number, peak: number]>> = {');
for (const [id, m] of Object.entries(music)) lines.push(`  '${id}': [${m.lufs}, ${m.peak}],`);
lines.push('};');
lines.push('');
lines.push('export const SFX_LEVELS: Readonly<Record<string, readonly [lufs: number, peak: number]>> = {');
for (const [k, v] of Object.entries(sfx).sort(([a], [b]) => a.localeCompare(b))) lines.push(`  '${k}': [${v.lufs}, ${v.peak}],`);
lines.push('};');
lines.push('');
writeFileSync(join(root, 'src', 'game', 'audioLevels.data.ts'), lines.join('\n'));
console.log(`\nEscrito src/game/audioLevels.data.ts (${Object.keys(music).length} pistas, ${Object.keys(sfx).length} efectos).`);
