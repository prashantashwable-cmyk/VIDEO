# कोणी कोणते व्हिडिओ पाहावे — Who watches what

Send each person **only their videos**. A technician who gets 26 minutes about finance and company setup stops
watching after two minutes; one who gets "your 4 chapters + your task video" finishes them and starts work in the app.

Every file is under 16 MB, so it goes on WhatsApp as a normal video (it plays in the chat, no download step).
Captions are burned into the picture; the `.srt` next to each file is for YouTube / your server.

**Training chapters** — `videos/training-fullscreen/aiec-chNN.mp4` (app explained, full screen)
**Task videos** — `videos/tasks/aiec-tasks-<role>.mp4` (the role's real tasks done step by step, narrated with the
app's own on-screen Marathi instructions)

| Who | Everyone first | Their training chapters | Their task video |
|---|---|---|---|
| **Everyone** (send on day 1) | 0 ट्रेलर · 1 सुरुवात · 2 सराव मोड · 3 मुख्य स्क्रीन | — | — |
| मालक / हेड क्वार्टर (owner) | 0–3 | 4 फोन जुळणी · 5 कंपनी सुरू करा · 6–9 (whole lift journey) · 10 व्यवसाय चालवणे · 11 | `aiec-tasks-own` (approve a quote, unblock stuck work, strike appeal) |
| प्रशासक (admin) | 0–3 | 4 · 6–9 · 10 (प्रशासक: रोजचे निर्णय) · 11 | `aiec-tasks-adm` (approve technician pay, unblock stuck work, permit/inspection/licence) |
| विक्री (sales) | 0–3 | 6 लीड ते सौदा · 7 करार आणि पेमेंट · 11 | `aiec-tasks-sal` (payment, cabin finish, new lead, quote comparison) |
| फील्ड कर्मचारी (field staff) | 0–3 | 6 (आधी सुरक्षा, 8 पायऱ्यांत नवीन साइट) · 11 | `aiec-tasks-fld` (new site in 8 steps, fix and resend a lead) |
| नवीन तंत्रज्ञ (new technician) | 0–3 | 8 साहित्य आणि बसवणी · 11 प्रशिक्षण | `aiec-tasks-tnw` (safety training + quiz) |
| तंत्रज्ञ / बसवणारे (technician) | 0–3 | 8 · 9 तीन सह्या · 11 | `aiec-tasks-tec` (check-in, safety, installation stage) |
| वित्त / अकाउंट्स (finance) | 0–3 | 7 पेमेंट, बँक जुळवणी · 10 येणे असलेले पैसे · 11 | `aiec-tasks-fin` (record payment, confirm it in the bank) |
| QC तपासणीस (QC inspector) | 0–3 | 7 साइट तपासणी · 8 अंतिम तपासणी · 9 · 11 | `aiec-tasks-qc` (site check, who fixes a problem, photo spot-check) |
| साहित्य पुरवठादार (supplier) | 0–1 · 3 | 8 खरेदी आदेश, साहित्य साइटवर · 11 | `aiec-tasks-sup` (accept order, pack and dispatch, arrival at site) |
| भागीदार कंपनी (partner company) | 0–3 | 4 · 8 काम मार्केटप्लेस · 11 | `aiec-tasks-prt` (profile, app training, licence renewal) |
| ग्राहक / बिल्डर (customer) | 0–1 | 6 थेट चौकशी, 4 प्रश्नांत अंदाजे किंमत · 7 करार, पेमेंट · 9 हस्तांतरण, सेवा, QR स्टिकर | `aiec-tasks-cus` (report a problem, sign the handover) |

## Part 2+ — "आणखी कामे" (the later stages of a project)

Send these **when the person first meets that stage**, not on day 1: a salesperson needs `sal-3` (quotation → agreement)
the day their first lead is ready for a quote, a QC inspector needs `qc-2` the week of their first final inspection.

| Who | Part 2+ videos (in order) |
|---|---|
| विक्री (sales) | `aiec-tasks-sal-2` (chat answer, call, lift requirement) → `sal-3` (quotation, decision, agreement) → `sal-4` (site readiness, signatures, call for inspection) → `sal-5` (shaft before quote, marketplace contact) |
| प्रशासक (admin) | `aiec-tasks-adm-2` (blocker, hold, permit, who gets the job, documents) → `adm-3` (fixed problem, drawings, far check-in, capacity, job post, safety issue) |
| QC तपासणीस | `aiec-tasks-qc-2` (handover + AMC, final inspection, marketplace lift check) |
| तंत्रज्ञ / बसवणारे | `aiec-tasks-tec-2` (colleague's step, inspection mode, fix a problem, rate team) → `tec-3` (material handover, installation training, back to normal service) |
| साहित्य पुरवठादार | `aiec-tasks-sup-2` (next material lot, lot arrival check) |
| भागीदार कंपनी | `aiec-tasks-prt-2` (safety photos, confirm job, ask for inspection, record handover) |
| वित्त / अकाउंट्स | `aiec-tasks-fin-2` (pay a technician, confirm a partner payment) |
| ग्राहक / बिल्डर | `aiec-tasks-cus-2` (rate the work) |
| नवीन तंत्रज्ञ | `aiec-tasks-tnw-2` (training: working with customers) |

Each video has a `-description.txt` with every task's start time: paste it as the YouTube description and each task
becomes a chapter, so "how do I send the quotation?" is answered with one link to `sal-3` at 1:16.

## Part 3 — "खास प्रसंग" (special situations)

Send these **before the situation happens**, so the first refund, SOS or breakdown is not learned under pressure.

| Who | Part 3 videos |
|---|---|
| मालक (owner) | `aiec-tasks-own-2` (accident report within 24 h, SOS) |
| प्रशासक (admin) | `aiec-tasks-adm-4` (wrong PIN tries, part claim, supplier invoice, low stock, approve a technician, rating appeal) → `adm-5` (refund approval, promotion, job nobody applied for, work stuck, site damage) → `adm-6` (late ticket, referral thank-you, wrong phone clock) |
| वित्त / अकाउंट्स | `aiec-tasks-fin-3` (refund worked out and paid, site expense, supplier invoice payment) |
| विक्री (sales) | `aiec-tasks-sal-6` (a new enquiry becomes a site visit) |
| QC तपासणीस | `aiec-tasks-qc-3` (surprise inspection) |
| साहित्य पुरवठादार | `aiec-tasks-sup-3` (send a replacement part) |
| तंत्रज्ञ / बसवणारे | `aiec-tasks-tec-4` (breakdown, replacement part, customer appointment, today's plan) |
| नवीन तंत्रज्ञ | `aiec-tasks-tnw-3` (profile, installation-steps training) → `tnw-4` (working with customers) |

## Order that works

1. Day 1: chapters 0–3 to everyone, with one line: "सराव मोडमध्ये प्रत्येक PIN 1111 आहे — काहीही बिघडत नाही, बिनधास्त दाबा."
2. Day 2: their chapters. Day 3: their task video, then ask them to do one task in Practice mode and send a screenshot
   of the app's "झाले!" screen. That screenshot is your proof they can work in the app.
3. When someone is stuck later, send the one chapter that covers it, not the whole set (chapter times are in
   `training-fullscreen/aiec-training-full-description.txt`).

## Server / YouTube

Upload the chapters in order as one playlist, or join them into one file (`tools/build_master.py`); the description
file already has YouTube chapter times. Keep the credit line for the voice (SYSPIN, IISc Bangalore, CC BY 4.0).
