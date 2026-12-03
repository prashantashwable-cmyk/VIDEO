"""QR code for each ad's end card. Every ad opens the app's start screen, where the viewer picks Demo mode.
Usage: python qr_fs.py <ads.json> <outDir> [link]
Pass your own short link (for example a branded domain or a link shortener that counts clicks per role)
as [link]; add ?src=<code> yourself if that service supports it. Default: the app address in ads.json."""
import json, os, sys
import segno

ads_path, out_dir = sys.argv[1:3]
ads = json.load(open(ads_path, encoding='utf-8'))
link = sys.argv[3] if len(sys.argv) > 3 else ads['app']
os.makedirs(out_dir, exist_ok=True)
links = {}
for ad in ads['chapters']:
    links[ad['id']] = link
    segno.make(link, error='m').save(os.path.join(out_dir, f"qr_{ad['id']}.png"), scale=14, border=2, dark='#0b3d32', light='#ffffff')
json.dump(links, open(os.path.join(out_dir, 'links.json'), 'w'), indent=1)
print(json.dumps(links, indent=1))
