"""Build upload packages (video, thumbnail/cover, subtitles, Word instructions) as zip files in out/packages/."""
import json, os, shutil, subprocess, zipfile
from docx import Document
from docx.shared import Pt
OUT = 'out/packages'; os.makedirs(OUT, exist_ok=True)
FOOT = "Coin & Compass: how money shapes the map. New explainer every week.\nEducational content, not financial advice. Map data: Natural Earth. Narration uses a synthetic voice; the script, drawings, maps and music are original."
def tl(ep): t = open(f'episodes/{ep}/timeline.js').read(); return json.loads(t[t.index('{'):t.rindex('}') + 1])
def chapters(ep, first, last):
    T = tl(ep); f = lambda x: '%d:%02d' % (x // 60, x % 60)
    ch = [(0, first)] + [(s['start'], s['p']['t']) for s in T['shots'] if s['scene'] == 'title'] + [(T['shots'][-1]['start'], last)]
    return '\n'.join(f'{f(a)} {b}' for a, b in ch)
def doc(path, heading, files, fields, steps, after):
    d = Document(); d.styles['Normal'].font.name = 'Calibri'; d.styles['Normal'].font.size = Pt(11)
    d.add_heading(heading, 0)
    d.add_heading('Files in this package', 1)
    for name, what in files: d.add_paragraph(f'{name}: {what}', style='List Bullet')
    d.add_heading('Text to copy and paste', 1)
    for label, text in fields:
        d.add_heading(label, 2); p = d.add_paragraph(); r = p.add_run(text); r.font.name = 'Consolas'; r.font.size = Pt(10)
    d.add_heading('Upload steps', 1)
    for s in steps: d.add_paragraph(s, style='List Number')
    d.add_heading('After it is published', 1)
    for s in after: d.add_paragraph(s, style='List Bullet')
    d.save(path)
def build(pkg, video, ep, extra, heading, fields, steps, after, cover_at=None):
    w = f'{OUT}/{pkg}'; shutil.rmtree(w, ignore_errors=True); os.makedirs(w)
    vname = pkg + '.mp4'; shutil.copy(video, f'{w}/{vname}'); shutil.copy(f'episodes/{ep}/captions.srt', f'{w}/subtitles.srt')
    files = [(vname, 'the video to upload'), ('subtitles.srt', 'English subtitles with timing')]
    for src, name, what in extra: shutil.copy(src, f'{w}/{name}'); files.append((name, what))
    if cover_at is not None:
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-ss', str(cover_at), '-i', video, '-frames:v', '1', '-q:v', '2', f'{w}/cover.jpg'], check=True); files.append(('cover.jpg', 'a still from the Short, for reference or sharing'))
    files.append(('Upload-Instructions.docx', 'this document'))
    doc(f'{w}/Upload-Instructions.docx', heading, files, fields, steps, after)
    z = f'{OUT}/{pkg}.zip'
    with zipfile.ZipFile(z, 'w', zipfile.ZIP_STORED) as zf:
        for f in sorted(os.listdir(w)): zf.write(f'{w}/{f}', f'{pkg}/{f}')
    shutil.rmtree(w); print(z, round(os.path.getsize(z) / 1e6, 1), 'MB')
LONG_STEPS = ['Open studio.youtube.com on a computer. Click Create, then Upload videos, and choose the .mp4 file.',
 'Details: paste the Title and the Description from this document (delete any default text in the description box first).',
 'Thumbnail: click Upload file and choose thumbnail.jpg. This needs a phone-verified channel.',
 'Playlists: tick the playlist named in this document. Audience: "No, it\'s not made for kids".',
 'Click Show more. Paid promotion: No. AI use: No. Paste the Tags. Language: English. Category: Education. Leave the rest unchanged.',
 'Click Next. On Video elements choose Add subtitles, Upload file, With timing, and pick subtitles.srt. Click Done.',
 'End screen: click Add, choose the "1 video, 1 subscribe" layout, and set the video element to "Best for viewer". Save.',
 'Click Next to Checks and wait for it to finish with no issues.',
 'Click Next to Visibility. Choose Public (or Schedule a date and time), then Publish.']
SHORT_STEPS = ['Open studio.youtube.com. Click Create, then Upload videos, and choose the .mp4 file. It is vertical and under one minute, so YouTube publishes it as a Short automatically.',
 'Details: paste the Title and the Description from this document.',
 'In the description, replace PASTE-LINK-HERE with the link to the full video.',
 'Audience: "No, it\'s not made for kids". Click Show more. Paid promotion: No. AI use: No. Paste the Tags. Language: English. Category: Education.',
 'Related video: in Show more, find "Related video", click Edit and select the full long video. This adds a link from the Short to the long video.',
 'Click Next. On Video elements choose Add subtitles, Upload file, With timing, and pick subtitles.srt.',
 'Click Next to Checks, then Next to Visibility. Choose Public, then Publish.',
 'Post this Short two or three days after the long video, not on the same day.']
AFTER_LONG = ['Post the pinned comment from this document and pin it.', 'Add the video to its playlist if you skipped that step.', 'After 7 days, take screenshots of Analytics for this video: click-through rate, average view duration and traffic sources.']
AFTER_SHORT = ['Reply to the first comments within a day; early replies help a Short spread.', 'After 7 days, note the views and the "viewed vs swiped away" percentage in Analytics.']
def short(pkg, ep, title, desc, tags, full, link='PASTE-LINK-HERE'):
    build(pkg, f'out/{ep}.mp4', ep, [], f'Short: {title}', [('Title', title), ('Description', desc + f'\n\nFull video: {link}\n\n{FOOT}'), ('Tags', tags), ('Related video to select', full)], SHORT_STEPS, AFTER_SHORT, cover_at=8)
short('singapore-short-1-the-strait', 's101-singapore-strait', 'A Quarter of World Trade Squeezes Through This Gap #shorts', 'Why a tiny island with no oil and almost no farmland became richer than the United States: it sits at the exit of the Strait of Malacca.', 'singapore, strait of malacca, why is singapore rich, geography explained, map animation, economics explained', 'Why Is Singapore So Rich? (It Has No Oil and No Land)', 'https://youtu.be/qG683DPlPnk')
short('singapore-short-2-getting-bigger', 's102-singapore-bigger', 'This Country Keeps Getting Bigger (Without Invading Anyone) #shorts', 'Singapore has added about a quarter to its land area since the 1960s by filling in the sea, and it recycles wastewater into drinking water.', 'singapore, land reclamation, changi airport, newater, geography explained, map animation', 'Why Is Singapore So Rich? (It Has No Oil and No Land)', 'https://youtu.be/qG683DPlPnk')
short('dubai-short-1-burj-khalifa', 's201-dubai-burj', 'Why Is It Called Burj Khalifa and Not Burj Dubai? #shorts', "The world's tallest building was meant to be called Burj Dubai. Then came the 2009 debt crisis and a $10 billion bailout from Abu Dhabi.", 'burj khalifa, dubai, abu dhabi, dubai debt crisis, why is dubai rich, map animation', 'Why Is Dubai So Rich? (Oil Is Only 1%)')
short('dubai-short-2-emirates', 's202-dubai-emirates', 'Emirates Started With Two Rented Planes #shorts', 'In 1985 Emirates began with about $10 million and two aircraft leased from Pakistan International Airlines. Its first flight went from Dubai to Karachi.', 'emirates airline, dubai, pia, karachi, aviation history, why is dubai rich, map animation', 'Why Is Dubai So Rich? (Oil Is Only 1%)')
desc = f"""Seventy years ago Dubai was a small trading town on a creek. Today it has the world's tallest building and its busiest international airport, and oil is only about 1% of its economy. This video uses maps to explain where the money came from: a borrowed dredging project, a port in the empty desert, free zones, an airline started with two rented planes, and the 2009 debt crisis that nearly sank it.

Chapters
{chapters('w004-dubai', 'A town on a creek', 'So where did the money come from?')}

Sources
- Oil's share of Dubai's economy: statements by Dubai's Economic Development Committee; IMF discussion papers
- Emirates' founding, PIA lease and first flight: Emirates company history; The National; Gulf News
- Jebel Ali port and free zone: DP World and JAFZA histories
- 2009 debt standstill and Abu Dhabi support: contemporary reporting by Reuters and the Financial Times
- Map data: Natural Earth (public domain)

This video is educational. It simplifies a long history and is not financial or investment advice. The "two thirds of the world within eight hours" figure is a widely repeated estimate. {FOOT.splitlines()[1]}

{FOOT.splitlines()[0]}"""
build('dubai-long-video', 'out/why-is-dubai-so-rich.mp4', 'w004-dubai', [('brand/thumbnail-why-is-dubai-so-rich.jpg', 'thumbnail.jpg', 'the thumbnail, 1280 x 720')], 'Long video: Why Is Dubai So Rich?',
 [('Title', 'Why Is Dubai So Rich? (Oil Is Only 1%)'), ('Other titles to test later', 'How Dubai Got Rich Without Much Oil\nDubai Built a Port in the Empty Desert. Then This Happened.'), ('Description', desc),
  ('Tags', 'why is dubai so rich, dubai economy explained, dubai history, jebel ali, emirates airline history, burj khalifa, dubai debt crisis 2009, economics explained, map animation, geography explained'),
  ('Playlist', 'Why is this country rich?'), ('Pinned comment', 'Next up is Switzerland: no coast, no ports, no oil, and richer than both Dubai and Singapore. What should come after that?')], LONG_STEPS, AFTER_LONG)
