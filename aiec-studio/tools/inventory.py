"""Build the screen inventory (every screen, per role, grouped into tutorial episodes) from the app maps.
Usage: python3 inventory.py <mapsDir> <out.json>
mapsDir holds <role>/map.json (desktop crawl: label, headings, buttons, text) for admin, surveyor, technician, customer, supplier."""
import json, os, re, sys

maps_dir, out = sys.argv[1:3]
EPISODES = {  # admin sidebar order -> episode, keyed by the first screen of each group
    'admin': [('Overview', 'A1 · Dashboard & project tracking'), ('Lead Inbox', 'A2 · Leads (CRM)'), ('Comm Templates', 'A3 · Customer communication'),
              ('Quotation Specs', 'A4 · Quotations & pricing'), ('Negotiation Bot', 'A5 · Negotiation & closing the deal'),
              ('Payment Schedule', 'A6 · Customer payments & loans'), ('Live Operations', 'A7 · Live field operations & SOS'),
              ('Sales Funnel', 'A8 · Reports & performance'), ('Supplier Directory', 'A9 · Suppliers & purchase orders'),
              ('Delivery Scheduling', 'A10 · Delivery & material receipt'), ('Supplier Payment Queue', 'A11 · Supplier payments & GST'),
              ('Technician Jobs Hub', 'A12 · Installation oversight'), ('Automation Health', 'A13 · Automation, alerts & escalation'),
              ('Company Profile', 'A14 · Company settings, users & security')],
}
SKIP = {'Log Out'}
NAVWORDS = re.compile(r'^(EN|मराठी|हिंदी|हिन्दी|Back to.*|← .*)$')

def describe(m):
    lines = [l.strip() for l in m.get('text', '').split('\n') if l.strip()]
    hs = m.get('hs', [])
    title = next((h for h in hs if len(h) > 6 and not h.isupper()), hs[0] if hs else m['label'])
    desc = next((l for l in lines if len(l) > 45 and re.search(r'[a-z]{3,} [a-z]{3,}', l) and l != title), '')
    btns, seen = [], set()
    for b in m.get('btns', []):
        b = re.sub(r'\s+', ' ', b).strip()
        if not b or NAVWORDS.match(b) or b in seen or len(b) > 48 or b.isdigit(): continue
        seen.add(b); btns.append(b)
    fields = [i for i in m.get('inputs', []) if i and i not in ('checkbox', 'file', 'text', 'select-one', 'date')][:4]
    return {'screen': re.sub(r'\s+', ' ', m['label']).strip(), 'title': title, 'what': desc[:220], 'actions': btns[:6], 'fields': [f[:70] for f in fields]}

inv = {}
for role in ['customer', 'surveyor', 'technician', 'supplier', 'admin']:
    p = os.path.join(maps_dir, role, 'map-all.json' if role == 'admin' else 'map.json')
    ms = [m for m in json.load(open(p)) if 'error' not in m and m['label'] not in SKIP]
    rows = [describe(m) for m in ms]
    if role in EPISODES:
        eps, cur = [], None
        for r in rows:
            for first, name in EPISODES[role]:
                if r['screen'].startswith(first): cur = {'episode': name, 'screens': []}; eps.append(cur)
            cur['screens'].append(r)
        inv[role] = eps
    else:
        inv[role] = [{'episode': role, 'screens': rows}]
# the repository is public: replace the owner's personal name (titled names, "X Y (MD") with a placeholder
NAME = [re.compile(r'\b(Mr|Mrs|Ms)\.?\s+[A-Z][a-z]+(\s+[A-Z][a-z]+){0,2}'), re.compile(r'\b[A-Z][a-z]+ [A-Z][a-z]+(?= \(MD\b)'),
        re.compile(r'(?<=Call with )[A-Z][a-z]+ [A-Z][a-z]+')]
def scrub(x):
    if isinstance(x, str):
        for r in NAME: x = r.sub('[owner name]', x)
        return x
    if isinstance(x, list): return [scrub(v) for v in x]
    if isinstance(x, dict): return {k: scrub(v) for k, v in x.items()}
    return x
inv = scrub(inv)
json.dump(inv, open(out, 'w'), indent=1, ensure_ascii=False)
for role, eps in inv.items(): print(role, [(e['episode'], len(e['screens'])) for e in eps])
