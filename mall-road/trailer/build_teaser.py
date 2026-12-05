#!/usr/bin/env python3
"""Builds the first-look teaser for THE HOUSE ON MALL ROAD from the cast stills,
the narration and the score, using FFmpeg only.  Run:  python3 build_teaser.py"""
import subprocess, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
WORK = os.path.join(HERE, "_work")
os.makedirs(WORK, exist_ok=True)
FPS, W, H, T = 25, 1920, 1080, 0.5          # T = dissolve length
SERIF_B = "/usr/share/fonts/truetype/liberation/LiberationSerif-Bold.ttf"
SERIF_I = "/usr/share/fonts/truetype/liberation/LiberationSerif-Italic.ttf"
SERIF = "/usr/share/fonts/truetype/liberation/LiberationSerif-Regular.ttf"

def run(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode:
        sys.exit("FFmpeg failed:\n" + " ".join(cmd) + "\n" + r.stderr[-3000:])

# name, still, seconds on screen, zoom start, zoom end, focus x, focus y
SHOTS = [
    ("01_house",   "house",   10.0, 1.00, 1.12, 0.42, 0.50),
    ("02_study",   "study",    4.6, 1.00, 1.07, 0.50, 0.55),
    ("03_zara",    "zara",     5.0, 1.02, 1.12, 0.50, 0.38),
    ("04_asad",    "asad",     4.6, 1.13, 1.03, 0.72, 0.38),
    ("05_mahnoor", "mahnoor",  5.4, 1.02, 1.13, 0.50, 0.45),
    ("06_qureshi", "qureshi",  6.0, 1.10, 1.02, 0.52, 0.55),
    ("07_amna",    "amna",     5.4, 1.00, 1.12, 0.72, 0.36),
    ("08_karim",   "karim",    5.4, 1.03, 1.12, 0.74, 0.40),
    ("09_letter",  "study",    5.0, 1.55, 1.75, 0.50, 0.72),
]
TITLE_LEN = 10.6

# One look for every shot: slightly lifted blacks, a touch less saturation,
# soft vignette and moving grain so the stills read as broadcast footage.
LOOK = ("eq=saturation=0.90:contrast=1.04:brightness=-0.01,"
        "vignette=PI/5.5,noise=alls=7:allf=t+u,format=yuv420p")

clips = []
for i, (name, still, secs, z0, z1, fx, fy) in enumerate(SHOTS):
    last = i == len(SHOTS) - 1
    dur = secs + (0 if last else T)
    n = round(dur * FPS)
    out = os.path.join(WORK, name + ".mp4")
    z = f"({z0}+({z1}-{z0})*on/{n})"
    vf = (f"scale={W*3}:{H*3}:flags=lanczos,"
          f"zoompan=z='{z}':x='(iw-iw/zoom)*{fx}':y='(ih-ih/zoom)*{fy}':d={n}:s={W}x{H}:fps={FPS},"
          + LOOK)
    if i == 0:
        vf += ",fade=t=in:st=0:d=2.5"
    if last:
        vf += f",fade=t=out:st={secs-0.9}:d=0.9"
    run(["ffmpeg", "-v", "error", "-y", "-i", os.path.join(HERE, "cast", still + ".png"),
         "-vf", vf, "-frames:v", str(n), "-c:v", "libx264", "-crf", "16", "-preset", "medium", out])
    clips.append((out, secs))
    print("shot", name, f"{dur:.1f}s")

# Title cards on black
def text(s, font, size, y, t0, t1, fade=0.9):
    a = (f"if(lt(t,{t0}),0,if(lt(t,{t0+fade}),(t-{t0})/{fade},"
         f"if(lt(t,{t1-fade}),1,if(lt(t,{t1}),({t1}-t)/{fade},0))))")
    return (f"drawtext=fontfile={font}:text='{s}':fontcolor=0xE9E4DA:fontsize={size}:"
            f"x=(w-text_w)/2:y={y}:alpha='{a}'")

title = os.path.join(WORK, "10_title.mp4")
vf = ",".join([
    text("T H E   H O U S E   O N   M A L L   R O A D", SERIF_B, 62, "h/2-70", 2.2, 7.4),
    text("Some debts are inherited.", SERIF_I, 40, "h/2+30", 3.8, 7.4),
    text("S E A S O N   O N E      C O M I N G   S O O N", SERIF, 30, "h/2-15", 7.8, 10.4, 0.7),
    "noise=alls=5:allf=t+u,format=yuv420p",
])
run(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", f"color=c=0x060606:s={W}x{H}:r={FPS}:d={TITLE_LEN}",
     "-vf", vf, "-c:v", "libx264", "-crf", "16", "-preset", "medium", title])

# Picture: dissolve the shots together, then hard-append the title card
inputs, fc, off = [], [], 0.0
for path, _ in clips:
    inputs += ["-i", path]
prev = "[0:v]"
for k in range(1, len(clips)):
    off += clips[k - 1][1]
    fc.append(f"{prev}[{k}:v]xfade=transition=fade:duration={T}:offset={off:.3f}[x{k}]")
    prev = f"[x{k}]"
inputs += ["-i", title]
fc.append(f"{prev}[{len(clips)}:v]concat=n=2:v=1:a=0[v]")
picture = os.path.join(WORK, "picture.mp4")
run(["ffmpeg", "-v", "error", "-y", *inputs, "-filter_complex", ";".join(fc), "-map", "[v]",
     "-c:v", "libx264", "-crf", "16", "-preset", "medium", "-r", str(FPS), picture])
total = sum(s for _, s in clips) + TITLE_LEN
print(f"picture {total:.1f}s")

# Narration: each phrase cut from the recording and placed against its shot.
# (source start, source end, place at) in seconds
VO = [
    (0.60, 1.80, 3.0),     # My children.
    (2.45, 6.50, 5.2),     # For forty years, I sat in judgment of other men.
    (7.65, 10.40, 11.0),   # Now, it is your turn to judge me.
    (11.60, 15.50, 15.3),  # Zara... you will look for reasons.
    (15.95, 19.55, 20.2),  # Asad... you will look for someone to blame.
    (20.70, 24.85, 24.9),  # And Mahnoor... you will only ask, why.
    (26.25, 30.55, 30.5),  # The house on Mall Road has not been left to any of you.
    (31.65, 33.65, 37.2),  # Her name is Amna.
    (34.72, 38.55, 41.8),  # Karim Baba knows. He has always known.
    (40.03, 42.85, 47.2),  # This house was never mine to give.
    (43.70, 44.64, 51.9),  # It was a debt.
]
fc, labels = [], []
for i, (a, b, at) in enumerate(VO):
    fc.append(f"[0:a]atrim={a}:{b},asetpts=PTS-STARTPTS,afade=t=in:d=0.04,"
              f"afade=t=out:st={b-a-0.08:.2f}:d=0.08,adelay={int(at*1000)}:all=1[p{i}]")
    labels.append(f"[p{i}]")
fc.append("".join(labels) + f"amix=inputs={len(VO)}:normalize=0:duration=longest,"
          "highpass=f=70,acompressor=threshold=-20dB:ratio=3:attack=8:release=160:makeup=3,"
          f"apad=whole_dur={total},asplit=2[vo][key]")
# Score ducks under the voice and fades with the title
fc.append(f"[1:a]atrim=0:{total},volume=0.55,afade=t=in:d=2,afade=t=out:st={total-3}:d=3[mus]")
fc.append("[mus][key]sidechaincompress=threshold=0.03:ratio=6:attack=40:release=700[duck]")
fc.append("[vo][duck]amix=inputs=2:normalize=0:duration=longest,loudnorm=I=-16:TP=-1.5:LRA=11[a]")
out = os.path.join(HERE, "The_House_on_Mall_Road_First_Look.mp4")
run(["ffmpeg", "-v", "error", "-y", "-i", os.path.join(HERE, "audio", "vo_judge.mp3"),
     "-i", os.path.join(HERE, "audio", "score.mp3"), "-i", picture,
     "-filter_complex", ";".join(fc), "-map", "2:v", "-map", "[a]",
     "-c:v", "copy", "-c:a", "aac", "-b:a", "256k", "-ar", "48000", "-t", f"{total}",
     "-movflags", "+faststart", out])
print("done:", out)
