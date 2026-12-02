"""Make the QR code and link for each ad's end card.
Usage: python qr.py <ads.json> <outDir> [joinLink]
Customer ads use the app's own referral format (…AIEC-Elevator-OS.html#r=<code>), so enquiries arrive labelled
"Ref: <code>" in the office. Join ads open the Join door; pass your real "Invite workers" link from
Share the app (it carries your company name and office number) to use it instead of the plain #j=1 link."""
import json, os, sys
import segno

ads_path, out_dir = sys.argv[1:3]
APP = 'https://prashantashwable-cmyk.github.io/UNLIT-GPT-HTML/AIEC-Elevator-OS.html'
join = sys.argv[3] if len(sys.argv) > 3 else APP + '#j=1'
os.makedirs(out_dir, exist_ok=True)
links = {}
for ad in json.load(open(ads_path, encoding='utf-8'))['chapters']:
    link = f"{APP}#r={ad['code']}" if ad['link_kind'] == 'ref' else join
    links[ad['id']] = link
    segno.make(link, error='m').save(os.path.join(out_dir, f"qr_{ad['id']}.png"), scale=12, border=3, dark='#15161c', light='#ffffff')
json.dump(links, open(os.path.join(out_dir, 'links.json'), 'w'), indent=1)
print(json.dumps(links, indent=1))
