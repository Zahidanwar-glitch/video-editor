"""Narrate an explainer episode with the free Kokoro voice and build its timeline.
usage: python build_audio.py <episode dir>
Writes narration.wav, timeline.js (shot and beat times for the renderer), captions.srt and soundtrack.wav."""
import json, sys, os, wave, numpy as np
from kokoro_onnx import Kokoro
ep = sys.argv[1]; here = os.path.dirname(os.path.abspath(__file__))
E = json.load(open(f'{ep}/episode.json'))
k = Kokoro(f'{here}/../models/kokoro-v1.0.onnx', f'{here}/../models/voices-v1.0.bin')
SR = 48000; gap = E.get('gap', 0.35); t = E.get('lead', 0.6); parts = []; shots = []; srt = []; n = 0; caps = []
for s in E['shots']:
    marks = []; t0 = t
    for text in s['beats']:
        a, sr = k.create(text, voice=E['voice'], speed=E['speed'], lang='en-us')
        a = np.asarray(a, dtype=np.float64)
        nz = np.where(np.abs(a) > 0.01)[0]; a = a[max(nz[0] - 600, 0): nz[-1] + 2400]  # trim silence
        a = np.interp(np.arange(0, len(a), sr / SR), np.arange(len(a)), a)        # 24k -> 48k
        d = len(a) / SR; marks.append(round(t - t0, 3)); parts.append((t, a)); n += 1
        f = lambda x: '%02d:%02d:%02d,%03d' % (x // 3600, x % 3600 // 60, x % 60, x * 1000 % 1000)
        srt.append(f'{n}\n{f(t)} --> {f(t + d)}\n{text}\n'); caps.append({'a': round(t, 3), 'b': round(t + d, 3), 't': text})
        t += d + gap
    t += 0.35  # breath between shots
    shots.append({'scene': s['scene'], 'p': s['p'], 'start': round(t0 - 0.3, 3), 'marks': [round(m + 0.3, 3) for m in marks]})
total = t + 1.2
for i, s in enumerate(shots): s['dur'] = round((shots[i + 1]['start'] if i + 1 < len(shots) else total) - s['start'], 3)
shots[0]['dur'] += shots[0]['start']; shots[0]['marks'] = [m + shots[0]['start'] for m in shots[0]['marks']]; shots[0]['start'] = 0
N = int(total * SR); voice = np.zeros(N)
for at, a in parts: i = int(at * SR); voice[i:i + len(a)] += a[:N - i]
voice /= np.abs(voice).max()

# Original ambient score: slow pads and soft plucks, a different chord cycle per shot so it never loops audibly
F = lambda m: 440 * 2 ** ((m - 69) / 12); rs = np.random.RandomState(3); music = np.zeros(N)
cycles = [[(45, 52, 60, 64), (41, 53, 60, 65), (48, 55, 64, 67), (43, 55, 62, 67)], [(50, 57, 65, 69), (46, 58, 65, 70), (53, 60, 69, 72), (48, 60, 67, 72)]]
bar = 4.0; nb = int(total / bar) + 1
for b in range(nb):
    ch = cycles[(b // 8) % 2][b % 4]; tt = np.arange(int((bar + 1.5) * SR)) / SR
    env = np.minimum(tt / 1.5, 1) * np.minimum((bar + 1.5 - tt) / 1.5, 1)
    sig = sum(np.sin(2 * np.pi * F(m) * tt) + 0.4 * np.sin(2 * np.pi * F(m) * 1.004 * tt) for m in ch) * env * 0.05
    i = int(b * bar * SR); sig = sig[:N - i]; music[i:i + len(sig)] += sig
    for q in range(4):
        if rs.rand() < 0.7:
            m = ch[rs.randint(1, 4)] + 12; pt = np.arange(int(1.6 * SR)) / SR
            pl = (np.sin(2 * np.pi * F(m) * pt) + 0.3 * np.sin(4 * np.pi * F(m) * pt)) * np.exp(-pt * 3.5) * 0.06
            j = int((b * bar + q) * SR); pl = pl[:max(N - j, 0)]; music[j:j + len(pl)] += pl
for dly, g in [(0.19, 0.3), (0.37, 0.2)]:
    kk = int(dly * SR); music[kk:] += music[:-kk] * g
sfx = np.zeros(N)
for s in shots[1:]:  # soft whoosh at each shot change
    w = rs.randn(int(0.5 * SR)); w = np.convolve(w, np.ones(80) / 80, 'same') * np.sin(np.pi * np.arange(len(w)) / len(w)) ** 2
    i = int((s['start'] - 0.1) * SR); sfx[i:i + len(w)] += w[:N - i] * 0.25
if E.get('ticks'):  # soft marker tap at the start of each narrated line
    for at, a in parts:
        tk = rs.randn(int(0.05 * SR)) * np.exp(-np.arange(int(0.05 * SR)) / (0.008 * SR)); i = int((at - 0.05) * SR); sfx[i:i + len(tk)] += tk * 0.06
mix = voice * 0.9 + music * 0.9 + sfx
T = np.arange(N) / SR; mix *= np.minimum(1, T / 0.5) * np.minimum(1, (total - T) / 1.5)
mix = mix / np.abs(mix).max() * 0.9
with wave.open(f'{ep}/soundtrack.wav', 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype(np.int16).tobytes())
open(f'{ep}/timeline.js', 'w').write('const TIMELINE = ' + json.dumps({'duration': round(total, 3), 'fps': 30, 'shots': shots, 'caps': caps if E.get('captions') else [], 'hook': E.get('hook', '')}) + ';\n')
open(f'{ep}/captions.srt', 'w').write('\n'.join(srt))
words = sum(len(b.split()) for s in E['shots'] for b in s['beats'])
print('duration %.1fs (%.2f min), %d shots, %d beats, %d words' % (total, total / 60, len(shots), n, words))
