"""Search Wikimedia Commons for freely licensed media and print licence details.
usage: python commons.py "<query>" [image|video] [limit]"""
import sys, json, urllib.parse, urllib.request, re
q = sys.argv[1]; kind = sys.argv[2] if len(sys.argv) > 2 else 'image'; lim = sys.argv[3] if len(sys.argv) > 3 else '12'
ft = 'filetype:video' if kind == 'video' else 'filetype:bitmap'
url = 'https://commons.wikimedia.org/w/api.php?' + urllib.parse.urlencode({
    'action': 'query', 'format': 'json', 'generator': 'search', 'gsrsearch': f'{q} {ft}', 'gsrnamespace': 6, 'gsrlimit': lim,
    'prop': 'imageinfo', 'iiprop': 'url|size|mime|extmetadata', 'iiextmetadatafilter': 'LicenseShortName|Artist|DateTimeOriginal|Credit'})
import time, urllib.error
for attempt in range(6):
    try:
        r = json.load(urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'EduVideoMediaFetch/1.0 (licence-checked media lookup for educational video)'}), timeout=30)); break
    except urllib.error.HTTPError as e:
        if e.code != 429 or attempt == 5: print('search failed:', e.code); sys.exit(0)
        time.sleep(6 * (attempt + 1))
for p in sorted(r.get('query', {}).get('pages', {}).values(), key=lambda p: p.get('index', 0)):
    i = p['imageinfo'][0]; m = i.get('extmetadata', {}); s = lambda k: re.sub('<[^>]+>', '', m.get(k, {}).get('value', ''))[:40]
    print(f"{p['title'][5:][:70]} | {i['width']}x{i['height']} {i.get('duration','')} | {s('LicenseShortName')} | {s('Artist')} | {s('DateTimeOriginal')[:12]}\n   {i['url']}")
