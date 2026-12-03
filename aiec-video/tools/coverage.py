"""Coverage audit: what in the app the videos actually teach.
Usage: python3 coverage.py <inventory.json> <app.html> <outDir> <script.json|segments.js|walk.json> ...
Inventory = every role's bottom-menu tabs and "Me" page items (collected from the live app in Practice mode).
Task types = every tk_* task title in the app's Marathi strings. An item counts as covered when its Marathi label
appears in a video's narration, key phrase, or recorded actions. Writes coverage.json and coverage.md."""
import json, os, re, sys

inv_path, app_path, out_dir, *sources = sys.argv[1:]
os.makedirs(out_dir, exist_ok=True)
inv = json.load(open(inv_path, encoding='utf-8'))
app = open(app_path, encoding='utf-8').read()

corpus = ''
for src in sources:
    txt = open(src, encoding='utf-8').read()
    if src.endswith('.json'):
        d = json.loads(txt)
        if 'tasks' in d:   # a task-walker log: what was done in the app, step by step (titles, on-screen text, buttons pressed)
            for t in d['tasks']:
                corpus += ' ' + t.get('title', '')
                for s in t['steps']: corpus += ' ' + s.get('text', '') + ' ' + ' '.join(a.split(':', 1)[-1] for a in s.get('actions', []))
            continue
        for ch in d['chapters']:
            for s in ch['scenes']: corpus += ' ' + s.get('narration', '') + ' ' + s.get('key', '')
    else:
        corpus += ' ' + txt
norm = lambda s: re.sub(r'\s+', ' ', re.sub(r'[^ऀ-ॿA-Za-z0-9 /()]', ' ', s)).strip()
corpus_n = norm(corpus)

def label(raw):
    t = norm(raw)
    t = re.sub(r'\b\d+\b', ' ', t).strip()
    words = t.split()
    return ' '.join(words[:3]) if words else ''

def covered(raw):
    l = label(raw)
    if len(l) < 2: return None
    return l in corpus_n or (len(l.split()) > 1 and ' '.join(l.split()[:2]) in corpus_n)

SKIP = re.compile(r'लॉग आउट|उघडण्यासाठी|सराव बंद|सराव डेटा|PRASHANT|^\W*MR ')
report = {'roles': {}, 'tasks': {}}
for role, d in inv.items():
    items = []
    for kind in ('nav', 'me'):
        for raw in d[kind]:
            if SKIP.search(raw) or not label(raw): continue
            c = covered(raw)
            if c is None: continue
            items.append({'kind': kind, 'label': label(raw), 'raw': raw, 'covered': bool(c)})
    report['roles'][role] = items

for k, en, hi, mr in re.findall(r"\n\s*(tk_[a-z0-9_]+):\s*\[\s*'((?:[^'\\]|\\.)*)'\s*,\s*'((?:[^'\\]|\\.)*)'\s*,\s*'((?:[^'\\]|\\.)*)'", app):
    if '{' in mr: mr = re.sub(r'\{[^}]*\}', '', mr)
    report['tasks'][k] = {'en': en, 'mr': mr.strip(), 'covered': bool(covered(mr))}

json.dump(report, open(os.path.join(out_dir, 'coverage.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
lines = ['# Coverage audit — what the videos teach', '']
tot = cov = 0
for role, items in report['roles'].items():
    c = sum(i['covered'] for i in items); tot += len(items); cov += c
    lines.append(f"## {role}: {c}/{len(items)} screens and menu items covered")
    miss = [i['label'] for i in items if not i['covered']]
    if miss: lines.append('Not yet covered: ' + ', '.join(miss))
    lines.append('')
tasks = report['tasks']; tc = sum(t['covered'] for t in tasks.values())
lines.insert(2, f"**Screens and menu items:** {cov}/{tot} covered · **Task types:** {tc}/{len(tasks)} covered")
lines.insert(3, '')
lines += ['## Task types not yet covered', '', '| Task (English) | Marathi |', '|---|---|']
lines += [f"| {t['en']} | {t['mr']} |" for t in tasks.values() if not t['covered']]
open(os.path.join(out_dir, 'coverage.md'), 'w', encoding='utf-8').write('\n'.join(lines) + '\n')
print(f'screens/menu items {cov}/{tot}, task types {tc}/{len(tasks)}')
