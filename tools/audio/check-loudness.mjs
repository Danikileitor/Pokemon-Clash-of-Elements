// Compara nuestro medidor con el de ffmpeg (ebur128) sobre archivos reales: `node --experimental-strip-types tools/audio/check-loudness.mjs <archivos>`.
import { spawnSync } from 'node:child_process';
import { loudness, peakDb } from '../../src/game/loudness.ts';
import { decode } from './pcm.mjs';

for (const f of process.argv.slice(2)) {
  const { channels, sampleRate } = decode(f);
  const mine = loudness(channels, sampleRate);
  const r = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', f, '-af', 'ebur128=peak=true', '-f', 'null', '-'], { encoding: 'utf8' });
  const ff = /I:\s+(-?[\d.]+) LUFS/.exec(r.stderr.split('Summary')[1] ?? '')?.[1];
  console.log(`${f.split('/').pop().padEnd(28)} nuestro ${mine.toFixed(2)}  ffmpeg ${ff}  pico ${peakDb(channels).toFixed(1)}`);
}
