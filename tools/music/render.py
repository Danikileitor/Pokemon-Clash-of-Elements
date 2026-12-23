"""Arreglo, mezcla y codificación de una pista a partir de su receta (`spec`)."""
from __future__ import annotations

import json
import random
import re
import subprocess
import wave
import zlib
from pathlib import Path

import numpy as np
from scipy.signal import fftconvolve

from engine import (
    DRUM_12, DRUM_16, MODES, QUALITY, SR, Mix, chord_pcs, hz, ladder, make_drums, make_phrase, midi, parse_prog, pad_tone,
    tone, vary_phrase,
)

DEFAULTS = dict(
    meter=4, lead='pulse25', harm='pulse50', arp=None, arp_pat='broken', arp_rate=2, bass='bass_tri', bass_pat='root8',
    pad=None, drums=None, delay=0.3, reverb=0.25, vib=0.012, lead_amp=1.0, arp_amp=1.0, bass_amp=1.0, pad_amp=1.0, drum_amp=1.0,
    lead_lo=62, lead_hi=84, drum_swing=0.0,
)


def _seed(name: str, extra: int) -> int:
    return zlib.crc32(name.encode()) ^ (extra * 2654435761 & 0xFFFFFFFF)


def bass_note(root_pc: int, lo: int = 33) -> int:
    m = lo + (root_pc - lo) % 12
    return m


def bass_events(pat: str, spb: int, rp: int, fifth: int) -> list[tuple[int, int, int]]:
    """(paso, duración, nota) de un compás de bajo. Las notas se dan como semitonos sobre la fundamental."""
    r, f, o = 0, 7, 12
    P16 = {
        'root8': [(s, 2, r) for s in range(0, 16, 2)],
        'octave': [(s, 2, o if (s // 2) % 2 else r) for s in range(0, 16, 2)],
        'walk': [(0, 4, r), (4, 4, f), (8, 4, o), (12, 4, f)],
        'half': [(0, 8, r), (8, 8, f)],
        'gallop': [(0, 2, r), (3, 2, r), (6, 2, r), (8, 2, r), (11, 2, r), (14, 2, r)],
        'pulse16': [(s, 1, r) for s in range(16)],
        'offbeat': [(s, 2, r) for s in (2, 6, 10, 14)],
        'drone': [(0, 16, r)],
        'sync': [(0, 3, r), (3, 3, r), (6, 2, f), (8, 3, r), (11, 3, r), (14, 2, o)],
    }
    P12 = {
        'waltz': [(0, 4, r), (4, 2, f), (8, 2, f)],
        'drone': [(0, 12, r)],
        'root8': [(s, 2, r) for s in range(0, 12, 2)],
        'half': [(0, 6, r), (6, 6, f)],
    }
    tab = P16 if spb == 16 else P12
    return tab.get(pat, tab['root8'])


def arp_notes(pcs_root: int, quality: str, octave_base: int, count: int) -> list[int]:
    tones = [pcs_root + x for x in QUALITY[quality]]
    notes = []
    for k in range(count):
        notes.append(octave_base + tones[k % 3] + 12 * (k // 3))
    return notes


ARP_ORDER = {
    'up': lambda n: [0, 1, 2, 3, 4, 5],
    'updown': lambda n: [0, 1, 2, 3, 2, 1],
    'broken': lambda n: [0, 2, 1, 2, 0, 2, 1, 3],
    'wide': lambda n: [0, 2, 4, 2, 1, 3, 5, 3],
    'down': lambda n: [5, 4, 3, 2, 1, 0],
}


def render(name: str, spec: dict, out_dir: Path, wav_only: bool = False) -> dict:
    sp = {**DEFAULTS, **spec}
    root = midi(sp['root']) % 12
    mode = sp['mode']
    spb = 16 if sp['meter'] == 4 else 12
    step_s = 60.0 / sp['bpm'] / 4
    bar_s = spb * step_s
    secs = sp['sections']
    plan = []  # (sección, rep, compás global)
    bar = 0
    for si, sec in enumerate(secs):
        prog = parse_prog(sec['prog'])
        for rep in range(sec.get('reps', 2)):
            plan.append((si, rep, bar, prog))
            bar += len(prog)
    total_bars = bar
    loop_s = total_bars * bar_s
    mix = Mix(loop_s)
    nrng = np.random.default_rng(_seed(name, 7))
    drums = make_drums(nrng)

    # --- frases de cada sección (las mismas en las dos vueltas)
    phrases: dict[int, list] = {}
    lads: dict[int, list[int]] = {}
    for si, sec in enumerate(secs):
        prog = parse_prog(sec['prog'])
        rng = random.Random(_seed(name, 100 + sec.get('seed', si)))
        lo = sp['lead_lo'] + sec.get('oct', 0)
        hi = sp['lead_hi'] + sec.get('oct', 0)
        ph, lad = make_phrase(rng, prog, (root + sec.get('tr', 0)) % 12, sec.get('mode', mode), spb, sec.get('dens', 'mid'), lo, hi)
        phrases[si] = [ph, vary_phrase(ph, lad, prog, (root + sec.get('tr', 0)) % 12, rng)]
        lads[si] = lad

    def at(copy: int, bar_idx: int, step: int) -> float:
        return copy * loop_s + bar_idx * bar_s + step * step_s

    pat_name = sp['drums']
    for copy in range(2):
        for (si, rep, b0, prog) in plan:
            sec = secs[si]
            inten = sec.get('int', 2)
            prev_sec_int = secs[plan[plan.index((si, rep, b0, prog)) - 1][0]].get('int', 2) if b0 else 0
            ph = phrases[si][rep % 2]
            root_s = (root + sec.get('tr', 0)) % 12
            lad = lads[si]
            nbars = len(prog)
            # lead
            for (b, st, ln, m) in ph:
                t0 = at(copy, b0 + b, st)
                dur = ln * step_s * 0.93
                w = tone(sp['lead'], hz(m), dur, sp['vib'])
                mix.add('lead', t0, w, 0.36 * sp['lead_amp'] * (0.9 + 0.05 * inten), 0.0)
                if inten >= 3 and sp['harm']:
                    i = lad.index(m)
                    h = lad[max(0, i - 2)]
                    mix.add('lead', t0, tone(sp['harm'], hz(h), dur, sp['vib']), 0.16 * sp['lead_amp'], -0.25)
                    mix.add('lead', t0, tone(sp['harm'], hz(m + 12), dur, sp['vib']), 0.07 * sp['lead_amp'], 0.25)
            for bi, ch in enumerate(prog):
                gb = b0 + bi
                rp = (root_s + ch[0]) % 12
                # bajo
                if sp['bass'] and inten >= 0:
                    bpat = sp['bass_pat'] if inten >= 1 else 'drone'
                    base = bass_note(rp)
                    for (st, ln, semi) in bass_events(bpat, spb, rp, 7):
                        n = base + semi
                        if ch[1] == 'dim' and semi == 7:
                            n -= 1
                        mix.add('bass', at(copy, gb, st), tone(sp['bass'], hz(n), ln * step_s * 0.92), 0.26 * sp['bass_amp'], 0.0)
                # acordes sostenidos
                if sp['pad']:
                    base = 48 + (rp - 48) % 12
                    for k, x in enumerate(QUALITY[ch[1]]):
                        mix.add('pad', at(copy, gb, 0), pad_tone(sp['pad'], hz(base + x + (12 if k == 2 and inten < 2 else 0)), bar_s * 0.98),
                                0.085 * sp['pad_amp'] * (1.3 if inten <= 1 else 1.0), (-0.5, 0.0, 0.5)[k])
                # arpegio
                if sp['arp'] and inten >= 1:
                    rate = sp['arp_rate'] if inten < 3 else max(1, sp['arp_rate'] // 2)
                    order = ARP_ORDER[sp['arp_pat']](0)
                    base = 60 + (rp - 60) % 12
                    notes = arp_notes(0, ch[1], base, 6)
                    for k, st in enumerate(range(0, spb, rate)):
                        n = notes[order[k % len(order)]]
                        mix.add('arp', at(copy, gb, st), tone(sp['arp'], hz(n), rate * step_s * 0.9), 0.12 * sp['arp_amp'], -0.55 if k % 2 else 0.55)
                # percusión
                if pat_name and inten >= 1:
                    use = pat_name if inten >= 2 else ('light' if spb == 16 else 'lightwaltz')
                    table = (DRUM_16 if spb == 16 else DRUM_12)
                    patt = table.get(use, table.get('light' if spb == 16 else 'lightwaltz'))
                    for key, steps in patt.items():
                        for st in steps:
                            if sp['drum_swing'] and st % 2 == 1:
                                pass
                            mix.add('drums', at(copy, gb, st), drums[key], {'k': .55, 's': .4, 'h': .16, 'o': .16, 't': .35, 'b': .15, 'c': .2}[key] * sp['drum_amp'], {'h': .3, 'o': -.3, 't': -.2, 'b': .35}.get(key, 0.0))
                    last_bar_of_sec = (bi == nbars - 1) and rep == secs[si].get('reps', 2) - 1
                    if last_bar_of_sec and inten >= 2 and spb == 16:
                        for st in (12, 13, 14, 15):
                            mix.add('drums', at(copy, gb, st), drums['t' if st < 14 else 's'], 0.32 * sp['drum_amp'], -0.2 + 0.13 * (st - 12))
                    if bi == 0 and rep == 0 and inten >= 2 and inten > prev_sec_int:
                        mix.add('drums', at(copy, gb, 0), drums['c'], 0.30 * sp['drum_amp'], 0.1)

    # --- efectos
    def delay(x: np.ndarray, beat_steps: float, fb: float, taps: int = 5) -> np.ndarray:
        d = int(beat_steps * step_s * SR)
        y = x.copy()
        for k in range(1, taps + 1):
            g = fb ** k
            sh = k * d
            if sh >= x.shape[1]:
                break
            src = x[::-1] if k % 2 else x  # ping-pong
            y[:, sh:] += g * (src[:, : x.shape[1] - sh])
        return y

    def reverb(x: np.ndarray, rt: float, seed: int) -> np.ndarray:
        n = int(rt * SR)
        t = np.arange(n) / SR
        r = np.random.default_rng(seed)
        ir = np.stack([r.standard_normal(n), r.standard_normal(n)]) * np.exp(-6.9 * t / rt)
        ir[:, : int(0.012 * SR)] *= np.linspace(0, 1, int(0.012 * SR))
        ir /= np.sqrt((ir ** 2).sum(axis=1, keepdims=True)) + 1e-9
        out = np.stack([fftconvolve(x[0], ir[0])[: x.shape[1]], fftconvolve(x[1], ir[1])[: x.shape[1]]])
        return out

    B = mix.buses
    zero = np.zeros((2, mix.n), np.float32)
    lead, arp, bass, pad, dr = (B.get(k, zero) for k in ('lead', 'arp', 'bass', 'pad', 'drums'))
    d_amt = sp['delay']
    lead_fx = delay(lead, 3, 0.45) * (1 if d_amt else 0) * d_amt + lead * (1 - d_amt * 0.2)
    arp_fx = delay(arp, 3, 0.42) * d_amt + arp * (1 - d_amt * 0.2) if sp['arp'] else arp
    send = (lead * 0.7 + arp * 0.6 + pad * 1.0).astype(np.float32)
    wet = reverb(send, sp.get('rt', 1.6), _seed(name, 3)) * sp['reverb'] * 1.6
    tot = lead_fx + arp_fx + bass + pad + dr * 0.9 + wet
    res = tot[:, mix.loop:2 * mix.loop].astype(np.float64)
    # bloqueo de continua y de subgraves inaudibles (circular, para no abrir un corte en el bucle)
    k = np.fft.rfftfreq(res.shape[1], 1 / SR)
    spec = np.fft.rfft(res, axis=1) * (1 / (1 + (25.0 / np.maximum(k, 1e-3)) ** 4))[None, :]
    res = np.fft.irfft(spec, n=res.shape[1], axis=1)
    return {'audio': res, 'loop_s': loop_s, 'bars': total_bars, 'name': name}


def write_wav(path: Path, audio: np.ndarray) -> None:
    pk = np.max(np.abs(audio)) + 1e-9
    a = np.clip(audio / pk * 0.89, -1, 1)
    with wave.open(str(path), 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((a.T * 32767).astype('<i2').tobytes())


def measure_lufs(path: Path) -> float:
    p = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', str(path), '-af', 'ebur128=peak=true', '-f', 'null', '-'],
                       capture_output=True, text=True)
    m = re.findall(r'I:\s+(-?[\d.]+) LUFS', p.stderr)
    return float(m[-1])


def encode(wav: Path, ogg: Path, target: float = -15.0, quality: float = 2.0) -> float:
    cur = measure_lufs(wav)
    gain = target - cur
    subprocess.run(['ffmpeg', '-y', '-hide_banner', '-loglevel', 'error', '-i', str(wav), '-af', f'volume={gain:.2f}dB,alimiter=limit=0.93:level=disabled',
                    '-c:a', 'libvorbis', '-q:a', str(quality), str(ogg)], check=True)
    return cur
