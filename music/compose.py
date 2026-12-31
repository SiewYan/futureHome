"""Writes and records the site's two original jazz pieces.

  day.mp3      a medium swing for vibraphone, piano, double bass and brushes
  evening.mp3  the same opening motif slowed into a ballad

Needs: pip install mido numpy scipy, plus fluidsynth, ffmpeg and the FluidR3 GM soundfont (MIT licence).
Usage: python3 compose.py
"""
import random, subprocess, tempfile, os
import mido, numpy as np
from scipy.io import wavfile
from scipy.signal import fftconvolve, butter, sosfilt

SF2, HERE, SR, TPB = '/usr/share/sounds/sf2/FluidR3_GM.sf2', os.path.dirname(os.path.abspath(__file__)), 44100, 960
PC = {'C': 0, 'Db': 1, 'D': 2, 'Eb': 3, 'E': 4, 'F': 5, 'Gb': 6, 'F#': 6, 'G': 7, 'Ab': 8, 'A': 9, 'Bb': 10, 'B': 11}
# chord kinds: rootless voicing, chord tones for the bass and solo, scale
KIND = {
    'maj7': ([4, 7, 11, 14], [0, 4, 7, 11], [0, 2, 4, 5, 7, 9, 11]), '69': ([4, 7, 9, 14], [0, 4, 7, 9], [0, 2, 4, 5, 7, 9, 11]),
    'm7': ([3, 7, 10, 14], [0, 3, 7, 10], [0, 2, 3, 5, 7, 9, 10]), '7': ([4, 9, 10, 14], [0, 4, 7, 10], [0, 2, 4, 5, 7, 9, 10]),
    '7b9': ([4, 7, 10, 13], [0, 4, 7, 10], [0, 1, 4, 5, 7, 8, 10]), 'm7b5': ([3, 6, 10, 12], [0, 3, 6, 10], [0, 1, 3, 5, 6, 8, 10]),
}

def note(s):  # 'Bb4' -> midi
    return PC[s[:-1]] + 12 * (int(s[-1]) + 1)

def chart(text):  # '| Fmaj7 | Gm7 C7 |' -> [(beat, length, root, kind)]
    out = []
    for i, bar in enumerate(b.split() for b in text.split('|') if b.strip()):
        for j, c in enumerate(bar):
            r = c[:2] if c[1:2] in ('b', '#') else c[:1]
            out.append((i * 4 + j * 4 / len(bar), 4 / len(bar), PC[r], c[len(r):]))
    return out

def tune(text):  # one line a bar: 'beat length pitch, ...'
    out = []
    for i, bar in enumerate(text.strip().split('\n')):
        for n in filter(None, (x.strip() for x in bar.split(','))):
            if n != '-': b, d, p = n.split(); out.append((i * 4 + float(b) - 1, float(d), note(p)))
    return out

class Band:
    def __init__(self, bpm, swing, seed, rit=None):
        self.bpm, self.swing, self.rit, self.r, self.ev = bpm, swing, rit, random.Random(seed), {}
    def warp(self, b):  # swung position in beats
        w, f = int(b // 1), b % 1
        return w + (f / .5 * self.swing if f <= .5 else self.swing + (f - .5) / .5 * (1 - self.swing))
    def sec(self, b):  # beats to seconds, slowing down after beat rit[0]
        if not self.rit or b <= self.rit[0]: return b * 60 / self.bpm
        x, k = b - self.rit[0], self.rit[1]; return (self.rit[0] + x + k * x * x) * 60 / self.bpm
    def play(self, part, b, d, p, v, late=0, jitter=.006):
        t0 = self.sec(self.warp(b)) + late + self.r.gauss(0, jitter); t1 = max(t0 + .05, self.sec(self.warp(b + d)) - .01)
        self.ev.setdefault(part, []).append((max(0, t0), t1, p, max(1, min(127, round(v + self.r.gauss(0, 3))))))

def voicings(root, kind, clash):
    tones, out = KIND[kind][0], []
    for k in range(4):
        base = [root + t for t in tones]; v = sorted((p - 12 if i >= 4 - k else p) for i, p in enumerate(sorted(base)))
        for o in range(2, 7):
            w = [p + 12 * o for p in v]
            if w[0] >= 50 and w[-1] <= 71: out.append([p for p in w if not any((m - p) % 12 in (1, 11) and m != p for m in clash)])
    return [w for w in out if len(w) >= 2] or out

def comp(band, part, chords, melody, vel, hits, dur=None):
    last = None
    for b, L, root, kind in chords:
        clash = [p for mb, md, p in melody if mb < b + L and mb + md > b and md >= .9]
        opts = voicings(root, kind, clash); mean = lambda w: sum(w) / len(w)
        v = min(opts, key=lambda w: abs(mean(w) - mean(last)) + (4 - len(w)) * 1.5 if last else abs(mean(w) - 60) + (4 - len(w)) * 1.5); last = v
        for h, d in (hits(b, L)):
            if h >= L: continue
            for i, p in enumerate(v): band.play(part, b + h, d, p, vel + (3 if i == len(v) - 1 else 0), late=i * .004)

def walk(band, chords, vel, two=False):
    prev, r = 41, band.r
    near = lambda pc, to: min((p for p in range(28, 51) if p % 12 == pc % 12), key=lambda p: abs(p - to) + (4 if p > 47 else 0) + (3 if p < 30 else 0))
    for i, (b, L, root, kind) in enumerate(chords):
        nxt = chords[i + 1][2] if i + 1 < len(chords) else root; tones = KIND[kind][1]; n = int(L); R = near(root, prev)
        if two:
            if n == 4:
                f = near(root + tones[2], R); band.play('bass', b, 1.9, R, vel); band.play('bass', b + 2, 1.4 if r.random() < .5 else 1.9, f, vel - 5)
                if r.random() < .5: band.play('bass', b + 3.5, .45, near(nxt + r.choice([1, -1]), f), vel - 14)
                prev = f
            else: band.play('bass', b, 1.85, R, vel - 2); prev = R
            continue
        line = [R]
        if n == 4:
            up = near(nxt, R) >= R if r.random() < .7 else R < 38
            c = sorted({p for p in range(28, 51) if (p - root) % 12 in tones and p != R}, key=lambda p: abs(p - R)); c = [p for p in c if (p > R) == up][:2] or c[:2]
            line += sorted(c, reverse=not up)
            while len(line) < 3: line.append(line[-1])
        t = near(nxt, line[-1]); appr = [p for p in (t - 1, t + 1, t + 7, t - 5) if 28 <= p <= 50 and p != line[-1]]
        line.append(min(appr, key=lambda p: abs(p - line[-1]) + r.random() * 4))
        for k, p in enumerate(line): band.play('bass', b + k, .92, p, vel + (4 if k % 2 else 0) + (3 if k == 0 else 0), late=-.004)
        if r.random() < .12: band.play('bass', b + n - .5, .4, line[-1], vel - 22)
        prev = line[-1]

def solo(band, part, chords, start, bars, lo, hi, vel):  # swung eighths: chord tones on the beat, approach notes between
    r = band.r; at = lambda b: next(c for c in reversed(chords) if c[0] <= b + 1e-6); b, end, p, way = start, start + bars * 4, 72, 1
    while b < end - 3:
        n = r.choice([7, 9, 11, 13, 15]); b += r.choice([.5, 1, 1.5, 2]); b = round(b * 2) / 2; line = []
        for k in range(n):
            if b >= end - 1: break
            _, _, root, kind = at(b); tones, scale = KIND[kind][1], KIND[kind][2]
            if p > hi - 4: way = -1
            elif p < lo + 4: way = 1
            elif r.random() < .13: way = -way
            if b % 1 == 0:
                pool = [q for q in range(lo, hi + 1) if (q - root) % 12 in tones + ([2] if kind[-1] != '9' and kind != 'm7b5' else [])]
                want = [q for q in pool if 0 < (q - p) * way <= 5] or pool; p = min(want, key=lambda q: abs(q - p - way * r.choice([1, 2, 3, 4])))
            else:
                _, _, r2, k2 = at(b + .5); goal = [q for q in range(lo, hi + 1) if (q - r2) % 12 in KIND[k2][1]]
                near = [q for q in range(lo, hi + 1) if ((q - root) % 12 in scale) and 0 < (q - p) * way <= 4]
                g = min(goal, key=lambda q: abs(q - p - way * 3)); p = g - way if r.random() < .28 and g - way != p else (r.choice(near) if near else p + way * 2)
            line.append((b, p)); b += .5
        for k, (t, q) in enumerate(line):
            final = k == len(line) - 1
            band.play(part, t, 1.2 if final else .5, q, vel + (7 if t % 1 else 0) + (q - 74) * .5 - (4 if final else 0), late=.012)
        b += r.choice([.5, 1, 1.5, 2.5])

def brushes(band, start, bars, vel, ballad=False):
    r = band.r; D = lambda b, p, v, d=.4: band.play('drums', b, d, p, v, jitter=.004)
    for i in range(bars):
        o = start + i * 4
        for q in range(4):
            D(o + q, 40, vel - (6 if q % 2 else 0), .95)
            if q % 2: D(o + q, 44, vel + (0 if ballad else 8)); D(o + q, 38, vel - 6)
        if ballad:
            if r.random() < .35: D(o + 3.5, 38, vel - 20)
            continue
        for q, v in ((0, 0), (1, 6), (1.5, -12), (2, 0), (3, 6), (3.5, -12)): D(o + q, 51, vel - 8 + v)
        if r.random() < .3: D(o + r.choice([.5, 1.5, 2.5]), 38, vel - 16)
        if i % 8 == 7: D(o + 2.5, 38, vel + 2); D(o + 3, 38, vel + 6); D(o + 3.5, 38, vel + 2)

def lead(band, part, melody, off, vel, late=.012, octave=False):
    for b, d, p in melody:
        band.play(part, b + off, d * .97, p, vel + (p - 74) * .5 + (4 if d >= 1.5 else 0), late=late)
        if octave: band.play(part, b + off, d * .97, p - 12, vel - 16, late=late)

PROG = {'piano': 0, 'vibes': 11, 'bass': 32, 'drums': 40}
def stem(band, part, d):
    f, w = f'{d}/{part}.mid', f'{d}/{part}.wav'; ch = 9 if part == 'drums' else 0; m = mido.MidiFile(ticks_per_beat=TPB); t = mido.MidiTrack(); m.tracks.append(t)
    t.append(mido.MetaMessage('set_tempo', tempo=500000)); t.append(mido.Message('program_change', program=PROG[part], channel=ch))
    if part == 'vibes': t.append(mido.Message('control_change', control=1, value=0, channel=ch))
    ev = [(a, 1, p, v) for a, _, p, v in band.ev[part]] + [(b, 0, p, 0) for _, b, p, _ in band.ev[part]]; now = 0
    for s, on, p, v in sorted(ev): k = round(s * 2 * TPB); t.append(mido.Message('note_on' if on else 'note_off', note=p, velocity=v, time=k - now, channel=ch)); now = k
    t.append(mido.MetaMessage('end_of_track', time=TPB * 10)); m.save(f)
    subprocess.run(['fluidsynth', '-ni', '-R', '0', '-C', '0', '-g', '0.6', '-r', str(SR), '-F', w, SF2, f], check=True, capture_output=True)
    return wavfile.read(w)[1].astype(float) / 32768

def playing(x):  # loudness of a part while it is actually playing
    k = SR // 4; r = np.sqrt((x[:len(x) // k * k].reshape(-1, k * 2) ** 2).mean(1)); return np.sqrt((r[r > r.max() * .08] ** 2).mean())

def mix(band, name, levels, room, wet):  # level, pan, high cut
    with tempfile.TemporaryDirectory() as d: S = {p: stem(band, p, d) for p in band.ev}
    n = max(map(len, S.values())); dry, send, rng = np.zeros((n, 2)), np.zeros((n, 2)), np.random.default_rng(1)
    for p, x in S.items():
        g, pan, cut, w = levels[p]; x = x / playing(x) * g; x = sosfilt(butter(2, cut, fs=SR, output='sos'), x, axis=0)
        if p != 'bass': x = sosfilt(butter(2, 90, 'high', fs=SR, output='sos'), x, axis=0)
        mono = x.mean(1); x = x * .45 + .55 * np.stack([mono * np.cos((pan + 1) * np.pi / 4), mono * np.sin((pan + 1) * np.pi / 4)], 1) * 1.414
        dry[:len(x)] += x; send[:len(x)] += x * w
    t = np.arange(int(SR * room * 1.4)) / SR; ir = rng.standard_normal((len(t), 2)) * np.exp(-6.9 * t / room)[:, None]; ir[:int(.018 * SR)] = 0
    ir = sosfilt(butter(2, [220, 4200], 'band', fs=SR, output='sos'), ir, axis=0); ir /= np.sqrt((ir ** 2).sum(0))
    y = dry + wet * np.stack([fftconvolve(send[:, c], ir[:, c])[:n] for c in (0, 1)], 1); y = np.tanh(y / np.abs(y).max() * 1.15) * .9
    loud = np.where(np.abs(y).max(1) > .002)[0]; y = y[:min(n, loud[-1] + SR)]; k = int(1.5 * SR); y[-k:] *= np.linspace(1, 0, k)[:, None]
    wav = f'/tmp/{name}.wav'; wavfile.write(wav, SR, (y * 32767).astype(np.int16))
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-af', 'loudnorm=I=-19:TP=-2:LRA=9', '-ar', '44100', '-b:a', '128k', f'{HERE}/{name}.mp3'], check=True)
    print(name, round(len(y) / SR, 1), 's', os.path.getsize(f'{HERE}/{name}.mp3') // 1024, 'KB')

# ------------------------------------------------------------------ day: swing in F, 32-bar AABA
A = '| Fmaj7 | Dm7 | Gm7 | C7 | Am7 | D7b9 | Gm7 C7 | F69 |'
B = '| Bbmaj7 | Bbm7 Eb7 | Am7 | Abm7 Db7 | Gm7 | C7 | Am7 D7b9 | Gm7 C7 |'
a = '''2 .5 A4, 2.5 .5 C5, 3 1.4 E5, 4.5 1.4 D5
3 .5 F5, 3.5 .9 E5, 4.5 1.9 C5
2.5 .5 Bb4, 3 .5 D5, 3.5 .9 F5, 4.5 2.4 A5
3 .5 G5, 3.5 1 E5
2 .5 C5, 2.5 .5 E5, 3 1.4 G5, 4.5 1.4 F#5
3 .5 Eb5, 3.5 .9 D5, 4.5 1.4 C5
2.5 .5 Bb4, 3 .5 D5, 3.5 .9 E5, 4.5 3 A5
-'''
b = '''1 2.8 D5, 4 1 F5
1 1.4 Db5, 2.5 1 F5, 3.5 1.3 G5
1 2.8 E5, 4 1 G5
1 1.4 Eb5, 2.5 1 Ab5, 3.5 1.3 F5
1 .6 D5, 2 .6 F5, 3 .6 A5, 4 .6 Bb5
1 1.4 A5, 2.5 1 G5, 3.5 1.3 E5
1 .5 C5, 1.5 .9 E5, 2.5 .9 G5, 3.5 1.4 F#5
1 .9 F5, 2 .5 D5, 2.5 .9 Bb4, 3.5 .9 E5, 4.5 .5 G5'''

def day():
    J = Band(126, .635, 11, rit=(4 * 86, .012)); intro = '| Fmaj7 D7b9 | Gm7 C7 | Am7 D7b9 | Gm7 C7 |'; tag = '| Gm7 C7 | Am7 D7b9 | Gm7 C7 | F69 |'
    ch = chart(intro + (A + A + B + A) * 2 + B + A + tag); ch = [(i, L, r, k) for i, L, r, k in ch]
    ma, mb = tune(a), tune(b); head = [(x + o, d, p) for o, m in ((16, ma), (48, ma), (80, mb), (112, ma), (272, mb), (304, ma)) for x, d, p in m]
    end = tune('1 .9 Bb4, 2 .5 D5, 2.5 .9 F5, 3.5 1.3 E5\n1 .9 C5, 2 .5 E5, 2.5 .9 G5, 3.5 1.3 F#5\n2.5 .5 Bb4, 3 .5 D5, 3.5 .9 E5, 4.5 5 A5\n-'); head += [(x + 336, d, p) for x, d, p in end]
    lead(J, 'vibes', head, 0, 78)
    P4 = [[(0, .9), (1.5, .4)], [(1.5, 1.2)], [(.5, .4), (2.5, 1.2)], [(0, .4), (2.5, .9)], [(1.5, .4), (3.5, .4)], [(0, 1.6), (3, .4)]]; P2 = [[(0, .8)], [(.5, .9)], [(0, .4), (1.5, .4)], [(0, 1.5)]]
    body, last = ch[:-1], ch[-1]
    comp(J, 'piano', body, head, 50, lambda b, L: J.r.choice(P4 if L == 4 else P2)); comp(J, 'piano', [last], head, 50, lambda b, L: [(0, 5)])
    solo(J, 'piano', ch, 144, 32, 65, 86, 74); walk(J, body, 84); J.play('bass', last[0], 5, 29, 82); brushes(J, 0, 87, 52); J.play('drums', last[0], 3, 51, 50); J.play('drums', last[0], 2, 40, 44)
    mix(J, 'day', {'vibes': (.115, .28, 9000, .9), 'piano': (.1, -.3, 8500, .8), 'bass': (.1, 0, 3200, .15), 'drums': (.036, .1, 9500, .7)}, 1.3, .22)

# ------------------------------------------------------------------ evening: ballad in E flat on the same motif
A1 = '| Ebmaj7 | Am7b5 D7b9 | Gm7 | C7b9 | Fm7 | Abm7 Db7 | Gm7 C7b9 | Fm7 Bb7 |'
A2 = '| Ebmaj7 | Am7b5 D7b9 | Gm7 | C7b9 | Fm7 | Bb7 | Ebmaj7 | Bbm7 Eb7 |'
A3 = '| Ebmaj7 | Am7b5 D7b9 | Gm7 | C7b9 | Fm7 | Bb7 | Ebmaj7 | Abm7 Db7 |'
BB = '| Abmaj7 | Abm7 Db7 | Gm7 | C7b9 | Fm7 | Dm7b5 G7b9 | Cm7 F7 | Fm7 Bb7 |'
first = '''2 .5 G4, 2.5 .5 Bb4, 3 1.4 D5, 4.5 1.5 C5
3 .5 Eb5, 3.5 .5 D5, 4 1 C5
1 2.8 Bb4, 4 .5 D5, 4.5 .5 F5
1 1.9 E5, 3 .5 Db5, 3.5 1 C5, 4.5 .5 Bb4
'''
one = first + '''1 1.4 Ab4, 2.5 .5 C5, 3 .9 Eb5, 4 .9 G5
1 1.9 Gb5, 3 .9 F5, 4 .9 Eb5
1 1.4 D5, 2.5 .5 Bb4, 3 .9 E5, 4 .9 G5
1 1.9 F5, 3 .9 D5, 4 .9 Bb4'''
two = first + '''1 1.4 Ab4, 2.5 .5 C5, 3 .9 Eb5, 4 .9 G5
1 1.9 G5, 3 .5 F5, 3.5 .5 D5, 4 .5 C5, 4.5 3.4 Bb4
-
3 .9 Db5, 4 .9 F5'''
mid = '''1 2.8 G5, 4 .9 Eb5
1 1.9 Eb5, 3 .9 F5, 4 .9 Ab5
1 1.4 Bb5, 2.5 .5 A5, 3 1.9 F5
1 1.9 E5, 3 .9 G5, 4 .9 Db5
1 .9 C5, 2 .9 Eb5, 3 1.9 G5
1 1.4 F5, 2.5 .5 Ab5, 3 .9 G5, 4 .9 F5
1 1.9 Eb5, 3 .9 D5, 4 .9 C5
1 .9 Ab4, 2 .9 C5, 3 .9 D5, 4 .9 F5'''
close = first + '''1 1.4 Ab4, 2.5 .5 C5, 3 .9 Eb5, 4 .9 G5
1 1.9 G5, 3 .5 F5, 3.5 .5 D5, 4 .5 C5, 4.5 3.4 Bb4
-
2 .9 Eb5, 3 .9 F5, 4 .9 Ab5
1 1.4 Bb5, 2.5 .5 F5, 3 .9 E5, 4 .9 Db5
1 1.4 C5, 2.5 .5 Eb5, 3 1.4 D5, 4.5 .5 F5
1 6 G5'''

def evening():
    J = Band(66, .59, 5, rit=(4 * 36, .02)); ch = chart('| Abmaj7 | Gm7 C7b9 | Fm7 | Bb7 |' + A1 + A2 + BB + A3 + '| Gm7 C7b9 | Fm7 Bb7 | Eb69 |')
    M = {'piano': [(x + o, d, p) for o, m in ((16, one), (48, two), (112, close)) for x, d, p in tune(m)], 'vibes': [(x + 80, d, p) for x, d, p in tune(mid)]}
    M['piano'] += tune('1 1.4 C5, 2.5 .5 Eb5, 3 1.9 G5\n1 1.4 F5, 2.5 .5 D5, 3 1.9 E5\n1 1.4 Eb5, 2.5 .5 C5, 3 1.9 Ab4\n1 1.9 G4, 3 1.8 F4')
    lead(J, 'piano', M['piano'], 0, 66, late=.02); lead(J, 'vibes', M['vibes'], 0, 66, late=.02); allm = M['piano'] + M['vibes']; body, last = ch[:-1], ch[-1]
    roll = lambda b, L: J.r.choice([[(0, 3.8)], [(0, 1.9), (2, 1.9)], [(0, 2.4), (2.5, 1.4)]]) if L == 4 else J.r.choice([[(0, 1.9)], [(0, 1.4), (1.5, .5)]])
    comp(J, 'piano', body, allm, 42, roll); comp(J, 'piano', [last], allm, 42, lambda b, L: [(0, 6)])
    walk(J, body, 74, two=True); J.play('bass', last[0], 6, 39, 70); brushes(J, 16, 34, 46, ballad=True); J.play('drums', last[0], 3, 51, 34)
    mix(J, 'evening', {'vibes': (.09, .28, 7500, 1), 'piano': (.115, -.12, 7500, .9), 'bass': (.085, 0, 2600, .15), 'drums': (.026, .1, 8500, .8)}, 2.0, .3)

if __name__ == '__main__': day(); evening()
