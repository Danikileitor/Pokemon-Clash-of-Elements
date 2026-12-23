"""Compone la música del juego: `python3 tools/music/compose.py [pista ...]` (sin argumentos, todas).

Escribe `public/audio/music/generated/<pista>.ogg`. Las recetas están en `tracks.py`.
"""
from __future__ import annotations

import sys
import tempfile
import time
from pathlib import Path

from render import encode, render, write_wav
from tracks import TRACKS

OUT = Path(__file__).resolve().parents[2] / 'public' / 'audio' / 'music' / 'generated'


def main(names: list[str]) -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    todo = names or list(TRACKS)
    for n in todo:
        if n not in TRACKS:
            raise SystemExit(f'pista desconocida: {n}')
    with tempfile.TemporaryDirectory() as tmp:
        for n in todo:
            t = time.time()
            r = render(n, TRACKS[n], OUT)
            wav = Path(tmp) / f'{n}.wav'
            write_wav(wav, r['audio'])
            lufs = encode(wav, OUT / f'{n}.ogg')
            print(f"{n:22s} {r['bars']:3d} compases {r['loop_s']:5.1f}s  {(OUT / f'{n}.ogg').stat().st_size / 1024:6.0f} KB  ({time.time() - t:4.1f}s)", flush=True)


if __name__ == '__main__':
    main(sys.argv[1:])
