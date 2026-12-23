"""Motor de composición de la música del juego: síntesis chiptune/orquestal ligera con numpy + scipy y codificación con ffmpeg.

No usa ningún sample ni archivo externo: cada pista sale de una receta (`spec`) y de una semilla, así que es reproducible.
Todo se sintetiza a 32 kHz estéreo; los osciladores se generan al doble y se diezman para reducir el aliasing.
Cada pista se renderiza como DOS vueltas y se conserva la segunda, con las colas de la primera ya dentro, y las que
sobran por el final se pliegan sobre el principio: así el bucle no tiene corte audible.
"""
from __future__ import annotations

import random
import re
import zlib

import numpy as np
from scipy.signal import fftconvolve, lfilter, resample_poly

SR = 32000
OS = 2  # sobremuestreo de los osciladores

NOTE_PC = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}


def midi(name: str) -> int:
    """'A2', 'C#4', 'Bb3' -> número MIDI."""
    m = re.fullmatch(r'([A-G])([#b]?)(-?\d)', name)
    assert m, name
    return 12 * (int(m[3]) + 1) + NOTE_PC[m[1]] + {'#': 1, 'b': -1, '': 0}[m[2]]


def hz(m: float) -> float:
    return 440.0 * 2 ** ((m - 69) / 12)


MODES = {
    'major': [0, 2, 4, 5, 7, 9, 11],
    'minor': [0, 2, 3, 5, 7, 8, 10],
    'dorian': [0, 2, 3, 5, 7, 9, 10],
    'phrygian': [0, 1, 3, 5, 7, 8, 10],
    'lydian': [0, 2, 4, 6, 7, 9, 11],
    'mixolydian': [0, 2, 4, 5, 7, 9, 10],
    'harmonic': [0, 2, 3, 5, 7, 8, 11],
    'phrygdom': [0, 1, 4, 5, 7, 8, 10],
    'pentminor': [0, 3, 5, 7, 10],
    'pentmajor': [0, 2, 4, 7, 9],
}
ROMAN = {'I': 0, 'II': 2, 'III': 4, 'IV': 5, 'V': 7, 'VI': 9, 'VII': 11}
QUALITY = {'maj': (0, 4, 7), 'min': (0, 3, 7), 'dim': (0, 3, 6), 'sus': (0, 5, 7), 'five': (0, 7, 12), 'aug': (0, 4, 8)}


def parse_prog(s: str) -> list[tuple[int, str]]:
    """'i bVI III bVII' -> [(0,'min'), (8,'maj'), (4,'maj'), (10,'maj')]. Mayúscula = mayor, minúscula = menor,
    '°' = disminuido, 's' al final = suspendido, '5' = quinta vacía."""
    out = []
    for tok in s.split():
        m = re.fullmatch(r'([b#]?)([ivIV]+)(°|s|5|\+)?', tok)
        assert m, tok
        base = ROMAN[m[2].upper()] + {'b': -1, '#': 1, '': 0}[m[1]]
        q = 'maj' if m[2].isupper() else 'min'
        if m[3] == '°': q = 'dim'
        elif m[3] == 's': q = 'sus'
        elif m[3] == '5': q = 'five'
        elif m[3] == '+': q = 'aug'
        out.append((base % 12, q))
    return out


# ----------------------------------------------------------------------------------------------- envolventes y osciladores
def adsr(n: int, a: float, d: float, s: float, r: float, dur: float) -> np.ndarray:
    """Envolvente de longitud n (la nota se sostiene `dur` s y luego se relaja r s)."""
    t = np.arange(n) / SR
    hold = np.where(t < a, t / max(a, 1e-4), np.where(t < a + d, 1 - (1 - s) * (t - a) / max(d, 1e-4), s))
    level = dur / max(a, 1e-4) if dur < a else (1 - (1 - s) * (dur - a) / max(d, 1e-4) if dur < a + d else s)
    rel = level * np.clip(1 - (t - dur) / max(r, 1e-4), 0, 1)
    return np.where(t <= dur, hold, rel)


def _phase(f: float, n: int, vib: float = 0.0, vib_rate: float = 5.4, vib_delay: float = 0.18) -> np.ndarray:
    t = np.arange(n * OS) / (SR * OS)
    if vib:
        depth = vib * np.clip((t - vib_delay) / 0.25, 0, 1)
        ff = f * (1 + depth * np.sin(2 * np.pi * vib_rate * t))
        return np.cumsum(ff) / (SR * OS)
    return f * t


def osc(kind: str, f: float, n: int, vib: float = 0.0) -> np.ndarray:
    ph = _phase(f, n, vib)
    fr = ph % 1.0
    if kind.startswith('pulse'):
        duty = int(kind[5:]) / 100 if kind[5:] else 0.5
        w = np.where(fr < duty, 1.0, -1.0) - (2 * duty - 1)  # sin componente continua
    elif kind == 'tri':
        w = 4 * np.abs(fr - 0.5) - 1
    elif kind == 'saw':
        w = 2 * fr - 1
    elif kind == 'sine':
        w = np.sin(2 * np.pi * ph)
    elif kind == 'flute':
        w = np.sin(2 * np.pi * ph) + 0.18 * np.sin(4 * np.pi * ph) + 0.05 * np.sin(6 * np.pi * ph)
    elif kind == 'organ':
        w = sum(np.sin(2 * np.pi * ph * k) / k for k in (1, 2, 3, 4, 6)) * 0.55
    else:
        raise ValueError(kind)
    return resample_poly(w, 1, OS)[:n]


def fm_bell(f: float, n: int, ratio: float = 3.5, index: float = 3.0, decay: float = 1.2) -> np.ndarray:
    t = np.arange(n) / SR
    env = np.exp(-t / decay)
    return np.sin(2 * np.pi * f * t + index * env * np.sin(2 * np.pi * f * ratio * t)) * env


def lowpass(x: np.ndarray, cutoff: float) -> np.ndarray:
    a = np.exp(-2 * np.pi * cutoff / SR)
    return lfilter([1 - a], [1, -a], x)


def highpass(x: np.ndarray, cutoff: float) -> np.ndarray:
    return x - lowpass(x, cutoff)


# ------------------------------------------------------------------------------------------------------------ voces
class Mix:
    """Buses estéreo de float32 con espacio para dos vueltas y la cola de efectos."""

    def __init__(self, loop_s: float, tail_s: float = 3.0):
        self.loop = int(round(loop_s * SR))
        self.tail = int(tail_s * SR)
        self.n = 2 * self.loop + self.tail
        self.buses: dict[str, np.ndarray] = {}

    def bus(self, name: str) -> np.ndarray:
        if name not in self.buses:
            self.buses[name] = np.zeros((2, self.n), np.float32)
        return self.buses[name]

    def add(self, bus: str, start_s: float, sig: np.ndarray, amp: float, pan: float = 0.0) -> None:
        b = self.bus(bus)
        i = int(start_s * SR)
        if i >= self.n:
            return
        sig = sig[: self.n - i]
        ang = (pan + 1) * np.pi / 4
        b[0, i:i + len(sig)] += (np.cos(ang) * amp * np.sqrt(2) * sig).astype(np.float32)
        b[1, i:i + len(sig)] += (np.sin(ang) * amp * np.sqrt(2) * sig).astype(np.float32)


def tone(inst: str, f: float, dur: float, vib: float = 0.0) -> np.ndarray:
    """Una nota de un instrumento con su envolvente."""
    P = {
        # nombre: (osc, a, d, s, r, vib?, filtro)
        'pulse12': ('pulse12', .004, .10, .55, .06, 1, None), 'pulse25': ('pulse25', .004, .10, .6, .06, 1, None),
        'pulse50': ('pulse50', .004, .10, .65, .06, 1, None), 'saw': ('saw', .008, .15, .6, .08, 1, 4500),
        'tri': ('tri', .003, .05, .85, .05, 1, None), 'flute': ('flute', .05, .10, .8, .12, 1, None),
        'organ': ('organ', .012, .05, .9, .08, 0, None), 'brass': ('saw', .035, .12, .75, .10, 1, 2600),
        'bass_tri': ('tri', .003, .05, .9, .04, 0, None), 'bass_pulse': ('pulse25', .002, .12, .6, .04, 0, 1800),
        'bass_saw': ('saw', .004, .10, .7, .05, 0, 900), 'bass_sub': ('sine', .006, .08, .9, .06, 0, None),
        'pluck': ('tri', .002, .22, .0, .10, 0, 3000), 'harp': ('flute', .002, .35, .0, .20, 0, None),
        'pluck12': ('pulse12', .002, .12, .0, .06, 0, 3500),
    }
    if inst == 'bell':
        n = int((dur + 1.2) * SR)
        return fm_bell(f, n)
    if inst == 'glass':
        n = int((dur + 1.6) * SR)
        return fm_bell(f, n, ratio=2.0, index=1.6, decay=1.8) * adsr(n, .02, .1, 1.0, .3, dur + 1.0)
    o, a, d, s, r, v, flt = P[inst]
    n = int((dur + r) * SR) + 1
    w = osc(o, f, n, vib if v else 0.0)
    if flt:
        w = lowpass(w, flt)
    return w * adsr(n, a, d, s, r, dur)


def pad_tone(inst: str, f: float, dur: float) -> np.ndarray:
    n = int((dur + 0.9) * SR)
    if inst == 'choir':
        w = sum(osc('flute', f * (1 + dt), n, vib=0.004) for dt in (-0.004, 0.0, 0.004)) / 3
        return lowpass(w, 2200) * adsr(n, .55, .2, .85, .8, dur)
    if inst == 'organ':
        w = osc('organ', f, n)
        return lowpass(w, 2800) * adsr(n, .08, .1, .9, .5, dur)
    if inst == 'glass':
        w = tone('glass', f, dur)
        return np.pad(w, (0, max(0, n - len(w))))[:n]
    w = sum(osc('saw', f * (1 + dt), n) for dt in (-0.006, -0.002, 0.002, 0.006)) / 4  # strings
    return lowpass(w, 1900) * adsr(n, .45, .2, .85, .7, dur)


# --------------------------------------------------------------------------------------------------------- percusión
def _noise(n: int, rng: np.random.Generator) -> np.ndarray:
    return rng.standard_normal(n)


def make_drums(rng: np.random.Generator) -> dict[str, np.ndarray]:
    t = lambda d: np.arange(int(d * SR)) / SR
    kt = t(0.22)
    kick = np.sin(2 * np.pi * np.cumsum(46 + 110 * np.exp(-kt / 0.025)) / SR) * np.exp(-kt / 0.07)
    kick += 0.35 * highpass(_noise(len(kt), rng), 1500) * np.exp(-kt / 0.004)
    st = t(0.2)
    snare = highpass(_noise(len(st), rng), 1200) * np.exp(-st / 0.06) * 0.75 + np.sin(2 * np.pi * 190 * st) * np.exp(-st / 0.04) * 0.45
    ht = t(0.05)
    hat = highpass(_noise(len(ht), rng), 6000) * np.exp(-ht / 0.011) * 0.5
    ot = t(0.2)
    ohat = highpass(_noise(len(ot), rng), 5500) * np.exp(-ot / 0.07) * 0.45
    tt = t(0.3)
    tom = np.sin(2 * np.pi * np.cumsum(70 + 60 * np.exp(-tt / 0.07)) / SR) * np.exp(-tt / 0.14)
    ct = t(0.9)
    crash = highpass(_noise(len(ct), rng), 3500) * np.exp(-ct / 0.35) * 0.45
    tamb = highpass(_noise(len(ht), rng), 3000) * np.exp(-ht / 0.02) * 0.4
    return {'k': kick, 's': snare, 'h': hat, 'o': ohat, 't': tom, 'c': crash, 'b': tamb}


DRUM_16 = {  # patrón de 16 semicorcheas por compás (4/4): clave -> pasos
    'rock': {'k': [0, 8, 10], 's': [4, 12], 'h': list(range(0, 16, 2))},
    'drive': {'k': [0, 4, 8, 12], 's': [4, 12], 'h': [2, 6, 10, 14], 'o': [14]},
    'gallop': {'k': [0, 3, 6, 8, 11, 14], 's': [4, 12], 'h': list(range(0, 16, 2))},
    'march': {'k': [0, 8], 's': [4, 12, 14, 15], 'h': [], 'b': list(range(0, 16, 4))},
    'half': {'k': [0, 10], 's': [8], 'h': [0, 4, 8, 12]},
    'tribal': {'k': [0, 6, 8], 's': [], 't': [3, 4, 11, 12, 14], 'h': [2, 10]},
    'light': {'k': [0], 's': [8], 'h': [4, 12]},
    'sync': {'k': [0, 3, 8, 11], 's': [4, 12], 'h': list(range(0, 16, 2)), 'o': [6]},
}
DRUM_12 = {  # 3/4 con 12 pasos
    'waltz': {'k': [0], 's': [4, 8], 'h': [0, 2, 4, 6, 8, 10]},
    'lightwaltz': {'k': [0], 's': [6], 'h': [4, 8]},
}


# ---------------------------------------------------------------------------------------------------------- melodía
def ladder(root: int, mode: str, lo: int, hi: int) -> list[int]:
    pcs = {(root + x) % 12 for x in MODES[mode]}
    return [m for m in range(lo, hi + 1) if m % 12 in pcs]


def chord_pcs(root: int, ch: tuple[int, str]) -> set[int]:
    return {(root + ch[0] + x) % 12 for x in QUALITY[ch[1]]}


RHYTHMS_4 = {  # (paso, duración) por compás de 16 pasos; de más lento a más denso
    'sparse': [[(0, 8), (8, 4), (12, 4)], [(0, 6), (6, 2), (8, 8)], [(0, 4), (4, 4), (8, 8)], [(0, 12), (12, 4)]],
    'mid': [[(0, 4), (4, 4), (8, 2), (10, 2), (12, 4)], [(0, 3), (3, 1), (4, 4), (8, 4), (12, 4)], [(0, 2), (2, 2), (4, 4), (8, 3), (11, 1), (12, 4)],
            [(0, 6), (6, 2), (8, 2), (10, 2), (12, 4)]],
    'dense': [[(0, 2), (2, 2), (4, 2), (6, 2), (8, 4), (12, 2), (14, 2)], [(0, 3), (3, 1), (4, 2), (6, 2), (8, 2), (10, 2), (12, 4)],
              [(0, 2), (2, 1), (3, 1), (4, 2), (6, 2), (8, 2), (10, 1), (11, 1), (12, 2), (14, 2)], [(0, 2), (2, 2), (4, 4), (8, 2), (10, 2), (12, 2), (14, 2)]],
}
RHYTHMS_3 = {
    'sparse': [[(0, 6), (6, 6)], [(0, 4), (4, 4), (8, 4)], [(0, 8), (8, 4)]],
    'mid': [[(0, 4), (4, 2), (6, 2), (8, 4)], [(0, 6), (6, 2), (8, 2), (10, 2)], [(0, 2), (2, 2), (4, 4), (8, 4)]],
    'dense': [[(0, 2), (2, 2), (4, 2), (6, 2), (8, 2), (10, 2)], [(0, 3), (3, 1), (4, 2), (6, 2), (8, 4)]],
}


def make_phrase(rng: random.Random, chords: list, root: int, mode: str, spb: int, density: str, lo: int, hi: int, start: int | None = None):
    """Una frase de len(chords) compases: lista de (compás, paso, duración, nota MIDI).

    Reglas: las notas de tiempo fuerte son del acorde (y no repiten la anterior si hay otra cerca); las demás se mueven por
    grados conjuntos; el compás 3 retoma el dibujo del 1 sobre su acorde; los compases pares terminan en fundamental o quinta.
    """
    lad = ladder(root, mode, lo, hi)
    rhy = (RHYTHMS_4 if spb == 16 else RHYTHMS_3)[density]
    bars = [rng.choice(rhy) for _ in chords]
    if len(chords) >= 4:
        bars[2] = bars[0]
    n = len(lad)

    def chord_idx(ch) -> list[int]:
        pcs = chord_pcs(root, ch)
        return [i for i, m in enumerate(lad) if m % 12 in pcs]

    def end_idx(ch) -> list[int]:
        q = QUALITY[ch[1]]
        pcs = {(root + ch[0]) % 12, (root + ch[0] + q[2]) % 12}
        return [i for i, m in enumerate(lad) if m % 12 in pcs]

    idx = n // 2 if start is None else start
    out, per_bar = [], []
    for b, (pat, ch) in enumerate(zip(bars, chords)):
        tones = chord_idx(ch)
        row: list[int] = []
        if b == 2 and len(chords) >= 4:
            first = min(tones, key=lambda i: abs(i - per_bar[0][0]))
            row = [max(0, min(n - 1, first + (x - per_bar[0][0]))) for x in per_bar[0]]
            for k, (st, ln) in enumerate(pat):
                if st % 4 == 0 and row[k] not in tones:
                    row[k] = min(tones, key=lambda i: abs(i - row[k]))
        else:
            for k, (st, ln) in enumerate(pat):
                is_last = k == len(pat) - 1
                if is_last and (b % 2 == 1 or b == len(chords) - 1):
                    ends = end_idx(ch)
                    idx = min(ends, key=lambda i: abs(i - idx)) if ends else idx
                elif st % 4 == 0:
                    cand = sorted(tones, key=lambda i: abs(i - idx))
                    far = [i for i in cand if i != idx][:2]
                    idx = (far[0] if (len(far) == 1 or rng.random() < 0.7) else far[1]) if far else cand[0]
                else:
                    drift = 1 if idx < n // 2 else -1
                    idx += rng.choice([-1, -1, 1, 1, 2, -2, drift, drift])
                    idx = max(1, min(n - 2, idx))
                row.append(idx)
        idx = row[-1]
        per_bar.append(row)
        for (st, ln), i in zip(pat, row):
            out.append((b, st, ln, lad[i]))
    return out, lad


def vary_phrase(phr: list, lad: list[int], chords: list, root: int, rng: random.Random):
    """Segunda vuelta de una frase: mismo ritmo y perfil, notas fuertes reajustadas al acorde nuevo y final distinto."""
    out = []
    last_bar = max(b for b, *_ in phr)
    for b, st, ln, m in phr:
        pcs = chord_pcs(root, chords[b])
        i = lad.index(m)
        if st % 4 == 0 and m % 12 not in pcs:
            near = [j for j in (i - 1, i + 1, i - 2, i + 2) if 0 <= j < len(lad) and lad[j] % 12 in pcs]
            if near:
                i = near[0]
        if b == last_bar and st >= 8:
            tgt = [j for j, x in enumerate(lad) if x % 12 == (root + chords[b][0]) % 12]
            i = min(tgt, key=lambda j: abs(j - i)) if tgt else i
        out.append((b, st, ln, lad[i]))
    return out
