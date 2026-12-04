"""Turn task-walker logs into narrated scripts (same format as the training scripts).
Usage: python3 walk2script.py <walk.json> <role title (Marathi)> <role id> <out.json> [role in English]
One video per role: each task becomes a chapter, each step a scene. Narration = the app's own on-screen instruction
for that step + what was done on it (photo, location, option chosen, save). Latin names are spoken in Marathi where
known, otherwise left to the screen; project codes are not read out."""
import json, os, re, sys

walk_path, role_title, role_id, out_path = sys.argv[1:5]
role_en = sys.argv[5] if len(sys.argv) > 5 else ''
walk = json.load(open(walk_path, encoding='utf-8'))

NAMES = {'Mrs. Kale': 'मिसेस काळे', 'Ganesh Kale': 'गणेश काळे', 'Raju Pawar': 'राजू पवार', 'Vijay Shinde': 'विजय शिंदे',
         'Mahesh Shinde': 'महेश शिंदे', 'Priya Kulkarni': 'प्रिया कुलकर्णी', 'Meena Joshi': 'मीना जोशी', 'Sunita Patil': 'सुनीता पाटील',
         'Ramesh Jadhav': 'रमेश जाधव', 'Sachin More': 'सचिन मोरे', 'Sunil Gaikwad': 'सुनील गायकवाड', 'Kaveri Lift Supply': 'कावेरी लिफ्ट सप्लाय',
         'Om Elevator Services': 'ओम एलिव्हेटर सर्व्हिसेस', 'Shree Lift Works': 'श्री लिफ्ट वर्क्स', 'HEAD QUARTER': 'हेड क्वार्टर'}
# practice customers are named "Mr. Pawar": the honorific and a known surname are spoken; an unknown one becomes "ग्राहक"
HON = {'Mr': 'मिस्टर', 'Mrs': 'मिसेस', 'Ms': 'मिस'}
SURN = {'Pawar': 'पवार', 'Kale': 'काळे', 'Patil': 'पाटील', 'Joshi': 'जोशी', 'Deshmukh': 'देशमुख', 'Kulkarni': 'कुलकर्णी', 'Shinde': 'शिंदे',
        'Jadhav': 'जाधव', 'More': 'मोरे', 'Gaikwad': 'गायकवाड', 'Sharma': 'शर्मा', 'Mehta': 'मेहता'}
PLACES = {'Near Swargate bus stand, Pune येथील': 'पुण्यात स्वारगेट बस स्टँडजवळच्या', 'Near Swargate bus stand, Pune': 'पुण्यात स्वारगेट बस स्टँडजवळ', 'AIEC (Practice)': 'AIEC'}
# a price-table's column headings read out as sentences say nothing: the instruction around them stays
NOISE = re.compile(r'मार्जिन (म्हणजे )?\(|नमुना आकडे|सवलत (म्हणजे )?यादी किमतीवर|सवलतीचे टप्पे|प्रस्तावित — मंजूर नाही')
PRICE_LABEL = re.compile(r'^(एकूण|यादी किंमत|करापूर्वी किंमत)$')
KEEP = {'mm', 'IS', 'AIEC', 'QC', 'PIN', 'UPI', 'UTR', 'GST', 'AMC', 'SOS', 'QR', 'OTP', 'GPS', 'EMI', 'CSV', 'WhatsApp'}

MONTHS = {'जाने': 'जानेवारी', 'फेब्रु': 'फेब्रुवारी', 'एप्रि': 'एप्रिल', 'ऑग': 'ऑगस्ट', 'सप्टें': 'सप्टेंबर', 'ऑक्टो': 'ऑक्टोबर',
          'नोव्हें': 'नोव्हेंबर', 'डिसें': 'डिसेंबर'}   # the app writes dates short ("4 डिसें, 2026"); the voice reads them in full
def speakable(t):
    t = t.replace('(mm)', '')                                             # "मिलिमीटर (mm)": say the unit once
    t = re.sub(r'(?<![ऀ-ॿ])मी\s*→\s*', 'मी टॅबमध्ये ', t)                  # "मी → प्रशिक्षण" is a menu path (the Me tab), not a range
    t = re.sub(r'🔊\s*दाबा', 'स्पीकर बटण दाबा', t)                       # the icon is the instruction
    t = re.sub(r'🎤\s*(ने|दाबा)', lambda m: 'माइकने' if m.group(1) == 'ने' else 'माइक बटण दाबा', t)
    t = re.sub(r'(?<=\S)\s*→\s*(?=\S)', ' ते ', t)                      # "तळमजला → मजला 1" -> "तळमजला ते मजला 1"
    t = re.sub(r'(\d+)\s+(' + '|'.join(MONTHS) + r')\.?,?\s+(\d{4})', lambda m: f'{m.group(1)} {MONTHS[m.group(2)]} {m.group(3)}', t)
    for en, mr in list(NAMES.items()) + list(PLACES.items()): t = t.replace(en, mr)
    t = re.sub(r'\b(Mr|Mrs|Ms)\.\s*([A-Z][a-z]+)\b', lambda m: HON[m.group(1)] + ' ' + SURN[m.group(2)] if m.group(2) in SURN else 'ग्राहक', t)
    # a project code inside a sentence ("AIEC-P010 मध्ये जतन झाला") becomes "this project" in the right case, so the
    # sentence still reads; a code on its own is left to the screen
    code = r'\b(?:AIEC-P\d+|[A-Z]{2,}(?:-[A-Z0-9]+){2,})\b\s*'
    t = re.sub(code + r'(मध्ये|साठी|ला|चा|ची|चे|च्या|वर)(?![ऀ-ॿ])', lambda m: {'मध्ये': 'या प्रकल्पात', 'वर': 'या प्रकल्पावर'}.get(m.group(1), 'या प्रकल्पा' + m.group(1)), t)
    t = re.sub(r'\b[A-Z]{2,}(?:-[A-Z0-9]+){2,}\b', '', t)                 # document codes ("DWG-AIEC-P005-R1") too
    t = re.sub(r'(\d)\s*मी\.(?=\s|$)', r'\1 मीटर', t)                        # "12531 मी." is metres, not "मी" (I)
    t = re.sub(r'\bAIEC-P\d+\b', '', t)                                   # project codes stay on screen only
    t = re.sub(r'\b(Mr|Mrs|Ms)\.\s*[A-Z][a-z]+\b', '', t)                 # other customer names: on screen only
    t = re.sub(r'[A-Za-z][A-Za-z.]*', lambda m: m.group(0) if m.group(0).rstrip('.') in KEEP else '', t)
    t = re.sub(r'(?<=[ऀ-ॿ])\s*\+\s*(?=[ऀ-ॿ])', ' आणि ', t)                  # "टोकन + साहित्य"
    W_ = r'[0-9A-Za-zऀ-ॿ]'   # between words only: "🔢 = …" is an icon's legend, said without the sign
    t = re.sub(rf'(?<={W_})\s*\+\s*(?={W_})', ' अधिक ', t); t = re.sub(rf'(?<={W_})\s*=\s*(?={W_})', ' म्हणजे ', t)   # "तळमजला + 3 मजले = 4 थांबे"
    t = re.sub(r'[^ऀ-ॿA-Za-z0-9₹%,.!?;:()\-–—/ ]', ' ', t)      # emojis and symbols out
    t = re.sub(r'\(\s*[/,.\-]*\s*\)', '', t)                               # "()" left where English was removed
    t = re.sub(r'\s+([,.!?])', r'\1', re.sub(r'\s+', ' ', t)).strip(' ,;:-–—')
    t = re.sub(r'([.!?])(\s*[.!?])+', r'\1', t)                         # "झाले!." -> "झाले!"
    t = re.sub(r'[:;,]\s*([.!?])', r'\1', t)                              # "ड्रॉइंग: ." left by a removed code
    t = re.sub(r'^[.!?,\s]+', '', t)
    seen, out = set(), []   # a screen that shows its instruction twice (spoken line + heading) is read once
    for sen in re.split(r'(?<=[.!?])\s+', t):
        k = sen.strip(' .!?')
        if k and NOISE.search(k): continue
        if k and k in seen and not re.match(r'^[₹\d]', k): continue   # an amount shown twice (total and "so far") is still read
        seen.add(k); out.append(sen)
    # a price label whose amount is not on the line after it (the recording kept it under another label) is not read alone
    if len(out) > 1: out = [x for i, x in enumerate(out) if not (PRICE_LABEL.match(x.strip(' .!?')) and not (i + 1 < len(out) and re.match(r'^[₹\d]', out[i + 1])))]
    return ' '.join(out)

def action_words(acts):
    out = []
    for a in acts:
        if a == 'count': out.append('अधिक चिन्ह दाबून संख्या लिहा.')
        elif a == 'answers': out.append('प्रत्येक प्रश्नाचे उत्तर निवडा.')
        elif a == 'signpad': out.append('येथे सही करा दाबा, चौकटीत बोटाने सही करा, आणि झाले दाबा.')
        elif a == 'photo': out.append('फोटो घ्या दाबा, फोटो काढा, आणि हा फोटो वापरा दाबा.')
        elif a == 'gps': out.append('माझे ठिकाण घ्या दाबा.')
        elif a == 'fill': out.append('माहिती भरा.')
        elif a == 'renew': out.append('नवीन परवान्यावरची वैध तारीख निवडा, आणि जतन करा.')
        elif a.startswith('choose:'):
            c = speakable(a[7:])
            if c and len(c) < 60: out.append(f'{c}, हे निवडा.')
        elif a.startswith('open:'):
            c = speakable(re.sub(r'^\W*\d+\.\s*', '', a[5:]))
            out.append(f'{c}, ही आत्ताची पायरी उघडा. पूर्ण झालेल्या पायऱ्यांवर हिरवी खूण असते, पुढच्या पायऱ्या कुलूपबंद असतात.' if c else 'आत्ताची पायरी उघडा.')
        elif a.startswith('preset:'):
            c = speakable(a[7:])
            if c and len(c) < 70: out.append(f'ॲपने आधीच {c} निवडले आहे. बरोबर असेल तर तसेच ठेवा.')
        elif a == 'signdone': out.append('तुमची सही जतन झाली. आता तिन्ही सह्यांवर हिरवी खूण आहे, आणि हस्तांतरण पूर्ण झाले.')
        elif a.startswith('sign:'):
            c = speakable(a[5:]); out.append(f'{c} दाबा. इतरांच्या सह्या झाल्या आहेत; आता तुमची सही बाकी आहे.' if c else 'तुमच्या सहीचे बटण दाबा.')
        elif a == 'stagedone': out.append('ही पायरी पूर्ण झाली, तिला हिरवी खूण आली. पुढची पायरी आता उघडली आहे. प्रत्येक पायरी अशीच: फोटो, टीप आणि निरीक्षकाचे मुद्दे.')
        elif a == 'tickall': out.append('प्रत्येक वस्तूवर टिक करा.')
        elif a == 'yesall': out.append('प्रत्येक तपासणीला होय किंवा नाही असे उत्तर द्या.')
        elif a.startswith('confirm:'):
            c = speakable(a[8:]); out.append(f'ॲप पुन्हा विचारते. {c} दाबा.' if c else 'ॲप पुन्हा विचारते; होय दाबा.')
        elif a.startswith('finish:'):
            c = speakable(a[7:]); out.append(f'शेवटी {c} दाबा.' if c else 'शेवटी जतन करा.')
    return ' '.join(out)

chapters, markers = [], []
tasks = [t for t in walk['tasks'] if t['steps'] and t.get('result') != 'stuck']   # a task that never finished teaches nothing
if os.environ.get('WHO'):   # a relay recording holds several people's tasks: keep this person's only
    tasks = [t for t in tasks if t.get('who') in os.environ['WHO'].split('|')]   # WHO="A|B": one role, two people
if os.environ.get('TASKS'):   # TASKS="5:10": one part of a role's tasks (a long list is cut into WhatsApp-sized videos)
    a, b = (os.environ['TASKS'].split(':') + [''])[:2]; tasks = tasks[int(a or 0):int(b) if b else None]
for ti, task in enumerate(tasks, 1):
    title = speakable(task['title'].replace('←', '')) or f'काम {ti}'
    scenes = []
    for si, st in enumerate(task['steps'], 1):
        text = speakable(st['text'])
        if 'outcome' in st['actions']:
            narr = text
        else:
            lead = f"पायरी {st['n'][0]}." if st.get('n') else ''
            narr = ' '.join(x for x in [lead, text, action_words(st['actions'])] if x)
            if st.get('n') and st['n'][0] < st['n'][1]: narr += ' मग पुढे दाबा.'
        narr = re.sub(r'\s+', ' ', narr).strip()
        if len(narr) < 6: narr = 'या पायरीवर स्क्रीन सांगेल ते करा.'
        scenes.append({'id': f'{role_id}t{ti}s{si}', 'key': title[:48], 'narration': narr, 'k': st['key']})
        if 't0' in st:  # recorded walk: each step runs until the next step starts (the tap on "next" stays in this step)
            nxt = task['steps'][si]['t0'] if si < len(task['steps']) else st.get('t1', st['t0'] + 3) + 1.0
            markers.append({'id': f'{role_id}t{ti}s{si}', 'start': st['t0'], 'end': nxt})
    chapters.append({'id': f'{role_id}t{ti}', 'num': ti, 'title': title, 'title_en': role_en, 'scenes': scenes})
json.dump({'title': f'{role_title} — ' + os.environ.get('PART_TITLE', 'माझी कामे, पायरी-पायरीने'), 'language': 'mr', 'unit': ['काम', 'Task'],
           'subtitle_en': 'Every task, step by step · Marathi', 'chapters': chapters},
          open(out_path, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
wdir = os.path.dirname(walk_path)
if markers and os.path.exists(os.path.join(wdir, 'frames.json')):
    json.dump(markers, open(os.path.join(wdir, 'markers.json'), 'w'), indent=1)
    if not os.path.exists(os.path.join(wdir, 'focus.json')): json.dump([], open(os.path.join(wdir, 'focus.json'), 'w'))
print(f'{out_path}: {len(chapters)} tasks, {sum(len(c["scenes"]) for c in chapters)} steps')
