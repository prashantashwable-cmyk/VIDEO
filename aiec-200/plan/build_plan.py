"""Build index.html (the plan page, with every video playable) from the same scripts the videos are made from, plus the finished videos' timings.
Usage: python3 plan/build_plan.py <guide master dir (aiec-guide-chapters.json)> <ads out dir> [date]
Env: WIDE = the detailed 16:9 guide's master dir (aiec-guide-wide-chapters.json, chapters/), default <guide master dir>-wide"""
import datetime, json, os, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
master_dir, ads_dir = sys.argv[1], sys.argv[2]
date = sys.argv[3] if len(sys.argv) > 3 else datetime.date.today().strftime('%d %b %Y')
guide = json.load(open(os.path.join(ROOT, 'script/guide.json'), encoding='utf-8'))
ads = json.load(open(os.path.join(ROOT, 'script/ads.json'), encoding='utf-8'))
times = json.load(open(os.path.join(master_dir, 'aiec-guide-chapters.json')))
wide_dir = os.environ.get('WIDE', master_dir.rstrip('/') + '-wide')
wide = json.load(open(os.path.join(ROOT, 'script/guide-wide.json'), encoding='utf-8'))
wtimes = json.load(open(os.path.join(wide_dir, 'aiec-guide-wide-chapters.json')))
dur = lambda f: float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]))
mmss = lambda t: f'{int(t // 60)}:{int(t % 60):02d}'
SP = os.environ.get('SPEED', '1.5x')            # the page plays and offers these faster copies (tools/speed.py); '' = normal speed
K = float(SP[:-1]) if SP else 1.0
fast = lambda rel: os.path.join(SP, rel[:-4] + f'-{SP}.mp4') if SP else rel   # 'guide/x.mp4' -> '1.5x/guide/x-1.5x.mp4'
start = {c['id']: c['start'] / K for c in times['chapters']}
gmin = round(times['total'] / K / 60)
wmin = round(wtimes['total'] / K / 60)
wstart = {c['id']: c['start'] / K for c in wtimes['chapters']}

ad_rows = []
for a in ads['chapters']:
    f = f"aiec-ad-{a['id']}-{a['code']}.mp4"; p = os.path.join(ROOT, fast('ads/videos/' + f))
    if not os.path.exists(p): p = os.path.join(ads_dir, f)
    L = dur(p) if os.path.exists(p) else 0
    now = a['post_now'].startswith('yes')
    ad_rows.append({**{k: a[k] for k in ('title_en', 'audience', 'cta', 'cta_sub', 'link')}, 'file': f, 'len': f'{L:.0f} s',
                    'post_now': now, 'scenes': [{k: s[k] for k in ('key', 'en', 'narration')} for s in a['scenes']]})

system = [{'v': 'Brand film', 'who': 'Everyone: builders, societies, partners, staff', 'len': ad_rows[0]['len'], 'where': 'WhatsApp Status, Instagram Reels, YouTube Shorts, Facebook', 'status': 'Ready, post now', 'ok': True}]
for r, a in zip(ad_rows[1:], ads['chapters'][1:]):
    system.append({'v': f"Role ad: {r['title_en']}", 'who': a['audience'], 'len': r['len'], 'where': 'WhatsApp Status and groups, Reels, Shorts',
                   'status': 'Ready, post now' if r['post_now'] else 'Ready, hold until sign-up works', 'ok': r['post_now']})
system.append({'v': 'Long guide (full)', 'who': 'New staff, surveyors, partners; anyone who asks how the app works', 'len': f'{gmin} min',
               'where': 'YouTube (chapters in the description), the team WhatsApp group as a link', 'status': 'Ready', 'ok': True})
system.append({'v': 'Guide chapters', 'who': 'One role at a time: send a surveyor only chapters 2–3', 'len': '1–3 min each',
               'where': 'WhatsApp (each file under 16 MB)', 'status': 'Ready', 'ok': True})
system.append({'v': 'Detailed guide, 16:9 (full)', 'who': 'Office staff training, new managers, partners who want every screen explained', 'len': f'{wmin} min',
               'where': 'YouTube (chapters in the description; title, tags, thumbnails and playlist in ads/POSTING.md), a laptop or projector in training', 'status': 'Ready', 'ok': True})
system.append({'v': 'Detailed guide chapters, 16:9', 'who': 'One topic at a time: leads, quotations, communication, analytics', 'len': '1–6 min each',
               'where': 'YouTube playlist, WhatsApp (each file under 16 MB)', 'status': 'Ready', 'ok': True})
system.append({'v': 'Technician and customer guides', 'who': 'Technicians and customers', 'len': '—', 'where': '—',
               'status': 'After modules 13 and 18 are built', 'ok': False})

week = [
    {'day': 'Day 1', 'what': 'Brand film on WhatsApp Status, Instagram Reels and YouTube Shorts. Pin it on Instagram.'},
    {'day': 'Day 2', 'what': 'Customer and builder ad, sent from the business WhatsApp to builders and housing-society contacts, so replies reach your office.'},
    {'day': 'Day 3', 'what': 'Office ad to your own team, with guide chapter 4 (admin overview) as the follow-up.'},
    {'day': 'Day 4', 'what': 'Surveyor ad in local job and community groups. Ask people to reply. Send guide chapters 2–3 to everyone who does.'},
    {'day': 'Day 5', 'what': 'Detailed 16:9 guide on YouTube with the chapter list in the description (YouTube turns it into chapters). Share the link in the team group; send the vertical phone guide chapters on WhatsApp.'},
    {'day': 'Later', 'what': 'Technician and supplier ads, once sign-ups reach your office, meaning SMS sign-in and a backend that stores the forms.'},
]

fix = [
    {'t': 'Nobody can sign in for real yet', 'd': 'The sign-in screen itself says no SMS is sent, because no messaging gateway is connected. Every video therefore points to the demo or to “message us”. Connect an SMS/OTP provider before asking anyone to sign up.'},
    {'t': 'The technician and customer homes show developer notes', 'd': 'They say the module\'s “prompt files are not in this folder”. Replace them with a plain “coming soon” screen before any technician or customer opens the app. The guide does not film them.'},
    {'t': 'That placeholder text is also out of date', 'd': 'It says only screens 001–040 exist, but quotations and communication (to screen 068) are built.'},
    {'t': 'Sign-up forms may not reach you', 'd': 'The technician, supplier and surveyor forms work on screen. Check that a submitted form actually arrives at the office. This is why the technician and supplier ads are on hold.'},
    {'t': 'Demo figures that contradict each other on camera', 'd': 'Surveyor “My leads” shows 6 reported, 1 converted, yet a 100% conversion rate. The admin home says booked revenue is “not known yet”, Revenue shows ₹0, but Cash flow shows ₹27.12L received. A technician shows “504 h on site” (checked in 13 Nov, never checked out). The surveyor and technician chapters do not point at those figures, but chapter 8 (and chapter 10 of the detailed guide) shows the Revenue page’s ₹0 cards right before ₹27.12L on Cash flow, and the detailed guide’s chapter 6 shows the technician’s 504 h. Fix the demo data, then re-record those chapters with one command each (see Update commands).'},
    {'t': 'Demo times follow the viewer\'s clock', 'd': 'Opened at night, the surveyor\'s follow-ups read 5:00 AM and 7:00 AM. Demo records are placed hours before “now”, so even at 10:05 AM the call log lists calls at 2:05 AM and 5:05 AM. The recordings fix the clock at 10:05 AM, 4 Dec 2026, and the guide does not point at those times. Anchor demo times to working hours (9 AM–7 PM).'},
    {'t': 'The demo admin account uses the owner\'s real name and a phone number', 'd': 'The name appears in the WhatsApp console, activity feed and discount requests; the number on Settings. The recorder shows them as “प्रशासक” and a neutral number, but anyone opening the demo sees the real ones. Use a neutral demo name and number.'},
    {'t': 'Customer sign-up opens on an existing account', 'd': '/onboarding/customer goes straight to “you already have an account” for a demo customer, so a fresh customer sign-up cannot be shown.'},
    {'t': 'The “Best match” assignment screen is empty in the demo', 'd': 'सर्वोत्तम जुळणी (/admin/routes) ranks unassigned work by who can best take it, but every demo lead already has an owner, so it only says nothing is waiting to be assigned. It is the one built admin screen the guide leaves out. Add two or three unassigned demo leads and it can be filmed into chapter 5.'},
    {'t': 'Some demo text stays in English in Marathi mode', 'd': 'Follow-up tasks (“Share revised timeline after client asked for delay”), automation entries and checklist notes are stored in English, so they show in English on Marathi screens. The custom report preview lists raw stage keys (captured, site_visit, negotiation) instead of stage names. The guide films them as they are. Translate the demo records, or store them in all three languages.'},
    {'t': 'Eight items in the admin bottom menu', 'd': 'On a phone the labels are tiny. The videos zoom in, but staff will squint.'},
]
decide = [
    {'t': 'A contact number on the end cards', 'd': 'The brand and customer ads say “message us” without a number. They work when posted from the business WhatsApp or Instagram, where a reply reaches you. If they will be forwarded, give me the WhatsApp Business number and I\'ll put it on the end card.'},
    {'t': 'When to release the technician and supplier ads', 'd': 'They are ready. Release them the day sign-ups reach your office.'},
    {'t': 'Paid boost budget', 'd': 'After 7 days, boost the ad with the most replies. Keep the first test small and local (Pune, PCMC).'},
    {'t': 'Hindi versions', 'd': 'The app speaks Hindi too. The same scripts can be re-voiced and re-recorded in Hindi for suppliers outside Maharashtra.'},
]
specs = [
    ['Frame', '1080×1920 vertical, 30 fps, H.264 + AAC', '1080×1920 vertical, 30 fps, app fills the frame', '1920×1080, 30 fps; desktop layout (1280×720 at 1.5×) fills the frame, phone chapters at the left of a caption column'],
    ['Length', 'Each under 60 s (WhatsApp Status limit)', f'{gmin} min full; chapters 1–3 min', f'{wmin} min full; chapters 1–6 min'],
    ['Loudness', '−14 LUFS, music ducked under the voice', 'Voice at natural level, no music', 'Voice at natural level, no music; mono speech'],
    ['Captions', 'Burned in (Hind) + .srt', 'Panel with chapter, key phrase and caption + .srt', 'Lower-third panel over the page (clear of the menu), or a large caption beside the phone + .srt'],
    ['Safe zones', 'Text clear of the top 220, bottom 380 and right 140 px', 'Caption panel moves away from the highlighted item', 'Caption moves to the top when the highlighted item is at the bottom'],
    ['File size', '3–4 MB each', 'Chapters under 16 MB for WhatsApp', 'Chapters under 16 MB; full file under 100 MB'],
    ['Screens', 'Live app, demo mode, clock fixed at 10:05 AM IST', 'Same', 'Same'],
]
commands = '\n'.join([
    'cd aiec-200 && W=/tmp/aiec-work',
    '# 1. voice: one WAV per scene (SYSPIN Marathi female, CC BY 4.0)',
    'python tools/voice.py script/guide.json $W/models/syspin-f mr_female_vits_30hrs.pt $W/voice-guide 0.95',
    '# 2. record the live app, timed to the voice',
    'SEGMENTS=tools/segments-guide.js DURATIONS=$W/voice-guide/durations.json node tools/record.js script/guide.json $W/rec-guide',
    'for g in $W/rec-guide/*/; do python3 tools/frames2clips.py $g $W/clips-guide; done',
    '# 3. cards, caption panels, assembly, chapters',
    'node tools/overlays_full.js script/guide.json $W/layers-guide',
    'python3 tools/assemble_full.py script/guide.json $W/rec-guide $W/clips-guide $W/layers-guide $W/voice-guide $W/out-guide aiec-guide',
    'python3 tools/build_master.py $W/master script/guide.json $W/out-guide',
    '# after an app or demo-data fix, re-record only the affected segments, then repeat step 3',
    '# segments: G0 = ch 0, G1a+G1b = ch 1, G2 = ch 2-3, G4..G9 = ch 4..9, G10a = ch 10',
    'SEGMENTS=tools/segments-guide.js DURATIONS=$W/voice-guide/durations.json node tools/record.js script/guide.json $W/rec-guide G2 G4 G8',
    'for g in G2 G4 G8; do python3 tools/frames2clips.py $W/rec-guide/$g $W/clips-guide; done',
    '# detailed 16:9 guide: each segment records in its own view (desk or phone)',
    'python tools/voice.py script/guide-wide.json $W/models/syspin-f mr_female_vits_30hrs.pt $W/voice-wide 0.95',
    'SEGMENTS=tools/segments-wide.js DURATIONS=$W/voice-wide/durations.json node tools/record.js script/guide-wide.json $W/rec-wide',
    'for g in $W/rec-wide/*/; do python3 tools/frames2clips.py $g $W/clips-wide; done',
    'node tools/overlays_wide.js script/guide-wide.json $W/layers-wide',
    'python3 tools/assemble_wide.py script/guide-wide.json $W/rec-wide $W/clips-wide $W/layers-wide $W/voice-wide $W/out-wide aiec-guide-wide',
    'PREFIX=aiec-guide-wide python3 tools/build_master.py $W/master-wide script/guide-wide.json $W/out-wide',
    '# ads: same steps with script/ads.json and tools/segments-ads.js, then assemble_ads.py (see README)',
])

chdir = os.path.join(master_dir, 'chapters')
full = os.path.join(ROOT, fast('guide/aiec-guide-full.mp4'))
full_mb = round(os.path.getsize(full) / 1e6) if os.path.exists(full) else 0
def chlen(num):
    p = os.path.join(ROOT, fast(f'guide/chapters/aiec-guide-ch{num:02d}.mp4'))
    return mmss(dur(p)) if os.path.exists(p) else ''
wch = os.path.join(wide_dir, 'chapters')
def wlen(num):
    p = os.path.join(ROOT, fast(f'guide-wide/chapters/aiec-guide-wide-ch{num:02d}.mp4'))
    return mmss(dur(p)) if os.path.exists(p) else ''
wfull = os.path.join(ROOT, fast('guide-wide/aiec-guide-wide-full.mp4'))
wide_mb = round(os.path.getsize(wfull) / 1e6) if os.path.exists(wfull) else 0
CAP = 32 * 2**20
def item(rel, label, group):
    f = os.path.join(ROOT, fast(rel)); o = os.path.join(ROOT, rel)
    if not os.path.exists(f): return None
    srt = fast(rel)[:-4] + '.srt'
    return {'g': group, 'label': label, 'file': fast(rel), 'normal': rel, 'len': mmss(dur(f)), 'mb': round(os.path.getsize(f) / 1e6, 1),
            'nmb': round(os.path.getsize(o) / 1e6, 1) if os.path.exists(o) else 0, 'srt': srt if os.path.exists(os.path.join(ROOT, srt)) else '',
            'web': os.path.getsize(f) < CAP, 'nweb': bool(os.environ.get('NORMAL_ON_PAGE')) and os.path.exists(o) and 'full' not in rel}   # a page version holds 256 MB in all: normal speed stays in the repository
downloads = [item('guide-wide/aiec-guide-wide-full.mp4', f'Detailed 16:9 guide, full ({wmin} min)', 'Detailed 16:9 guide')]
downloads += [item(f"guide-wide/chapters/aiec-guide-wide-ch{c['num']:02d}.mp4", f"भाग {c['num']}: {c['title']}", 'Detailed 16:9 guide') for c in wide['chapters']]
downloads += [item('guide/aiec-guide-full.mp4', f'Phone guide, full ({gmin} min)', 'Phone guide (vertical)')]
downloads += [item(f"guide/chapters/aiec-guide-ch{c['num']:02d}.mp4", f"भाग {c['num']}: {c['title']}", 'Phone guide (vertical)') for c in guide['chapters']]
downloads += [item('ads/videos/' + r['file'], r['title_en'], 'Ads (vertical)') for r in ad_rows]
downloads = [d for d in downloads if d]
data = {'downloads': downloads, 'speed': SP, 'system': system, 'week': week, 'fix': fix, 'decide': decide, 'specs': specs, 'ads': ad_rows,
        'guide': [{'num': c['num'], 'title': c['title'], 'title_en': c['title_en'], 'time': mmss(start.get(c['id'], 0)), 'video': f"aiec-guide-ch{c['num']:02d}", 'len': chlen(c['num']),
                   'scenes': [{k: s[k] for k in ('key', 'en', 'narration')} for s in c['scenes']]} for c in guide['chapters']],
        'wide': [{'num': c['num'], 'title': c['title'], 'title_en': c['title_en'], 'view': c['view'], 'time': mmss(wstart.get(c['id'], 0)),
                  'video': f"aiec-guide-wide-ch{c['num']:02d}", 'len': wlen(c['num']),
                  'scenes': [{k: s[k] for k in ('key', 'en', 'narration')} for s in c['scenes']]} for c in wide['chapters']]}
esc = lambda s: s.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')
html = open(os.path.join(HERE, 'template.html'), encoding='utf-8').read()
html = (html.replace('__DATA__', json.dumps(data, ensure_ascii=False).replace('</', '<\\/'))
            .replace('__GUIDE_MIN__', str(gmin)).replace('__CHAPTERS__', str(len(guide['chapters'])))
            .replace('__DATE__', date).replace('__COMMANDS__', esc(commands))
            .replace('__FULL_MB__', str(full_mb)).replace('__WIDE_MIN__', str(wmin)).replace('__WIDE_CHAPTERS__', str(len(wide['chapters'])))
            .replace('__WIDE_MB__', str(wide_mb)).replace('__WIDE_SCENES__', str(sum(len(c['scenes']) for c in wide['chapters']))).replace('__VBASE__', os.environ.get('VBASE', '')).replace('__SPEED__', SP or '1x'))
out = os.environ.get('PLAN_OUT', os.path.join(ROOT, 'index.html'))
open(out, 'w', encoding='utf-8').write(html)
print(os.path.basename(out), 'written:', len(html) // 1024, 'KB')
