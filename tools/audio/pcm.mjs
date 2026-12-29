// Decodifica un audio con ffmpeg a PCM de coma flotante (los canales por separado) para medirlo.
import { spawnSync } from 'node:child_process';

export function decode(path, sampleRate = 48000) {
  const r = spawnSync('ffmpeg', ['-v', 'error', '-i', path, '-f', 'f32le', '-ac', '2', '-ar', String(sampleRate), '-'], {
    maxBuffer: 1 << 30,
  });
  if (r.status !== 0) throw new Error(`ffmpeg no pudo leer ${path}: ${r.stderr}`);
  const all = new Float32Array(r.stdout.buffer, r.stdout.byteOffset, Math.floor(r.stdout.byteLength / 4));
  const n = Math.floor(all.length / 2);
  const left = new Float32Array(n);
  const right = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    left[i] = all[i * 2];
    right[i] = all[i * 2 + 1];
  }
  return { channels: [left, right], sampleRate };
}
