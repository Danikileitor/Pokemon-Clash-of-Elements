"""Comprobaciones técnicas de las pistas de `public/audio/music/`: duración, volumen, picos, silencios y corte del bucle.

`python3 tools/music/verify.py` — sale con error si alguna pista se sale de los márgenes. No juzga la calidad musical (eso hay que oírlo).
"""
from __future__ import annotations

import re
import subprocess
import sys
from pathlib import Path

import numpy as np

OUT = Path(__file__).resolve().parents[2] / 'public' / 'audio' / 'music'
SR = 32000


def decode(p: Path) -> tuple[np.ndarray, int, int]:
    info = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'stream=sample_rate,channels', '-of', 'csv=p=0', str(p)], capture_output=True, text=True).stdout.strip().split(',')
    sr, ch = int(info[0]), int(info[1])
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(p), '-f', 'f32le', '-ac', '2', '-'], capture_output=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).T.astype(np.float64), sr, ch


def lufs(p: Path) -> float:
    err = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', str(p), '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', err)[-1])


def check(p: Path) -> list[str]:
    a, sr, ch = decode(p)
    mono = a.mean(axis=0)
    dur = a.shape[1] / sr
    bad = []
    if ch != 2: bad.append(f'{ch} canales')
    if not 30 <= dur <= 140: bad.append(f'duración {dur:.1f}s')
    pk = np.abs(a).max()
    if pk > 0.995: bad.append(f'pico {pk:.3f} (recorte)')
    L = lufs(p)
    if not -17.5 <= L <= -12.5: bad.append(f'volumen {L:.1f} LUFS')
    win = int(0.5 * sr)
    rms = np.array([np.sqrt(np.mean(mono[i:i + win] ** 2) + 1e-12) for i in range(0, len(mono) - win, win)])
    quiet = float(np.mean(20 * np.log10(rms) < -50))
    if quiet > 0.05: bad.append(f'{quiet:.0%} en silencio')
    if abs(mono.mean()) > 0.01: bad.append(f'DC {mono.mean():.3f}')
    # corte del bucle: salto entre la última y la primera muestra frente al salto típico entre muestras vecinas
    seam = max(abs(a[c, 0] - a[c, -1]) for c in (0, 1))
    typ = np.percentile(np.abs(np.diff(a, axis=1)), 99.5)
    if seam > 4 * typ + 0.02: bad.append(f'corte del bucle {seam:.3f} (típico {typ:.3f})')
    # carga de graves/agudos: que no sea todo agudos ni todo graves
    spec = np.abs(np.fft.rfft(mono[: sr * 20])) ** 2
    f = np.fft.rfftfreq(len(mono[: sr * 20]), 1 / sr)
    cen = float((spec * f).sum() / spec.sum())
    if not 300 <= cen <= 4200: bad.append(f'centroide {cen:.0f} Hz')
    print(f'{p.stem:22s} {dur:6.1f}s  {L:6.1f} LUFS  pico {pk:.2f}  centroide {cen:5.0f} Hz  silencio {quiet:.0%}  corte {seam:.3f}/{typ:.3f}  {"OK" if not bad else "!! " + "; ".join(bad)}')
    return bad


ORIGINALES = {'menu', 'meadow', 'battle'}  # anteriores a este compositor: se muestran pero no se exigen


def main(names: list[str]) -> int:
    files = [OUT / f'{n}.ogg' for n in names] if names else sorted(p for p in OUT.glob('*.ogg') if p.stem not in ORIGINALES)
    fails = 0
    for p in files:
        if check(p): fails += 1
    print(f'\n{len(files) - fails}/{len(files)} pistas en orden')
    return 1 if fails else 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
