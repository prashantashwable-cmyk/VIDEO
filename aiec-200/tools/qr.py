"""QR code for each ad's end card, pointing at the screen the ad asks people to open.
Usage: python3 qr.py <ads.json> <outDir> [appUrl]
Ads whose link is "/" ask people to message you instead, so they get no QR."""
import json, os, sys
import segno

ads_path, out_dir = sys.argv[1:3]
APP = (sys.argv[3] if len(sys.argv) > 3 else 'https://aiec-200-screen-build.vercel.app').rstrip('/')
os.makedirs(out_dir, exist_ok=True)
links = {}
for ad in json.load(open(ads_path, encoding='utf-8'))['chapters']:
    if ad['link'] == '/': continue
    links[ad['id']] = APP + ad['link']
    segno.make(links[ad['id']], error='m').save(os.path.join(out_dir, f"qr_{ad['id']}.png"), scale=12, border=3, dark='#0E4B3D', light='#ffffff')
json.dump(links, open(os.path.join(out_dir, 'links.json'), 'w'), indent=1)
print(json.dumps(links, indent=1))
