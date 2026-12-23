# AIEC app (Google AI Studio version): videos

This folder covers the app at <https://all-india-elevators-company-aiec.ai.studio/>.
It is a different app from the one in `../aiec-video/`, and `plan/plan.html`, issue 3, explains why that matters.

| What | Where |
|---|---|
| Full video plan: issues to fix first, video system, the five ads, every screen of every role, decisions | `plan/plan.html` (open in a browser) or `plan/renders/*.png` |
| Five vertical Marathi role ads, app full-screen, 1080×1920 | `ads/videos/*.mp4` + `.srt` |
| How and where to post them | `ads/POSTING.md` |
| Tutorial part 0: start here (everyone): first visit, language, demo roles, menus and search, settings, switching role, Marathi, app full-screen | `tutorials/videos/` (how to re-make: `tutorials/README.md`) |
| Tutorial part 2: field surveyor, home to commission, the whole 5-step lead form, Marathi, app full-screen | `tutorials/videos/` (how to re-make: `tutorials/README.md`) |
| Tutorial part 3: installation technician, all 13 screens, 5:48, Marathi, app full-screen | `tutorials/videos/` |
| Office series, episode 1: dashboard and project tracking, 4:53, Marathi, 16:9 desktop, app full-screen | `tutorials/videos/` (how to re-make: `tutorials/README.md`) |
| Office series, episode 2: leads and CRM, all nine lead pages, 7:14, Marathi, 16:9 desktop, app full-screen | `tutorials/videos/` |
| Office series, episode 3: customer communication, all ten communication pages (WhatsApp, calls, SMS, AI bot, replies, DND), 9:04, Marathi, 16:9 desktop, app full-screen | `tutorials/videos/` |
| Office series, episode 4: quotations and pricing, all ten quotation pages (specs wizard, margin, branding, packages, versions, discount approval, delivery, analytics, pricing rules), 7:13, Marathi, 16:9 desktop, app full-screen | `tutorials/videos/` |
| Office series, episode 5: negotiation and closing, all ten pages (negotiation bot, live thread, counter approval, deal terms, contract builder, e-sign, deal closed, objections, battlecards, win celebration), 6:51, Marathi, 16:9 desktop, app full-screen | `tutorials/videos/` |
| Office series, episode 6: payments and loans, all ten pages (payment schedule, collection, reminder rules, checkout, loan and EMI, loan desk, GST invoices, ledger and receipts, overdue escalations, disputes and refunds), 7:13, Marathi, 16:9 desktop, app full-screen | `tutorials/videos/` |
| Office series, episode 7: field operations and SOS, all nine pages (live operations map, route matching, emergency desk, live feed, surveyor audit, technician audit, territory control, lead heatmap, geo-verification), 6:18, Marathi, 16:9 desktop, app full-screen | `tutorials/videos/` |
| Office series, episode 8: reports and analytics, six pages (sales funnel, revenue and profit, cash flow and aging, exceptions and alerts, worker leaderboard, region conversions), 6:10, Marathi, 16:9 desktop, app full-screen | `tutorials/videos/` |
| Office series, episode 9: suppliers and purchase orders, ten pages (directory, catalog, PO generator, auto-PO rules, tracking, production, scorecards, contracts, threads, payment terms), 7:58, Marathi, 16:9 desktop, app full-screen | `tutorials/videos/` |
| Office series, episode 10: material delivery, ten pages (scheduling, GPS tracking, checklist, receipt sign-off, delay alerts, stock in transit, SOP config, damaged or missing parts, partners, analytics), 8:27, Marathi, 16:9 desktop, app full-screen | `tutorials/videos/` |
| Office series, episode 11: supplier payments and GST, ten pages (approval queue, release chain, 3-way matching, outflow schedule, ledger, GST reconciliation, dispute desk, advances and retentions, analytics, bank reconciliation), 8:27, Marathi, 16:9 desktop, app full-screen | `tutorials/videos/` |
| Office series, episode 12: installation oversight, eight pages (jobs hub, site specs, SOP checklist, evidence gallery, GPS check-in, safety compliance, issue reports, material usage), 7:05, Marathi, 16:9 desktop, app full-screen | `tutorials/videos/` |
| Office series, episode 13: automation, alerts and escalation, nine pages (health panel, master rules, trigger builder, notification channels, escalation matrix, SLA timers, system health, audit log, manual override), 7:55, Marathi, 16:9 desktop, app full-screen | `tutorials/videos/` |
| Office series, episode 14: company settings, users and security, ten pages (company profile, roles, single-person monitor, data privacy, security sessions, backup, software billing, legal templates, help desk, app version), 8:13, Marathi, 16:9 desktop, app full-screen | `tutorials/videos/` |
| Ad scripts (Marathi narration, key phrases, call to action) | `script/ads.json` |
| Screen inventory per role (185 screens) | `plan/inventory.json` |
| Recording and editing tools | `tools/` |

## The ads

| File | Role | Demo persona the viewer is told to pick |
|---|---|---|
| `aiec-studio-ad-s1-grahak` | Customer / building owner | Client (Rohan Deshmukh) |
| `aiec-studio-ad-s2-surveyor` | Field surveyor | Surveyor (Amit Sharma) |
| `aiec-studio-ad-s3-technician` | Installation technician | Technician (Rajesh Patel) |
| `aiec-studio-ad-s4-supplier` | Supplier / manufacturer | Supplier (Sun Manufacturing) |
| `aiec-studio-ad-s5-office` | Office / manager | Master Admin |

Each ad runs hook → four benefits, each shown on the real screen → "open the link → Demo mode → your role" → end card with a QR code.
Every name, amount and number in them is the app's own demo data, and the end card says so.

### What was changed during recording, and why

* **Phone numbers are masked** (`+91 ••••• •••••`). The app's SOS, helpline and driver numbers are placeholders (plan issue 2).
* **Developer test controls are hidden**: "Simulate …" buttons, simulator panels (English and Marathi), "Prompt 004" labels, and the "Bypass anti-fraud rule (developer override)" checkbox on the surveyor's photo step. They are visible in the live app (plan issue 5).
* **The owner's personal name is left as the app shows it in the ads**, because plan issue 11 asks you to decide whether it belongs in them: the customer ad's first scene and the Master Admin card in every ad's last scene show it. They are recorded with `SHOW_OWNER=1`. Without it (the tutorials), the recorder shows "AIEC office" for the English forms and "AIEC कार्यालय" for the Devanagari ones. The words are read from the app at run time (Devanagari from the start screen, English from the office sidebar's account row), so the name is not written in this public repository. Every scene ends with a check that none of the words is still on the page.
* **Live-camera photos are a labelled sample.** The surveyor's lead form takes photos only from the live camera, so the recorder points Chromium's fake camera at `tools/sample_photo.py`'s picture, marked "नमुना फोटो · डेमो".
* **Screens that show other people's records are not used**: other suppliers' POs and payments, other customers' deals (plan issue 4).
* **Where the demo data uses the owner as a customer** (office episode 3: a WhatsApp chat, a call in the dialer queue, the template preview, a sandbox's sample client), the tutorial shows "Demo Client", and the surname used as a building name shows "Demo". Where the text means the office, it stays "AIEC office".
* **The office series hides the portrait beside the account name.** In the tutorials the sidebar shows "AIEC office" with a plain AIEC icon instead of the photo, so no face is tied to the masked name.
* No real account was created and nothing was written to the app's database. Everything was recorded in Demo mode.

### Picture sharpness

The recorder starts Chromium with `--force-device-scale-factor` equal to the page's scale (3 for the phone, 1.5 for desktop). Without it the headless screencast sends frames in CSS pixels (360×640 or 1280×720) that have to be upscaled 3× or 1.5×, which leaves text soft. With it the frames are real device pixels (1080×1920 or 1920×1080).
`FRAME=desk` switches all tools to the 16:9 office format: desktop viewport, a mouse pointer that moves to each button before the click, captions right of the app's sidebar, a two-column end card.

## Re-make the ads after the app changes

You need Node with Playwright (Chromium), Python 3 with `segno`, ffmpeg, and the Marathi voice tool from `../aiec-video/tools/voice.py`.

```bash
cd aiec-studio
W=/tmp/aiec-work            # any work folder

# 1. voice: one WAV per scene, plus durations.json
python3 ../aiec-video/tools/voice.py script/ads.json <modelDir> mr_female_vits_30hrs.pt $W/voice 0.95   # model download: ../aiec-video/README.md
# 2. QR codes (pass your own short link as a 3rd argument), caption layers and end cards
python3 tools/qr_fs.py script/ads.json $W/layers [https://your.short/link]
node tools/overlays_fs.js script/ads.json $W/layers
# 3. record the app in Demo mode, timed to the voice (app fills the 1080x1920 frame)
SHOW_OWNER=1 SEGMENTS=tools/segments_ads.js DURATIONS=$W/voice/durations.json node tools/record_fs.js script/ads.json $W/rec [s1 s1z ...]
for s in $W/rec/*/; do python3 tools/frames2clips_fs.py $s $W/clips; done
# 4. music bed (original, generated) and final assembly (captions, ducked music, -14 LUFS, .srt)
python3 ../aiec-video/tools/music.py $W/bed.wav 60
python3 tools/assemble_fs.py script/ads.json $W/clips $W/layers $W/voice $W/bed.wav ads/videos [s1 ...]
# 5. rebuild the plan page and its PNG pages
python3 tools/build_plan.py && node tools/plan_pages.js $PWD/plan/plan.html plan/renders/plan
```

To change what an ad says, edit `script/ads.json`. To change what is shown on screen, edit the targets in `tools/segments_ads.js`.
Targets are the app's own labels: the Marathi label where the app has translated it, otherwise the English one.
If the app changes a label, that scene logs `miss:` and you only need to update that one target.

## Credits

Put this line in every video description (required by the voice licence):

> Marathi AI voice: SYSPIN project, IISc Bangalore — "tts_vits_coquiai_MarathiFemale" (CC BY 4.0).

The music is original, generated by `../aiec-video/tools/music.py`, so no licence is needed. The fonts are Mukta (SIL Open Font License). The app screens are your own app.
