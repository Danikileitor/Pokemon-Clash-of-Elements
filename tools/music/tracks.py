"""Recetas de las pistas del juego (una por archivo de `public/audio/music/generated/`; `menu`, `meadow` y `battle` son anteriores y están en `public/audio/music/`).

Cada receta fija tonalidad, modo, tempo, instrumentos, percusión y forma (secciones de 4 compases que se repiten dos veces, con una
intensidad de 0 a 3). La melodía sale de la semilla (el nombre de la pista) con reglas de armonía; no hay dos pistas con la misma.
"""
from __future__ import annotations

import re


def form(progs: dict[str, str], spec: str, **kw) -> list[dict]:
    """'A1 A2 B2 C3' -> secciones. Letra = progresión, cifra = intensidad. Sufijos: '^' una octava arriba, '+n' transpone n semitonos,
    'd' densa, 's' escasa, 'x' una sola pasada (4 compases)."""
    out = []
    for i, tok in enumerate(spec.split()):
        m = re.fullmatch(r'([A-Z])(\d)((?:\^|\+\d+|[dsx])*)', tok)
        assert m, tok
        sec = dict(prog=progs[m[1]], int=int(m[2]), seed=ord(m[1]) * 3 + i, dens=kw.get('dens', 'mid'))
        for suf in re.findall(r'\^|\+\d+|[dsx]', m[3]):
            if suf == '^': sec['oct'] = 12
            elif suf.startswith('+'): sec['tr'] = int(suf[1:])
            elif suf == 'd': sec['dens'] = 'dense'
            elif suf == 's': sec['dens'] = 'sparse'
            elif suf == 'x': sec['reps'] = 1
        out.append(sec)
    return out


T: dict[str, dict] = {}

# ================================================================================ ACTO I: las cinco zonas de casa
T['world-prado'] = dict(root='C3', mode='major', bpm=104, lead='flute', arp='harp', arp_pat='updown', arp_rate=2, bass='bass_tri', bass_pat='walk', pad='strings', drums='light',
    reverb=.3, sections=form({'A': 'I V vi IV', 'B': 'I IV V I', 'C': 'vi IV I V'}, 'A1 B2 C2^x A2x'))
T['battle-prado'] = dict(root='D3', mode='major', bpm=148, lead='pulse25', harm='pulse50', arp='pluck12', arp_pat='broken', arp_rate=1, bass='bass_pulse', bass_pat='walk', drums='rock',
    reverb=.12, sections=form({'A': 'I V vi IV', 'B': 'vi IV I V', 'C': 'IV V I I'}, 'A2 B2 C3^ A3'))
T['world-sendero'] = dict(root='A2', mode='dorian', bpm=92, lead='flute', arp='pluck', arp_pat='broken', arp_rate=2, bass='bass_tri', bass_pat='half', pad='choir', drums='half',
    delay=.35, reverb=.35, rt=2.0, sections=form({'A': 'i IV i bVII', 'B': 'i bVII bVI bVII', 'C': 'IV bVII i i'}, 'A1 B2 C2^x A2x'))
T['battle-sendero'] = dict(root='E3', mode='dorian', bpm=152, lead='saw', harm='pulse25', arp='pluck12', arp_pat='broken', arp_rate=1, bass='bass_pulse', bass_pat='gallop', drums='drive',
    reverb=.12, sections=form({'A': 'i IV i bVII', 'B': 'i ii bVII IV', 'C': 'bVII IV i V'}, 'A2 B2 C3^ A3'))
T['world-aldea'] = dict(root='G3', mode='major', bpm=96, lead='organ', arp='pluck', arp_pat='broken', arp_rate=2, bass='bass_tri', bass_pat='walk', pad='strings', drums='half',
    reverb=.3, vib=.006, sections=form({'A': 'I IV V I', 'B': 'vi IV I V', 'C': 'I iii IV V'}, 'A1 B2 C2^x A2x'))
T['battle-aldea'] = dict(root='E3', mode='minor', bpm=140, lead='brass', harm='pulse50', arp='pluck12', arp_pat='broken', arp_rate=2, bass='bass_saw', bass_pat='octave', drums='rock',
    reverb=.2, sections=form({'A': 'i bVI bIII bVII', 'B': 'i iv V i', 'C': 'bVI bVII i V'}, 'A2 B2 C3^ A3'))
T['world-camino'] = dict(root='G3', mode='dorian', bpm=88, lead='flute', arp='bell', arp_pat='wide', arp_rate=4, bass='bass_sub', bass_pat='half', pad='glass', drums='light',
    reverb=.45, rt=2.4, delay=.4, sections=form({'A': 'i IV i bVII', 'B': 'bVI bVII i i', 'C': 'iv bVII i V'}, 'A1s B1 C2^x A2x'))
T['battle-camino'] = dict(root='F3', mode='dorian', bpm=150, lead='glass', harm='pulse12', arp='bell', arp_pat='broken', arp_rate=2, bass='bass_pulse', bass_pat='root8', drums='rock',
    reverb=.3, rt=1.8, sections=form({'A': 'i IV i bVII', 'B': 'i ii bVII IV', 'C': 'bVI bVII i V'}, 'A2 B2 C3^ A3'))
T['world-vigias'] = dict(root='D3', mode='mixolydian', bpm=90, lead='brass', arp='harp', arp_pat='updown', arp_rate=4, bass='bass_sub', bass_pat='half', pad='strings', drums='light',
    reverb=.4, rt=2.4, vib=.008, sections=form({'A': 'I bVII IV I', 'B': 'I IV V I', 'C': 'vi IV I V'}, 'A1s B1 C2^x A2x'))
T['battle-vigias'] = dict(root='C3', mode='mixolydian', bpm=156, lead='brass', harm='saw', arp='pulse12', arp_pat='up', arp_rate=1, bass='bass_saw', bass_pat='gallop', pad='organ', drums='march',
    reverb=.25, rt=1.8, sections=form({'A': 'I bVII IV I', 'B': 'vi IV I V', 'C': 'IV bVII I V'}, 'A2 B3 C3^ A3'))

# ============================================================================================ MUNDO (por elemento)
T['world-fire'] = dict(root='D3', mode='phrygian', bpm=100, lead='flute', arp='pluck', arp_pat='broken', bass='bass_tri', bass_pat='walk', pad='strings', drums='half',
    reverb=.3, sections=form({'A': 'i bII i bVII', 'B': 'i bVI bII i', 'C': 'iv bII i bVII'}, 'A1sx B2 C2^x A2'))
T['world-ice'] = dict(root='E3', mode='lydian', bpm=84, lead='glass', arp='bell', arp_pat='wide', arp_rate=4, bass='bass_sub', bass_pat='half', pad='glass', drums='light',
    reverb=.5, rt=2.6, delay=.45, vib=0, sections=form({'A': 'I II I V', 'B': 'vi IV I V', 'C': 'I II vi II'}, 'A1sx B1x C2^x A2x'))
T['world-water'] = dict(root='F3', mode='mixolydian', meter=3, bpm=108, lead='flute', arp='harp', arp_pat='updown', arp_rate=2, bass='bass_tri', bass_pat='waltz', pad='choir',
    drums='lightwaltz', reverb=.4, rt=2.2, sections=form({'A': 'I IV I V', 'B': 'vi IV I V', 'C': 'I bVII IV I'}, 'A1 B2 C2^ A2'))
T['world-thunder'] = dict(root='A2', mode='dorian', bpm=124, lead='pulse25', arp='pluck12', arp_pat='up', arp_rate=1, bass='bass_pulse', bass_pat='offbeat', pad='strings',
    drums='drive', reverb=.15, sections=form({'A': 'i IV i bVII', 'B': 'i ii bVII IV', 'C': 'i IV bVII IV'}, 'A2 B2 C2^ A3'))
T['world-ruins'] = dict(root='C#3', mode='phrygdom', bpm=76, lead='organ', arp='glass', arp_pat='wide', arp_rate=4, bass='bass_sub', bass_pat='drone', pad='choir', drums='tribal',
    reverb=.5, rt=2.8, delay=.4, sections=form({'A': 'i bII i V', 'B': 'i iv bII V', 'C': 'bVI V i bII'}, 'A0x B1x C1^x A2x'))

# =================================================================================================== SANTUARIOS
T['sanctuary-alba'] = dict(root='D3', mode='lydian', bpm=66, lead='flute', arp='harp', arp_pat='updown', arp_rate=4, bass='bass_sub', bass_pat='half', pad='strings',
    reverb=.5, rt=2.8, delay=.4, sections=form({'A': 'I II I V', 'B': 'I vi IV V', 'C': 'IV I II V'}, 'A0sx B1x C1^x A1x'))
T['sanctuary-caldera'] = dict(root='E2', mode='phrygian', bpm=58, lead='brass', arp=None, bass='bass_sub', bass_pat='drone', pad='organ', drums='tribal',
    reverb=.45, rt=3.0, delay=.3, vib=.006, sections=form({'A': 'i bII i bII', 'B': 'i bVII bVI bII', 'C': 'iv bII i i'}, 'A0sx B1sx C1x A1x'))
T['sanctuary-escarcha'] = dict(root='B2', mode='minor', bpm=62, lead='glass', arp='bell', arp_pat='wide', arp_rate=4, bass='bass_sub', bass_pat='drone', pad='glass',
    reverb=.55, rt=3.2, delay=.5, vib=0, sections=form({'A': 'i bVI bIII bVII', 'B': 'i iv bVI V', 'C': 'bVI bVII i i'}, 'A0sx B1x C1^x A1x'))
T['sanctuary-aurora'] = dict(root='G3', mode='dorian', meter=3, bpm=84, lead='flute', arp='harp', arp_pat='broken', arp_rate=2, bass='bass_tri', bass_pat='half', pad='choir',
    drums=None, reverb=.5, rt=3.0, sections=form({'A': 'i IV i bVII', 'B': 'bVI bVII i i', 'C': 'IV bVII i V'}, 'A0 B1 C1^x A1x'))
T['sanctuary-tormenta'] = dict(root='F#3', mode='dorian', bpm=70, lead='organ', arp='pluck12', arp_pat='up', arp_rate=2, bass='bass_saw', bass_pat='half', pad='strings',
    drums='light', reverb=.4, rt=2.4, sections=form({'A': 'i IV i bVII', 'B': 'i ii bVII IV', 'C': 'bVII IV i i'}, 'A0x B1x C2^x A1x'))
T['sanctuary-rayo'] = dict(root='A2', mode='minor', bpm=64, lead='brass', arp='pluck', arp_pat='updown', arp_rate=4, bass='bass_sub', bass_pat='half', pad='organ', drums='tribal',
    reverb=.45, rt=2.6, vib=.008, sections=form({'A': 'i bVI bIII bVII', 'B': 'i iv i V', 'C': 'bVI bVII iv V'}, 'A0x B1sx C1x A1x'))

# ================================================================================ COMBATES NORMALES (por elemento)
T['battle-fire'] = dict(root='E2', mode='phrygdom', bpm=156, lead='pulse25', harm='pulse50', arp='pulse12', arp_pat='broken', arp_rate=1, bass='bass_pulse', bass_pat='gallop', drums='gallop',
    reverb=.12, sections=form({'A': 'i bII i V', 'B': 'i bVI bII V', 'C': 'iv bII i V'}, 'A2 B2d C3^ A3'))
T['battle-ice'] = dict(root='B2', mode='minor', bpm=144, lead='pulse12', harm='tri', arp='bell', arp_pat='wide', arp_rate=2, bass='bass_saw', bass_pat='octave', drums='drive',
    reverb=.3, rt=1.8, sections=form({'A': 'i bVI bIII bVII', 'B': 'i iv bVI V', 'C': 'bVI bVII i V'}, 'A2 B2 C3^ A3'))
T['battle-water'] = dict(root='D3', mode='mixolydian', bpm=140, lead='flute', harm='pulse50', arp='harp', arp_pat='updown', arp_rate=1, bass='bass_tri', bass_pat='walk', drums='rock',
    reverb=.25, rt=1.6, sections=form({'A': 'I bVII IV I', 'B': 'vi IV I V', 'C': 'IV bVII I I'}, 'A2 B2 C3^ A3'))
T['battle-thunder'] = dict(root='G2', mode='minor', bpm=162, lead='saw', harm='pulse25', arp='pluck12', arp_pat='up', arp_rate=1, bass='bass_pulse', bass_pat='pulse16', drums='sync',
    reverb=.1, sections=form({'A': 'i bVII bVI V', 'B': 'i iv bVII bVI', 'C': 'bVI bVII i V'}, 'A2 B2d C3^ A3'))
T['battle-ruins'] = dict(root='F#2', mode='harmonic', bpm=132, lead='brass', harm='saw', arp='glass', arp_pat='broken', arp_rate=2, bass='bass_saw', bass_pat='sync', pad='choir', drums='march',
    reverb=.35, rt=2.0, sections=form({'A': 'i iv V i', 'B': 'i bVI V V', 'C': 'iv V bVI V'}, 'A2 B2 C3^ A3'))

# ===================================================================================== DUELOS DE VIGÍAS Y RIVALES
T['duel-lumen'] = dict(root='C3', mode='dorian', bpm=150, lead='pulse25', harm='pulse50', arp='pluck12', arp_pat='broken', arp_rate=2, bass='bass_pulse', bass_pat='root8', drums='rock',
    reverb=.15, sections=form({'A': 'i IV i bVII', 'B': 'bVI bVII i i', 'C': 'iv bVII i V'}, 'A2 B2 C3^ A3'))
T['duel-cresta'] = dict(root='E2', mode='phrygdom', bpm=158, lead='brass', harm='saw', arp='pulse12', arp_pat='up', arp_rate=1, bass='bass_pulse', bass_pat='gallop', drums='gallop',
    reverb=.15, sections=form({'A': 'i bII i V', 'B': 'i bVII bVI V', 'C': 'bVI V i bII'}, 'A2 B3 C3^ A3'))
T['duel-ascua'] = dict(root='A2', mode='minor', bpm=164, lead='pulse25', harm='pulse50', arp='pulse12', arp_pat='broken', arp_rate=1, bass='bass_pulse', bass_pat='pulse16', drums='drive',
    reverb=.12, sections=form({'A': 'i bVI bIII bVII', 'B': 'i bVII bVI V', 'C': 'iv V i i'}, 'A3 B2d C3^ A3'))
T['duel-forja'] = dict(root='D2', mode='phrygian', bpm=146, lead='brass', harm='brass', arp=None, bass='bass_saw', bass_pat='sync', pad='organ', drums='march',
    reverb=.25, rt=1.8, sections=form({'A': 'i bII i bVII', 'B': 'i bVI bII i', 'C': 'iv bII bIII bII'}, 'A2 B3 C3^ A3'))
T['duel-gelida'] = dict(root='B2', mode='dorian', bpm=148, lead='glass', harm='pulse12', arp='bell', arp_pat='wide', arp_rate=2, bass='bass_saw', bass_pat='octave', pad='strings', drums='drive',
    reverb=.35, rt=2.0, sections=form({'A': 'i IV i bVII', 'B': 'i ii bVII IV', 'C': 'bVII IV i V'}, 'A2 B2 C3^ A3'))
T['duel-cala'] = dict(root='F#3', mode='mixolydian', bpm=140, lead='flute', harm='pulse50', arp='harp', arp_pat='updown', arp_rate=1, bass='bass_tri', bass_pat='walk', drums='rock',
    reverb=.3, rt=1.8, sections=form({'A': 'I bVII IV I', 'B': 'vi IV I V', 'C': 'IV bVII I V'}, 'A2 B2 C3^ A3'))
T['duel-centella'] = dict(root='A2', mode='dorian', bpm=166, lead='saw', harm='pulse25', arp='pluck12', arp_pat='up', arp_rate=1, bass='bass_pulse', bass_pat='pulse16', drums='sync',
    reverb=.1, sections=form({'A': 'i IV i bVII', 'B': 'i ii IV bVII', 'C': 'bVII IV i V'}, 'A3 B2d C3^ A3'))
T['duel-vislumbre'] = dict(root='G#2', mode='minor', bpm=160, lead='brass', harm='saw', arp='pluck12', arp_pat='broken', arp_rate=1, bass='bass_saw', bass_pat='gallop', pad='organ', drums='gallop',
    reverb=.2, sections=form({'A': 'i bVI bIII bVII', 'B': 'i iv V i', 'C': 'bVI V i bII'}, 'A2 B3 C3^ A3'))

# ============================================================================================ GUARDIANES (los Seis)
T['duel-moltres'] = dict(root='D3', mode='minor', bpm=168, lead='brass', harm='pulse25', arp='pulse12', arp_pat='broken', arp_rate=1, bass='bass_pulse', bass_pat='gallop', pad='strings', drums='gallop',
    reverb=.25, rt=1.8, sections=form({'A': 'i bVI bIII bVII', 'B': 'i bVII bVI V', 'C': 'bVI bVII i V', 'D': 'iv V i bVI'}, 'A2 B3 C3^ D3 A3'))
T['duel-entei'] = dict(root='E2', mode='phrygdom', bpm=160, lead='brass', harm='brass', arp='pluck', arp_pat='wide', arp_rate=2, bass='bass_saw', bass_pat='sync', pad='organ', drums='march',
    reverb=.25, rt=2.0, sections=form({'A': 'i bII i V', 'B': 'i bVI bII V', 'C': 'iv bII i V', 'D': 'bVI V i bII'}, 'A2 B3 C3^ D3 A3'))
T['duel-articuno'] = dict(root='B2', mode='lydian', bpm=156, lead='glass', harm='flute', arp='bell', arp_pat='wide', arp_rate=1, bass='bass_saw', bass_pat='octave', pad='glass', drums='drive',
    reverb=.45, rt=2.6, delay=.4, sections=form({'A': 'I II I V', 'B': 'vi IV I V', 'C': 'I II vi II', 'D': 'IV I II V'}, 'A2 B3 C3^ D3 A3'))
T['duel-suicune'] = dict(root='F#3', mode='dorian', bpm=150, lead='flute', harm='pulse50', arp='harp', arp_pat='updown', arp_rate=1, bass='bass_tri', bass_pat='walk', pad='choir', drums='rock',
    reverb=.4, rt=2.4, sections=form({'A': 'i IV i bVII', 'B': 'i ii bVII IV', 'C': 'bVI bVII i V', 'D': 'IV bVII i i'}, 'A2 B3 C3^ D3 A3'))
T['duel-zapdos'] = dict(root='A2', mode='dorian', bpm=174, lead='saw', harm='pulse25', arp='pluck12', arp_pat='up', arp_rate=1, bass='bass_pulse', bass_pat='pulse16', pad='strings', drums='sync',
    reverb=.2, sections=form({'A': 'i IV i bVII', 'B': 'i ii IV bVII', 'C': 'bVII IV i V', 'D': 'iv bVII i V'}, 'A3 B2d C3^ D3 A3'))
T['duel-raikou'] = dict(root='C3', mode='minor', bpm=164, lead='brass', harm='saw', arp='pulse12', arp_pat='broken', arp_rate=1, bass='bass_saw', bass_pat='gallop', pad='organ', drums='gallop',
    reverb=.25, rt=1.8, sections=form({'A': 'i bVI bIII bVII', 'B': 'i iv V i', 'C': 'bVI bVII i V', 'D': 'bII V i bVI'}, 'A2 B3 C3^ D3 A3'))

# ============================================================================================== EL SILENCIO Y EL CHOQUE
T['duel-silencio'] = dict(root='A2', mode='phrygdom', bpm=118, lead='organ', harm='pulse12', arp='glass', arp_pat='wide', arp_rate=2, bass='bass_sub', bass_pat='sync', pad='choir', drums='tribal',
    reverb=.5, rt=3.0, delay=.45, vib=.006, sections=form({'A': 'i bII i bII', 'B': 'i V bVI V', 'C': 'iv bII V i', 'D': 'bII i bVII V'}, 'A1x B2 C2^x D3 B3^x A2x'))
T['duel-choque-fuego'] = dict(root='D3', mode='phrygdom', bpm=176, lead='brass', harm='brass', arp='pulse12', arp_pat='broken', arp_rate=1, bass='bass_pulse', bass_pat='gallop', pad='strings', drums='gallop',
    reverb=.25, rt=2.0, sections=form({'A': 'i bII i V', 'B': 'i bVII bVI V', 'C': 'bVI V i bII', 'D': 'iv bII i V'}, 'A3 B3 C3^ D3 A3^'))
T['duel-choque-hielo'] = dict(root='B2', mode='dorian', bpm=172, lead='glass', harm='flute', arp='bell', arp_pat='wide', arp_rate=1, bass='bass_saw', bass_pat='octave', pad='strings', drums='drive',
    reverb=.4, rt=2.4, sections=form({'A': 'i IV i bVII', 'B': 'i ii bVII IV', 'C': 'bVI bVII i V', 'D': 'iv bVII i V'}, 'A3 B3 C3^ D3 A3^'))
T['duel-choque-rayo'] = dict(root='A2', mode='minor', bpm=178, lead='saw', harm='organ', arp='pluck12', arp_pat='up', arp_rate=1, bass='bass_pulse', bass_pat='pulse16', pad='organ', drums='sync',
    reverb=.2, sections=form({'A': 'i bVI bIII bVII', 'B': 'i iv V i', 'C': 'bVI bVII i V', 'D': 'bII V i bVI'}, 'A3 B3 C3^ D3 A3^'))
T['duel-choque-tormenta'] = dict(root='D3', mode='minor', bpm=168, lead='brass', harm='saw', arp='pulse12', arp_pat='broken', arp_rate=1, bass='bass_saw', bass_pat='gallop', pad='choir', drums='gallop',
    reverb=.3, rt=2.2, delay=.35, sections=form({'A': 'i bVI bIII bVII', 'B': 'i iv V i', 'C': 'bVI bVII i V', 'D': 'bII V i bVI'}, 'A2 B3 C3^ B3+2 C3^+2 D3^+2 A3x A3^x'))

# ================================================================================ PRUEBAS DE CONFIANZA (íntimas, nobles)
def _trust(root: str, mode: str, lead: str, arp: str, pad: str, bpm: int, prog: dict, f: str, **kw) -> dict:
    d = dict(root=root, mode=mode, bpm=bpm, lead=lead, harm='flute', arp=arp, arp_pat='updown', arp_rate=2, bass='bass_tri', bass_pat='half', pad=pad, drums='half',
        reverb=.4, rt=2.4, sections=form(prog, f))
    d.update(kw)
    return d

T['duel-trust-moltres'] = _trust('D3', 'lydian', 'flute', 'harp', 'strings', 128, {'A': 'I II I V', 'B': 'vi IV I V', 'C': 'IV I II V'}, 'A2 B2 C3^ A3')
T['duel-trust-entei'] = _trust('E3', 'mixolydian', 'brass', 'pluck', 'organ', 124, {'A': 'I bVII IV I', 'B': 'vi IV I V', 'C': 'IV bVII I V'}, 'A2 B2 C3^ A3', vib=.008)
T['duel-trust-articuno'] = _trust('B2', 'lydian', 'glass', 'bell', 'glass', 120, {'A': 'I II I V', 'B': 'vi IV I V', 'C': 'I II vi II'}, 'A2 B2 C3^ A3', arp_pat='wide', vib=0)
T['duel-trust-suicune'] = _trust('F#3', 'dorian', 'flute', 'harp', 'choir', 126, {'A': 'i IV i bVII', 'B': 'bVI bVII i i', 'C': 'IV bVII i V'}, 'A2 B2 C3^ A3')
T['duel-trust-zapdos'] = _trust('A2', 'dorian', 'pulse25', 'pluck12', 'strings', 132, {'A': 'i IV i bVII', 'B': 'i ii bVII IV', 'C': 'bVII IV i V'}, 'A2 B2 C3^ A3', arp_pat='up', arp_rate=1, bass='bass_pulse')
T['duel-trust-raikou'] = _trust('C3', 'minor', 'brass', 'pluck', 'organ', 122, {'A': 'i bVI bIII bVII', 'B': 'i iv bVI V', 'C': 'bVI bVII i V'}, 'A2 B2 C3^ A3', vib=.008, bass='bass_saw')

TRACKS = T
