"""Build aiec-studio/plan/plan.html from plan_template.html + inventory.json + script/ads.json.
Usage: python3 build_plan.py   (run from anywhere)
The repository is public: the plan names app problems in general terms only (no working codes or steps)."""
import html, json, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P = lambda *a: os.path.join(ROOT, *a)
inv = json.load(open(P('plan', 'inventory.json'), encoding='utf-8'))
ads = json.load(open(P('script', 'ads.json'), encoding='utf-8'))
tpl = open(P('plan', 'plan_template.html'), encoding='utf-8').read()
e = lambda s: html.escape(str(s), quote=False)
SEC_PER_SCREEN = 25

DEV = re.compile(r'SIMULAT|PROMPT \d|Prompt \d|अनुकरण|Sandbox|sync conflict', re.I)
PERSON = re.compile(r'\b(Mr|Mrs|Ms)\.?\s+[A-Z][a-z]+(\s+[A-Z][a-z]+){0,2}')
EMOJI = re.compile(r'[\U0001F000-\U0001FAFF☀-➿️‍]+')


def clean(s):
    s = PERSON.sub('[owner name]', s)
    s = re.sub(r'\b[A-Z][a-z]+ [A-Z][a-z]+ \(MD\b', 'Owner (MD', s)
    s = re.sub(r'\b(Call with|Calls? to) [A-Z][a-z]+ [A-Z][a-z]+', r'\1 [owner name]', s)
    return EMOJI.sub('', s).strip(' "“”')


def field(f):
    if f.startswith('select-one'):
        opts = f[f.find('[') + 1:].split('/')
        return 'dropdown: ' + clean(opts[0])
    return 'box: “' + clean(f)[:60] + '”'


# what to say on each screen (the app's own subtitle is used where it already says it well)
POINT = {
 'customer': {
  'Customer Home': 'Your project at a glance: greeting, four quick tiles (Project Tracker, Payments & Invoices, Contract & Docs, Handover & Support) and the owner\u2019s personal assurance card.',
  'Installation Tracker': 'Every installation stage with its date, photo proof and inspection sign-off. No more phoning to ask how far the work has got.',
  'Document Vault': 'Contract, quotations, invoices, receipts and the PWD lift licence in one place. Filter by type, search, or download everything as one .zip.',
  'Payments & Installments': 'Stage-wise schedule: what is paid, what is due next and when, with receipts. Calculate Loan EMI if you want to finance the lift.',
  'Support Desk & SOS': 'Raise a service ticket with category, description and photos. If passengers are trapped, use the red 24\u00d77 SOS call button (film only after the real number is set, issue 2).',
  'Live Support Chat': 'Chat with the office directly. Quick buttons: AMC renewal date, site engineer visit, payment receipt, project status. The whole history stays on record.',
  'AMC & Maintenance Booking': 'Choose an AMC plan, book a visit (site, visit type, date, time slot) and see which technician is coming.',
  'Ratings & Review': 'Rate the technician and the work after each stage. Your rating feeds the quality leaderboard.',
  'Referral & Rewards': 'Refer a friend or a housing society and earn a reward for each lift contract (confirm the amounts first, issue 8).',
  'Notification Center': 'One list of site updates, payment receipts and AMC reminders.',
  'Track My Delivery': 'The truck carrying your lift machine on the map: vehicle number, estimated arrival, distance left, and the delivery stages.',
  'Material Receipt Sign-off': 'When material reaches the site, confirm receipt (with you present, or technician only). This unlocks the next stage payment.',
  'Digital Checkout': 'Pay a stage online: pick the stage, check the amount and due date, then choose UPI, card or net banking.',
  'Tax Invoices': 'GST invoice for every payment, ready to download for your accounts.',
  'Control Unit': 'Language and theme: Marathi, Hindi or English; light or dark.',
 },
 'technician': {
  'My Assigned Jobs': 'Today\u2019s jobs with time, address and estimated payout. Quality score and pending payout at the top. Emergency SOS for accidents on site.',
  'Site Specs & Materials': 'Check before you start: exact lift model, finishes, material list (5/5 received), team and survey notes. Then launch the SOP.',
  'Installation SOP Checklist': 'The installation step by step, phase by phase. The 5 safety-critical steps need photo or video proof before sign-off. Progress shows as %.',
  'Media Evidence Gallery': 'Pick the SOP step, then capture a photo or short video. Each one is tagged with GPS and time automatically, so your good work is on record.',
  'Site Check-In / Out': 'GPS confirms you are at the right site. One tap to check in, one to check out. The time log builds itself.',
  'Safety Compliance Checklist': 'Pass or fail each safety test (overspeed governor, safety gear and the rest) and see the lift licence summary before handover.',
  'Issue & Blocker Reports': 'Report missing parts, a site that isn\u2019t ready, or a hazard. Choose severity (minor / blocking / critical), add a photo, and it goes straight to the office.',
  'Material Usage Logging': 'Log the material used, with serial numbers for warranty, and sign off the installed bill of materials.',
  'Shipment GPS Tracking': 'See when the material truck will arrive, so the team is ready on site.',
  'Site Unboxing Checklist': 'At delivery: full or partial shipment, piece count, condition, notes and photos.',
  'Material Receipt Sign-off': 'Record the receipt with technician and customer names, and get a PDF receipt. It releases the customer\u2019s next payment step.',
  'Report Damaged/Missing Parts': 'File a discrepancy report so the supplier replaces the part. (The admin buttons shown here, hold payment and approve claim, should be hidden from technicians, issue 4.)',
  'Control Unit': 'Language and theme. Dark theme helps on site at night.',
 },
 'supplier': {
  'Overview': 'Portal home: dispatch SLA status, your machinery and cabin catalog with prices, and pending purchase orders.',
  'Supplier Directory': 'Lists other suppliers and onboarding. It should be admin-only (issue 4), so leave it out of the supplier tutorial until it is fixed.',
  'Catalog & Pricing': 'Keep your parts, prices and lead times up to date. AIEC quotations and purchase orders use these prices.',
  'Purchase Orders': 'Purchase orders made from closed deals: line items, agreed prices, total with GST, expected delivery. Acknowledge each one.',
  'PO Tracking': 'Every order\u2019s status from factory to site, with delay-risk alerts.',
  'Production Status': 'Update each order\u2019s stage (raw material \u2192 fabrication \u2192 testing \u2192 packing), % complete, and upload test certificates.',
  'Quality Scorecard': 'Your score out of 100: delivery on time, defect rate, trend. Raise a rating dispute if something is unfair.',
  'SLA Agreement': 'The agreed delivery lead times, payment schedule and warranty terms, always at hand.',
  'Supplier Threads': 'Talk to AIEC dispatch about an order. Calls and emails are logged with it.',
  'Payment Terms': 'Advance, dispatch and retention split, and credit limits: know exactly when each part of the money comes.',
  'Upload Tax Invoices': 'Upload your GST invoice. It is matched with the PO and the delivery sign-off (3-way match) before payment.',
  'My Payment Ledger': 'Every payment received, with bank UTR reference, PO and invoice. Export to CSV for your accountant.',
  'Payment Dispute Desk': 'Raise a dispute on a short or held payment and follow it to resolution.',
  'Delivery Scheduling': 'Book the delivery date. The site-readiness checklist must pass before you dispatch.',
  'Shipment GPS Tracking': 'Live truck location for each order. Mark in transit, nearby, arrived.',
  'Control Unit': 'Language and theme.',
 },
 'admin': {
  'Overview': 'The whole business on one screen: KPI cockpit (leads, conversion, booked value, margin), period filter, and the funnel from lead to cash.',
  'Customer Portal': 'See exactly what a customer sees, so you can answer their questions.',
  'Lead Inbox': 'Every new enquiry in one list, with source, stage and assigned surveyor. Open, assign or disqualify.',
  'Lead Kanban': 'Move leads through the stages from captured to won. Goal progress at the top; stale leads are flagged.',
  'Lead Assignment': 'Share leads fairly between surveyors by territory and workload.',
  'Live Operations': 'Live picture of field staff and vehicles, with any disruptions.',
  'Route Match': 'Which surveyors and technicians are over- or under-loaded, so you can rebalance routes.',
  'SOS Desk': 'Every distress call from the field: who, where, phone. Acknowledge and send help; unacknowledged alerts escalate to a backup director.',
  'Shipment GPS Tracking': 'Live truck location per purchase order, arrival time and delivery stages. Set the stage by hand if GPS fails.',
  'Milestone Release Chain': 'Supplier money released stage by stage, with an audit trail of any manual change.',
  'Technician Jobs Hub': 'All technician jobs, their status and payouts, across every site.',
  'Job Site Specs': 'The lift model, finishes and materials locked for each site, so nobody installs the wrong thing.',
  },
}
CUR_ROLE = ['customer']


def row(i, s, extra_show='', extra_say=''):
    acts = [clean(a) for a in s.get('actions', []) if a.strip() and not DEV.search(a)]
    flds = [field(f) for f in s.get('fields', []) if not DEV.search(f)]
    show = [f'<b>{e(clean(s["title"]))}</b>' if s.get('title') else '']
    if acts: show.append('Tap: ' + ', '.join(e(a) for a in acts[:6]) + (' …' if len(acts) > 6 else ''))
    if flds: show.append('Fill: ' + '; '.join(e(f) for f in flds[:3]))
    if extra_show: show.append(extra_show)
    key = clean(s['screen'])
    say = e(POINT.get(CUR_ROLE[0], {}).get(key) or clean(s.get('what', ''))) + (' ' + extra_say if extra_say else '')
    if re.search(r'Simulat|LocalStorage|Sandbox', s.get('title', '') + ' ' + s.get('what', '')):
        say += ' <i style="color:#b3261e">Developer screen: hide it in the live app and leave it out of the tutorial (issue 5).</i>'
    return f'<tr><td class="s">{i}. {e(clean(s["screen"]))}</td><td>{"<br>".join(x for x in show if x)}</td><td>{say}</td></tr>'


def table(rows):
    return '<table><tr><th>Scene / screen</th><th>Show and do</th><th>Say (point to make)</th></tr>' + ''.join(rows) + '</table>'


# ---------- read-first issues (general wording: the repo is public) ----------
ISSUES = [
    ('r', 'Sign-in security must be fixed before any public ad',
     'While mapping the app I found that the sign-in screen can be passed without a real one-time code, and that a high-level account can be opened the same way. '
     'The exact details are in the chat message, not in this public repository. An ad sends thousands of strangers to the login page.',
     'Have the developer replace the test sign-in with real OTP and real role approval, then re-check. Until then, the ads point to Demo mode only.'),
    ('r', 'Emergency (SOS) and helpline numbers are placeholders',
     'The customer SOS button, the emergency call button and the driver contact show sample numbers. For a trapped passenger, a wrong number is a safety risk.',
     'Put the real 24×7 number in the app before the customer ad goes out. In the videos all phone numbers are masked (•••••).'),
    ('a', 'There are two different AIEC apps',
     'This ai.studio app is not the app in the earlier GitHub-based videos and QR codes (aiec-video/). A customer who sees both will not know which is real.',
     'Decide which app is official. Retire the other videos/QRs, or re-point them.'),
    ('a', 'Roles can see other people’s data',
     'Supplier screens list other suppliers, their purchase orders and payments, and admin-only decision buttons. The technician sees an admin approval desk. The customer sees other customers’ overdue deals and another customer’s chat. The surveyor’s follow-up planner lists other staff and their attendance, with a “reassign” button on each task.',
     'Show each role only its own records. The ads avoid these screens. The supplier and customer tutorials need this fixed first.'),
    ('a', 'Developer test buttons are visible to users, including an anti-fraud bypass',
     'Buttons such as “Simulate …”, simulator panels, “Prompt 004” labels, build-progress cards (“Screen 75 of 200”) on the negotiation and field-audit pages, GPS-drift and SOS simulators, demo settings and “Aggregator Sandboxes” appear in the live app. The browser tab is titled “My Google AI Studio App”. Worst case: surveyors are paid per lead and the lead form takes only live-camera photos, but the “gallery blocked” message shows the surveyor a “Bypass anti-fraud rule (developer override)” checkbox, so old photos could be used for a fake lead.',
     'Remove the anti-fraud override first (or let only the office allow it for one lead), then hide the rest in the production build and set a proper page title. In the videos they were hidden during recording.'),
    ('a', 'Demo data gaps and display bugs',
     'Two office report pages do not open, in any language: Custom Report Builder stays empty, and Supplier SLA blanks the whole app (a script error). The demo customer’s tracker shows 0 stages, payments show ₹0 and the greeting says “Valued Customer”. One gallery photo in the technician demo is a broken link. On the safety checklist, untested items squeeze their text into a narrow column on a phone. The demo surveyor’s commission and contest dates are July 2026, so “this month” is stale; the home card says leaderboard rank #1 while the contest board shows #2; on the shaft-sketch step the tool row is cut off on a phone; on a shorter phone screen the new-lead form is taller than the screen, so its title and close button sit off the top edge. A demo session ends on a page reload (back to the start screen), although “What’s New” says returning users skip the login screen. On the office payment pages the figures do not agree: the tax invoices show other amounts than the payment stages they bill, the customer preview counts one paid stage where the ledger shows two, the checkout asks for the full amount of a part-paid stage rather than what is left, and the new-invoice form shows the deal without the customer’s name. On the delivery pages some selected buttons (the first shipment leg, the “All Deliveries” filter, “Call Driver”) are drawn white on white and look empty.',
     'Fix the two report pages (office episode 8 leaves them out until then). Seed one complete sample project (all stages, payments, documents, photos) before the customer tutorial is filmed. Make the checkout ask only for what is left on a part-paid stage, and derive every invoice from its stage.'),
    ('a', 'Marathi is only partly translated',
     'Headings on many screens switch to Marathi, but supplier, delivery, automation and most form fields stay English, so Marathi videos keep showing English screens. A first-time visitor sees the three welcome steps and the “What’s New” sheet in English only, and the start screen opens in English until they find the language buttons. In the office, the tax invoice, receipt ledger, overdue and dispute desks are English only.',
     'Translate the top screens of each role first: home, the main action, payments, support.'),
    ('y', 'Claims shown in the app must be provable',
     '“Established 1994”, ISO 9001:2015, IS 14665 compliance, referral rewards, AMC prices and contest prizes appear on screen. Indian guidelines on misleading ads (CCPA, 2022) apply to anything an ad shows.',
     'Confirm each one, or remove it from the app before it appears in an ad.'),
    ('y', 'The link is long and shares badly',
     'The ai.studio address is hard to type. A WhatsApp preview shows no title or picture (no preview tags), and the app cannot be installed to the home screen (no web-app manifest). Chrome’s “Add to Home screen” still makes a plain shortcut, which Part 0 suggests.',
     'Use a short branded domain or link, add preview tags and an app icon/manifest.'),
    ('y', 'New users cannot finish sign-up today',
     'The OTP is simulated. A supplier must pass a location check. Customers are approved automatically. That is why every ad asks viewers to try Demo mode.',
     'When real sign-up works, change the ad end cards to “register”.'),
    ('y', 'The owner’s name and photo appear in the public app',
     'The customer home has an owner assurance card. That is good branding if intended. The name also appears on the start screen’s Master Admin card (spelled in Devanagari in Marathi and Hindi) and in surveyor text (commission approval, contest rules, the blocked-payout notice, the staff list). This repository is public, so the plan does not repeat the name.',
     'Confirm you want it in the ads (it appears in the customer ad’s first scene, and on the Master Admin card in every ad’s last scene). In the tutorials it is shown as “AIEC office” (“AIEC कार्यालय” in Marathi text).'),
    ('g', 'You can’t yet measure what the ads do',
     'The app keeps its launch counter only on each phone. Nothing tells you how many people opened the app from an ad, or which role they tried.',
     'Add web analytics and log one event per demo role picked. Use one short link per role in the posts.'),
]
issues_html = ''.join(
    f'<div class="issue"><div class="sev {c}">{i}</div><div><h4>{e(t)}</h4><p>{e(w)}</p><p class="do">→ {e(d)}</p></div></div>'
    for i, (c, t, w, d) in enumerate(ISSUES, 1))

# ---------- part 0: start ----------
START = [
    ('Open the link', 'WhatsApp message or QR → app opens in the phone browser. First launch shows three welcome steps, then “What’s New”.', 'Nothing to install. It runs in Chrome. Save it to the home screen from the browser menu.'),
    ('Pick the language', '<b>Language / भाषा</b> row: English · मराठी · हिंदी. Tap मराठी and show the labels change.', 'The app works in Marathi, Hindi and English. You can switch any time.'),
    ('Two ways in', 'Tabs <b>TRY DEMO MODE</b> / <b>SECURE LOGIN</b> (in Marathi: डेमो मोड).', 'Demo mode = explore with sample data, no account. Secure login = your real account.'),
    ('Demo mode', 'The five demo cards: Client, Surveyor, Technician, Supplier, Master Admin. Tap one and it opens that role’s home.', 'Try every role safely before you sign up. Nothing you do here touches real data.'),
    ('Real sign-in', 'Mobile OTP / Email & Password tabs, +91 number, “Pending Approval” note, Account Recovery. <i>Film this only after sign-in is fixed (issue 1).</i>', 'New numbers register automatically and wait for office approval. Customers are approved at once.'),
    ('Find your way around', 'Header: AIEC Mobile + role mode, language switch, log-out. Bottom menu: 4 shortcuts + <b>More</b> → “All Screens (N)” with search (the surveyor has no More: its 4th button is settings).', 'Everything for your role is under More. Type a screen name to jump to it.'),
    ('Control Unit (settings)', 'Partner Preferences: language, theme (Alabaster · Snow White · Dark).', 'Make it comfortable: dark theme for site work at night.'),
    ('Get help, log out', 'Help & Support Desk, log-out button, switching to another role. <i>Part 0 shows log-out and switching; add the help desk once its SOS numbers are real (issue 2).</i>', 'Stuck? The help desk and these videos are inside the app.'),
]
start_rows = ''.join(f'<tr><td class="s">{i}. {e(a)}</td><td>{b}</td><td>{e(c)}</td></tr>' for i, (a, b, c) in enumerate(START, 1))

# ---------- role tutorials ----------
def scr(name, title, what, actions=(), fields=()):
    return {'screen': name, 'title': title, 'what': what, 'actions': list(actions), 'fields': list(fields)}

cust = inv['customer'][0]['screens'] + [
    scr('Quote Preview', 'Quotation preview', 'Read the quotation the office sent: lift model, floors, price, stage-wise payment plan, before you agree.'),
    scr('Live Negotiation', 'Live negotiation', 'Ask for a change or a better price in the app, so the whole discussion stays on record.'),
]
cust_ctrl = scr('Control Unit', 'Partner Preferences', 'Language and theme.', ['English', 'हिंदी', 'मराठी', 'Alabaster', 'Snow White', 'Dark'])
inv_s = {s['screen']: s for s in inv['surveyor'][0]['screens']}
surv = [
    dict(inv_s['Overview'], screen='Snapshot (home)'),
    scr('Capture New Lead', 'New lead, 5 steps', 'Stand at the site and tap “+ नवीन लीड नोंदवा”. 1 client and contact (business-card scan, designation, landmark, consent). 2 floors, usage, construction stage, shaft size, suggested capacity, finger sketch. 3 live GPS with accuracy. 4 three live-camera photos (gallery blocked, time and GPS stamp). 5 summary and this lead’s commission, then transmit or save a draft.',
        ['SCAN BUSINESS CARD', 'CONFIGURE SHAFT SPECS', 'LOCK & GEOTAG LOCATION', 'Trigger Live GPS', 'LIVE SHUTTER', 'TRANSMIT & LOCK LEAD NODE', 'SAVE TO DRAFT'], ['Owner / Builder Full Name', 'Primary Contact Phone', 'Contact Role / Designation', 'NEAREST LANDMARK NOTE', 'Estimated Shaft Width / Depth (mm)']),
    scr('Check In & Verify', 'Assigned follow-ups', 'Visits the office assigned, most urgent first. “चेक इन आणि सत्यापित करा” marks the visit done and moves today’s route progress. Below: “Are you standing on-site?” opens a new lead, so nobody else can claim the builder.'),
    scr('Grounded Location Search', 'AIEC Grounded Location Search', 'Search lift suppliers and Maharashtra lift rules from inside the app.', ['Search'], ['e.g., Best lift machinery suppliers in Pune']),
    scr('My Route', 'माझा मार्ग', 'Today’s stops in GPS order: follow-ups and exploration sites, planned and done, possible commission. Reorder with ▲▼, skip a stop (the route re-plans, “पुन्हा जोडा” undoes it), or check in, which opens the new-lead form.'),
    scr('Leads History', 'लीड्स इतिहास', 'Conversion rate, total leads, won commission, pipeline waiting for checks. Filter by CRM stage; each lead shows floors, stage, commission status and a call button.'),
    scr('My Commission', 'कमिशन आणि प्रोत्साहन केंद्र', 'Each lead’s commission from approval to bank credit: this period, last period, under audit, paid. Search and filter the ledger.', ['SYNC LEDGER', 'All entries', 'Approved', 'Paid']),
    scr('Rewards & Performance', 'कामगिरी, क्रमवारी आणि बॅजेस', 'Zone leaderboard, your rank, merit badges and the current contest.'),
    inv_s['Follow-Ups 📅'], inv_s['History'], cust_ctrl,
]
tech = inv['technician'][0]['screens']
sup = inv['supplier'][0]['screens']

ROLE_TUT = [
    ('Part 1 · Customer / building owner', 'Rohan Deshmukh (क्लायंट)', cust + [cust_ctrl],
     'Who watches: flat owners, society secretaries, builders. Outcome: they can follow their lift, pay a stage and call for help without phoning the office. Needs issue 4 and 6 fixed first.'),
    ('Part 2 · Field surveyor', 'Amit Sharma (सर्व्हेयर)', surv,
     'Who watches: new surveyors on day one. Outcome: they can log a lead on site, follow up and check their commission.'),
    ('Part 3 · Installation technician', 'Rajesh Patel (तंत्रज्ञ)', tech,
     'Who watches: installation teams. Outcome: check in on site, follow the SOP, upload photo proof, report problems. Film in Marathi and keep each step slow: many will watch on site.'),
    ('Part 4 · Supplier / manufacturer', 'Sun Manufacturing (पुरवठादार)', sup,
     'Who watches: each supplier’s dispatch and accounts staff. Outcome: accept POs, update production, upload invoices, track payments. Needs issue 4 fixed first.'),
]
MADE_START = '../tutorials/videos/aiec-studio-tut-t0-start-tutorial.mp4'
MADE = {'technician': '../tutorials/videos/aiec-studio-tut-t3-technician-tutorial.mp4',
        'surveyor': '../tutorials/videos/aiec-studio-tut-t2-surveyor-tutorial.mp4'}
tut = []
total_screens = len(START)
for (title, persona, screens, note), role in zip(ROLE_TUT, ['customer', 'surveyor', 'technician', 'supplier']):
    CUR_ROLE[0] = role
    m = round(len(screens) * SEC_PER_SCREEN / 60 + 1)
    total_screens += len(screens)
    made = MADE.get(role)
    made_html = f' <a class="pill em" href="{made}">Made: watch the video</a>' if made and os.path.exists(P('tutorials', 'videos', os.path.basename(made))) else ''
    tut.append(f'<div class="card" style="margin-top:14px"><h3>{e(title)} · {len(screens)} screens · ≈ {m} min{made_html}</h3>'
               f'<p><span class="pill em">Demo persona: {e(persona)}</span> {e(note)}</p>'
               f'{table(row(i, s) for i, s in enumerate(screens, 1))}</div>')
adm_total = sum(len(ep['screens']) for ep in inv['admin'])
tut.append(f'<div class="card" style="margin-top:14px"><h3>Part 5 · Office / HQ (Master Admin) · 14 episodes · {adm_total} screens · ≈ {round(adm_total * SEC_PER_SCREEN / 60 + 14)} min</h3>'
           '<p><span class="pill em">Demo persona: Master Admin (मास्टर ॅडमिन)</span> Who watches: office staff, managers, and a new owner of a branch. Record on a desktop screen, 16:9, app full-screen. One episode per job, so staff watch only the part they do.</p>')
CUR_ROLE[0] = 'admin'
MADE_OFFICE = {'A1': '../tutorials/videos/aiec-studio-tut-o1-office-01-dashboard.mp4',
               'A2': '../tutorials/videos/aiec-studio-tut-o2-office-02-leads-crm.mp4',
               'A3': '../tutorials/videos/aiec-studio-tut-o3-office-03-communication.mp4',
               'A4': '../tutorials/videos/aiec-studio-tut-o4-office-04-quotations.mp4',
               'A5': '../tutorials/videos/aiec-studio-tut-o5-office-05-closing.mp4',
               'A6': '../tutorials/videos/aiec-studio-tut-o6-office-06-payments.mp4',
               'A7': '../tutorials/videos/aiec-studio-tut-o7-office-07-field-ops.mp4',
               'A8': '../tutorials/videos/aiec-studio-tut-o8-office-08-reports.mp4',
               'A9': '../tutorials/videos/aiec-studio-tut-o9-office-09-suppliers.mp4',
               'A10': '../tutorials/videos/aiec-studio-tut-o10-office-10-delivery.mp4',
               'A11': '../tutorials/videos/aiec-studio-tut-o11-office-11-supplier-payments.mp4',
               'A12': '../tutorials/videos/aiec-studio-tut-o12-office-12-installation.mp4',
               'A13': '../tutorials/videos/aiec-studio-tut-o13-office-13-automation.mp4',
               'A14': '../tutorials/videos/aiec-studio-tut-o14-office-14-settings.mp4'}   # episode code -> made video
for ep in inv['admin']:
    n = len(ep['screens'])
    mo = MADE_OFFICE.get(ep['episode'].split(' ')[0])
    mo_html = f' <a class="pill em" href="{mo}">Made: watch the video</a>' if mo and os.path.exists(P('tutorials', 'videos', os.path.basename(mo))) else ''
    tut.append(f'<details class="ep" open><summary>{e(ep["episode"])} · {n} screens · ≈ {round(n * SEC_PER_SCREEN / 60 + 1)} min{mo_html}</summary>'
               f'{table(row(i, s) for i, s in enumerate(ep["screens"], 1))}</details>')
tut.append('</div>')
total_screens += adm_total
n_screens = total_screens - len(START)
total_min = round(total_screens * SEC_PER_SCREEN / 60 + 5 * 1 + 14)

# ---------- ads ----------
FOR = {'s1': 'flat owners, housing societies and builders, both new and existing customers',
       's2': 'field surveyors: your staff now, and people you want to hire',
       's3': 'installation technicians: your teams, and installers you want to bring on',
       's4': 'suppliers of lift machines, cabins, controllers and rails',
       's5': 'your office staff and managers, and other lift business owners'}
ads_html = []
for ad in ads['chapters']:
    scenes = ''.join(f'<div class="scene"><span class="k">{e(s["key"])}</span><span class="mr">{e(s["narration"])}</span></div>' for s in ad['scenes'])
    img = f'img/ad-{ad["id"]}.jpg'
    has = os.path.exists(P('plan', img))
    vid = f'../ads/videos/aiec-studio-ad-{ad["id"]}-{ad["code"]}.mp4'
    ads_html.append(f'<div class="card" style="margin-top:14px"><div class="ad">{f"<img src={chr(34)}{img}{chr(34)}>" if has else "<div></div>"}<div>'
                    f'<h3 style="margin-top:0">{e(ad["id"].upper())} · {e(ad["role"])} <span class="pill">{e(ad["title_en"])}</span></h3>'
                    f'<p><b>For:</b> {e(FOR[ad["id"]])}<br><b>Demo persona:</b> {e(ad["persona_label"])} · <b>End card:</b> “{e(ad["cta"])}” → {" › ".join(e(x) for x in ad["cta_steps"])}</p>'
                    f'{scenes}<p style="margin-top:8px"><a href="{vid}">Video file</a> · Marathi subtitles (.srt) next to it</p></div></div></div>')

shots = []
for f, cap in [('ad-frame-caption.jpg', 'Benefit scene: app full-screen, gold ring on the card, Marathi caption box'),
               ('ad-frame-end.jpg', 'End card: role, 3-step demo path, QR to the app'),
               ('login.jpg', 'Start screen today: note the developer labels (issue 5)')]:
    if os.path.exists(P('plan', 'img', f)):
        shots.append(f'<div class="shot"><img src="img/{f}"><div>{e(cap)}</div></div>')

DECISIONS = [
    'Which AIEC app is the official one: this ai.studio app or the GitHub-based app in the earlier videos? (Issue 3)',
    'Who fixes sign-in, the SOS number and role visibility, and by when? The customer ad waits for that. (Issues 1, 2, 4)',
    'The real 24×7 emergency number and office WhatsApp number to show in the app and on the end cards.',
    'A short branded link or domain for posts and QR codes (one per role if you want to compare ads).',
    'Voice for the long tutorials: the free Marathi AI voice used in the ads, or your own / a staff member’s voice (more trusted, same script).',
    'Keep the owner assurance card (name and photo) in the customer ad and tutorial: yes or no.',
    'Office series format: desktop 16:9 (recommended) or phone 9:16.',
    'Hindi and English versions after Marathi: which roles first? (Usually supplier and technician, because many come from outside Maharashtra.)',
    'Confirm the claims the app shows (established year, ISO/IS standards, referral and contest rewards, AMC prices).',
]
dec_html = ''.join(f'<li>{e(d)}</li>' for d in DECISIONS)

out = (tpl.replace('{{DATE}}', 'Dec 2026').replace('{{N_SCREENS}}', str(n_screens)).replace('{{N_EPISODES}}', str(1 + len(ROLE_TUT) + 14))
       .replace('{{TOTAL_MIN}}', str(total_min)).replace('{{ISSUES}}', issues_html).replace('{{LAYOUT_SHOTS}}', ''.join(shots))
       .replace('{{ADS}}', ''.join(ads_html)).replace('{{START_ROWS}}', start_rows).replace('{{START_MADE}}', f' <a class="pill em" href="{MADE_START}">Made: watch the video</a>' if os.path.exists(P('tutorials', 'videos', os.path.basename(MADE_START))) else '').replace('{{TUTORIAL}}', ''.join(tut))
       .replace('{{DECISIONS}}', dec_html))
left = re.findall(r'\{\{[A-Z_]+\}\}', out); assert not left, left
open(P('plan', 'plan.html'), 'w', encoding='utf-8').write(out)
print('plan.html', n_screens, 'screens,', total_min, 'min total')
