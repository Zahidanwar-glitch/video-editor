"""Build the soundtrack for an episode: original music-box score, rain bed, SFX and narration.
usage: python audio.py <narration.mp3> <out.wav> --duration 17.5 --vo 0.3 --warm 12.0 --hops 8.8,9.25,9.7
Everything except the narration is synthesised here, so there is nothing to licence."""
import argparse, subprocess, numpy as np, wave
SR = 48000
ap = argparse.ArgumentParser(); ap.add_argument('narration'); ap.add_argument('out')
ap.add_argument('--duration', type=float, default=17.5); ap.add_argument('--vo', type=float, default=0.3)
ap.add_argument('--warm', type=float, default=12.0); ap.add_argument('--hops', default='')
a = ap.parse_args()
N = int(a.duration * SR); T = np.arange(N) / SR
rs = np.random.RandomState(7)
F = lambda n: 440 * 2 ** ((n - 69) / 12)

def bell(freq, dur=2.2, vel=1.0):
    t = np.arange(int(dur * SR)) / SR
    s = np.sin(2*np.pi*freq*t) * np.exp(-t*3.2) + 0.35*np.sin(2*np.pi*freq*2.01*t)*np.exp(-t*5) + 0.18*np.sin(2*np.pi*freq*4.1*t)*np.exp(-t*9)
    s[:48] *= np.linspace(0, 1, 48)
    return s * vel
def pad(freqs, dur):
    t = np.arange(int(dur * SR)) / SR
    env = np.minimum(t / 0.9, 1) * np.minimum((dur - t) / 0.9, 1)
    return sum(np.sin(2*np.pi*f*t) + 0.5*np.sin(2*np.pi*f*1.003*t) for f in freqs) * env / len(freqs)
def put(buf, sig, at, gain=1.0):
    i = int(at * SR)
    if i >= len(buf): return
    sig = sig[:len(buf) - i]; buf[i:i+len(sig)] += sig * gain

music = np.zeros(N); beat = 60 / 72; bar = beat * 4
# (start bar, chord pad notes, melody notes on each beat) : cold minor, lifting to warm major at the light
prog = [(0, [45, 52, 57], [69, 72, 76, 72]), (1, [41, 48, 57], [65, 69, 72, 69]),
        (2, [45, 52, 57], [69, 72, 76, 79]), (3, [43, 50, 59], [67, 71, 74, 79])]
for b, chord, mel in prog:
    put(music, pad([F(n) for n in chord], bar + 0.6), b * bar, 0.20)
    for i, n in enumerate(mel): put(music, bell(F(n)), b * bar + i * beat, 0.30)
w = a.warm + 0.25  # resolve to C major right after the light comes up
put(music, pad([F(n) for n in (48, 55, 60, 64)], a.duration - w + 0.5), w, 0.30)
for i, n in enumerate([72, 76, 79, 84, 79, 76, 79, 84, 88, 84]): put(music, bell(F(n)), w + i * beat / 2, 0.30)
put(music, bell(F(60), 3.0), a.duration - 1.6, 0.25); put(music, bell(F(76), 3.0), a.duration - 1.6, 0.22)
# simple reverb: a few feedback echoes
rev = music.copy()
for d, g in [(0.11, 0.35), (0.23, 0.25), (0.37, 0.18), (0.53, 0.12)]:
    k = int(d * SR); rev[k:] += music[:-k] * g
music = rev

# Rain: shaped noise, quieter once the warm light shelters them
spec = np.fft.rfft(rs.randn(N)); fr = np.fft.rfftfreq(N, 1 / SR)
spec *= np.exp(-((np.log(np.maximum(fr, 1)) - np.log(2800)) ** 2) / 0.9)
rain = np.fft.irfft(spec, N); rain /= np.abs(rain).max()
rain *= np.interp(T, [0, 0.4, a.warm - 0.5, a.warm + 1.2, a.duration], [0, 1, 1, 0.3, 0.22]) * 0.11

sfx = np.zeros(N)
for h in [float(x) for x in a.hops.split(',') if x]:  # soft boing for each hop
    t = np.arange(int(0.16 * SR)) / SR
    put(sfx, np.sin(2*np.pi*(420*t + 900*t*t)) * np.exp(-t*22), h, 0.10)
for i, n in enumerate([84, 88, 91, 96, 100]): put(sfx, bell(F(n), 1.6), a.warm - 0.15 + i * 0.07, 0.16)  # sparkle
t = np.arange(int(1.4 * SR)) / SR  # whoosh under the light burst
sw = rs.randn(len(t)); sw = np.convolve(sw, np.ones(60) / 60, 'same') * np.sin(np.pi * t / 1.4) ** 2
put(sfx, sw, a.warm - 0.7, 0.5)

raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', a.narration, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
vo = np.frombuffer(raw, dtype=np.float32).astype(float); vo /= max(np.abs(vo).max(), 1e-6)
voice = np.zeros(N); put(voice, vo, a.vo, 0.9)
# duck music gently under the voice
env = np.convolve(np.abs(voice), np.ones(int(0.25 * SR)) / int(0.25 * SR), 'same')
duck = 1 - 0.45 * np.clip(env / 0.08, 0, 1)
mix = voice + music * duck * 0.55 + rain + sfx
mix *= np.minimum(1, (a.duration - T) / 0.5)  # fade out
L = mix + np.roll(music, 211) * 0.05; R = mix + np.roll(music, -173) * 0.05
st = np.stack([L, R], 1); st = st / np.abs(st).max() * 0.89
with wave.open(a.out, 'wb') as wv:
    wv.setnchannels(2); wv.setsampwidth(2); wv.setframerate(SR); wv.writeframes((st * 32767).astype(np.int16).tobytes())
print('wrote', a.out)
