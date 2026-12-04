# Tutorials: Marathi, app full-screen (phone parts vertical, office series 16:9)

| Part | File | Length | Screens |
|---|---|---|---|
| 0 · Start here (everyone) | `videos/aiec-studio-tut-t0-start-tutorial.mp4` (+ `.srt`, `.chapters.txt`) | 4:27 | first visit, language, the two ways in, the five demo roles, header, bottom menu, More and its search, settings, switching role |
| 2 · Field surveyor | `videos/aiec-studio-tut-t2-surveyor-tutorial.mp4` (+ `.srt`, `.chapters.txt`) | 7:53 | home, route, the full 5-step lead form, leads history, commission, performance, planner, history, settings |
| 3 · Installation technician | `videos/aiec-studio-tut-t3-technician-tutorial.mp4` (+ `.srt`, `.chapters.txt`) | 5:48 | all 13 technician screens |
| 5 · Office series, episode 1 (16:9) | `videos/aiec-studio-tut-o1-office-01-dashboard.mp4` (+ `.srt`, `.chapters.txt`) | 4:53 | Master Admin on a computer: sidebar menu, KPI cockpit (period, six numbers, a ledger, funnel to cash, bottleneck, leads), Customer Portal, Project Status Tracker |

The remaining parts are planned scene by scene in `../plan/plan.html`, section 4:

* Part 1 (customer) and Part 4 (supplier) should wait until the demo customer has data and each role sees only its own records (plan issues 4 and 6).
* The office series is 14 episodes, recorded 16:9 on a desktop screen. Episode 1 is made; episodes 2 to 14 follow the plan's episode list (A2 leads … A14 settings).

## What the start tutorial shows (Part 0)

It starts as a brand-new visitor sees the app, with nothing saved on the phone:

1. the link opens in the phone's browser (nothing to install; tip: "Add to Home screen" in the browser menu);
2. the three welcome steps and the "What's New" sheet (English only in the app, plan issue 7);
3. the start screen opens in English: tapping मराठी switches it;
4. the two ways in: Demo mode and secure login (pointed at, not opened);
5. the five demo roles, and the "Demo Protection" note (no real money or records in demo mode);
6. the technician as the example: the header (app name and role, language buttons, red log-out button);
7. the bottom menu: four shortcuts, then the first button back to home;
8. More: "All Screens (13)", and the search box (it types "Safety" and opens the safety checklist);
9. settings (Control Unit): language and theme (Dark, then back to Alabaster), and the log-out button there;
10. log out, open the customer: same layout, a different menu ("All Screens (17)").

Left out on purpose, to add once the app is fixed:

* real sign-in (mobile OTP, email and password): plan issue 1;
* the help desk: its SOS and helpline numbers are placeholders (plan issue 2).

In the two search scenes the caption sits at the top of the frame: as you type, the app's screen list shrinks to the bottom of the screen, where the caption usually sits.
On the start screen the Master Admin card carries the owner's name, shown as "AIEC office" in English and "AIEC कार्यालय" in Marathi (plan issue 11).

## What the surveyor tutorial shows

It follows a surveyor's day as Amit Sharma (demo mode):

1. picking the role in demo mode;
2. the home screen: today's numbers (leads today, follow-ups, commission won, leaderboard rank);
3. assigned follow-ups, with "check in and verify" on one of them;
4. My Route: reordering stops, skipping one and adding it back;
5. a new lead, all five steps of the form:
   * step 1, customer: name, society, phone, designation, landmark and the consent tick;
   * step 2, shaft: construction stage, shaft width and depth, capacity, and a quick sketch;
   * step 3, GPS: lock and geotag;
   * step 4, photos: the gallery is blocked on purpose, so it switches to the live camera and takes the three required photos, each stamped with time and place;
   * step 5, review: the summary and the commission this lead will earn;
6. leads history, with the CRM filters;
7. my commission: the month's totals and every entry in the ledger;
8. performance and rewards: the live contest and the zone leaderboard;
9. the follow-up planner (week and agenda views);
10. History;
11. settings: language and theme.

The lead is never sent: the video stops on the review screen and only points at "Transmit" and "Save to draft".
The photos in step 4 come from a sample picture fed to the browser as a camera, labelled "नमुना फोटो · डेमो" (sample photo · demo). Nobody's real site is shown.
As in the other videos, phone numbers are masked and simulator panels are hidden. The developer override on the photo step, which lets a surveyor bypass the live-camera rule, is hidden as well (plan issue 5).
The owner's personal name, which the app prints in a few surveyor screens, is shown as "AIEC office" (plan issue 11).

## What the technician tutorial shows

It follows a technician's day:

1. home screen;
2. site specifications;
3. GPS check-in;
4. the installation checklist (SOP);
5. photo and video proof;
6. safety tests;
7. reporting a problem (it types an example issue and picks "Blocking");
8. material used, with serial numbers;
9. tracking the delivery truck;
10. unboxing check;
11. material receipt sign-off;
12. damaged or missing parts;
13. language and theme.

As in the ads, phone numbers are masked, developer controls are hidden and a broken stock photo is hidden. The admin-only buttons on the damaged-parts screen ("Hold Payment Milestone", "Approve Replacement Claim") are hidden too, because a technician should not see them (plan issue 4).
The technician screens are still in English even in Marathi mode (plan issue 7). The Marathi voice and captions carry the explanation.

## What office episode 1 shows (16:9)

Recorded on a desktop screen (1280×720 at 1.5×, so exactly 1920×1080). A mouse pointer glides to each button before it is clicked, and the caption runs along the bottom, right of the app's sidebar.

1. who the office series is for, and that there are 14 episodes, one per job;
2. the start screen on a computer: Marathi, Demo mode, the Master Admin card;
3. the sidebar: every office page in work order (it scrolls through all of them, more than 125);
4. the language buttons, the account and the log-out button;
5. the KPI cockpit: last refresh time, the period buttons (it switches to "today" and back to "this month");
6. the six numbers: leads captured, SOP success rate, revenue collected, gross margin, active installations, overdue payments;
7. "Ledger →" opens the list behind a number (the three leads of the month), then closes;
8. funnel to cash: eight stages from lead to full revenue, and the bottleneck (contracts signed);
9. the captured leads with their status (Quoted, Captured, Closed Won);
10. Customer Portal: the customer's own screen, seen from the office (stage, 65%, next milestone, next instalment);
11. Project Status Tracker: overall progress, the seven SOP stages, the technician who did the current stage, site photos with GPS and time, and the stages still to come.

Left alone on purpose: the Gemini "Grounded Location Search" box, the "+ लीड्स" button, the "Call …" buttons, "Pay Now Online", and stage 1's "View Highlights" (its photo is a broken link).
The sidebar shows the account as "AIEC office" with a plain AIEC icon in place of the portrait, and the Master Admin card on the start screen says "AIEC कार्यालय" (plan issue 11).

## YouTube / WhatsApp description, Part 0 (paste as is)

```
AIEC ॲप मार्गदर्शक, भाग ०: सुरुवात इथून (सर्वांसाठी)
ॲप पहिल्यांदा उघडणं, मराठी भाषा, डेमो मोड आणि पाच भूमिका, खालचा मेनू, सगळी पानं आणि शोध, सेटिंग्ज, आणि भूमिका बदलणं.
स्वतः करून पाहा: लिंक उघडा → मराठी → डेमो मोड
https://all-india-elevators-company-aiec.ai.studio/

0:00 सुरुवात इथून
0:20 लिंक उघडा
0:36 तीन स्वागत पानं
1:00 नवीन काय आहे
1:17 भाषा निवडा
1:33 आत जाण्याचे दोन मार्ग
1:52 पाच डेमो भूमिका
2:14 डेमो सुरक्षित आहे
2:30 वरची पट्टी
2:47 खालचा मेनू
3:03 सगळी पानं एका ठिकाणी
3:18 पान शोधा
3:31 भाषा आणि थीम
3:48 भूमिका बदला
4:06 थोडक्यात

व्हिडिओतील नावे, रक्कम आणि आकडे डेमो मोडमधील उदाहरणे आहेत.
Marathi AI voice: SYSPIN project, IISc Bangalore (CC BY 4.0).
```

## YouTube / WhatsApp description, Part 2 (paste as is)

```
AIEC ॲप मार्गदर्शक, भाग २: फील्ड सर्वेक्षक
आजचा मार्ग, नवीन लीडची पाच पायऱ्यांची नोंद, जीपीएस आणि लाईव्ह फोटो पुरावा, लीड्स इतिहास, कमिशन, स्पर्धा आणि फॉलो-अप नियोजक.
स्वतः करून पाहा: लिंक उघडा → डेमो मोड → Amit Sharma
https://all-india-elevators-company-aiec.ai.studio/

0:00 सर्वेक्षकांसाठी मार्गदर्शक
0:19 मुख्य पान
0:38 आजचे आकडे
0:52 सोपवलेले फॉलो-अप्स
1:15 माझा मार्ग
1:36 थांबे बदला
1:56 नवीन लीड नोंदवा
2:15 पायरी एक · ग्राहक
2:34 खूण आणि संमती
2:56 पायरी दोन · शाफ्ट
3:16 क्षमता आणि रेखाचित्र
3:35 पायरी तीन · जीपीएस
3:55 पायरी चार · फोटो
4:17 वेळ आणि ठिकाणाचा शिक्का
4:37 पायरी पाच · तपासणी
4:54 या लीडचं कमिशन
5:17 लीड्स इतिहास
5:35 प्रत्येक लीड
5:46 माझे कमिशन
5:56 प्रत्येक रकमेची नोंद
6:14 कामगिरी आणि पुरस्कार
6:27 स्पर्धा आणि क्रमवारी
6:42 फॉलो-अप नियोजक
7:06 कमिशनचा इतिहास
7:24 भाषा आणि थीम
7:34 थोडक्यात

व्हिडिओतील नावे, रक्कम आणि आकडे डेमो मोडमधील उदाहरणे आहेत. फोटो हा नमुना फोटो आहे.
Marathi AI voice: SYSPIN project, IISc Bangalore (CC BY 4.0).
```

## YouTube / WhatsApp description, Part 3 (paste as is)

```
AIEC ॲप मार्गदर्शक, भाग ३: इन्स्टॉलेशन तंत्रज्ञ
साइटवर चेक-इन, एसओपी चेकलिस्ट, फोटो पुरावा, सुरक्षा चाचण्या, अडचण रिपोर्ट, साहित्याचा हिशोब, डिलिव्हरी तपासणी.
स्वतः करून पाहा: लिंक उघडा → डेमो मोड → Rajesh Patel
https://all-india-elevators-company-aiec.ai.studio/

0:00 तंत्रज्ञांसाठी मार्गदर्शक
0:19 मुख्य पान
0:39 काम सुरू करा
0:59 साइटची पूर्ण माहिती
1:21 साहित्य, टीम, नोंदी
1:32 साइटवर चेक-इन
1:50 इन्स्टॉलेशन एसओपी
2:13 प्रत्येक टप्पा
2:28 फोटो आणि व्हिडिओ पुरावा
2:48 सुरक्षा चाचण्या
3:07 अडचण नोंदवा
3:23 किती गंभीर?
3:43 साहित्याचा हिशोब
4:03 साहित्याचा ट्रक
4:19 साहित्य तपासा
4:38 साहित्य मिळाल्याची पावती
4:56 खराब किंवा कमी भाग
5:14 भाषा आणि थीम
5:25 थोडक्यात

व्हिडिओतील नावे, रक्कम आणि आकडे डेमो मोडमधील उदाहरणे आहेत.
Marathi AI voice: SYSPIN project, IISc Bangalore (CC BY 4.0).
```

## YouTube description, office episode 1 (paste as is)

```
AIEC ॲप मार्गदर्शक, ऑफिस मालिका, भाग १: डॅशबोर्ड आणि प्रकल्पांचा मागोवा
ऑफिस कर्मचारी आणि व्यवस्थापकांसाठी: संगणकावर मास्टर ॲडमिन, डावीकडचा मेनू, केपीआय कॉकपिट, कालावधी, लेजर, फनेल आणि बॉटलनेक, कस्टमर पोर्टल, आणि प्रोजेक्ट स्टेटस ट्रॅकर.
स्वतः करून पाहा (संगणकावर): लिंक उघडा → डेमो मोड → मास्टर ॲडमिन कंट्रोल
https://all-india-elevators-company-aiec.ai.studio/

0:00 ऑफिस मालिका
0:17 संगणकावर उघडा
0:34 डावीकडचा मेनू
0:52 भाषा आणि लॉग आउट
1:08 केपीआय कॉकपिट
1:22 कालावधी निवडा
1:40 सहा मुख्य आकडे
1:56 लेजर, म्हणजे तपशील
2:14 फनेल ते रोख
2:36 अडथळा कुठे आहे
2:55 नोंदवलेल्या लीड्स
3:12 ग्राहक काय पाहतो
3:27 प्रकल्पाची स्थिती
3:43 प्रकल्प प्रगती
3:57 फोटो पुरावा
4:14 पुढचे टप्पे
4:30 थोडक्यात

व्हिडिओतील नावे, रक्कम आणि आकडे डेमो मोडमधील उदाहरणे आहेत.
Marathi AI voice: SYSPIN project, IISc Bangalore (CC BY 4.0).
```

## Re-make after the app changes

```bash
cd aiec-studio; W=/tmp/aiec-work
python3 ../aiec-video/tools/voice.py script/tut-technician.json <modelDir> mr_female_vits_30hrs.pt $W/voice-t3 0.95
python3 tools/qr_fs.py script/tut-technician.json $W/layers-t3 && node tools/overlays_fs.js script/tut-technician.json $W/layers-t3
SEGMENTS=tools/segments_tut_technician.js DURATIONS=$W/voice-t3/durations.json node tools/record_fs.js script/tut-technician.json $W/rec-t3
for s in t3z t3; do python3 tools/frames2clips_fs.py $W/rec-t3/$s/ $W/clips-t3; done
python3 ../aiec-video/tools/music.py $W/bed-long.wav 420 11
PREFIX=aiec-studio-tut python3 tools/assemble_fs.py script/tut-technician.json $W/clips-t3 $W/layers-t3 $W/voice-t3 $W/bed-long.wav tutorials/videos

# Part 0 (start). One take from a first visit (the segment sets firstLaunch, so nothing is saved in the browser).
python3 ../aiec-video/tools/voice.py script/tut-start.json <modelDir> mr_female_vits_30hrs.pt $W/voice-t0 0.95
python3 tools/qr_fs.py script/tut-start.json $W/layers-t0 && node tools/overlays_fs.js script/tut-start.json $W/layers-t0
SEGMENTS=tools/segments_tut_start.js DURATIONS=$W/voice-t0/durations.json node tools/record_fs.js script/tut-start.json $W/rec-t0
python3 tools/frames2clips_fs.py $W/rec-t0/t0/ $W/clips-t0
PREFIX=aiec-studio-tut python3 tools/assemble_fs.py script/tut-start.json $W/clips-t0 $W/layers-t0 $W/voice-t0 $W/bed-500.wav tutorials/videos

# Part 2 (surveyor). The browser gets a fake camera that shows the labelled sample photo.
python3 ../aiec-video/tools/voice.py script/tut-surveyor.json <modelDir> mr_female_vits_30hrs.pt $W/voice-t2 0.95
python3 tools/qr_fs.py script/tut-surveyor.json $W/layers-t2 && node tools/overlays_fs.js script/tut-surveyor.json $W/layers-t2
python3 tools/sample_photo.py $W/cam/sample.y4m
FAKE_CAM=$W/cam/sample.y4m SEGMENTS=tools/segments_tut_surveyor.js DURATIONS=$W/voice-t2/durations.json node tools/record_fs.js script/tut-surveyor.json $W/rec-t2
for s in t2-start t2-lead t2-more; do python3 tools/frames2clips_fs.py $W/rec-t2/$s/ $W/clips-t2; done
python3 ../aiec-video/tools/music.py $W/bed-500.wav 500 11
PREFIX=aiec-studio-tut python3 tools/assemble_fs.py script/tut-surveyor.json $W/clips-t2 $W/layers-t2 $W/voice-t2 $W/bed-500.wav tutorials/videos

# Office series, episode 1 (16:9). FRAME=desk switches every tool to 1920x1080: desktop viewport, pointer, captions, end card.
export FRAME=desk
python3 ../aiec-video/tools/voice.py script/tut-office-01.json <modelDir> mr_female_vits_30hrs.pt $W/voice-o1 0.95
python3 tools/qr_fs.py script/tut-office-01.json $W/layers-o1 && node tools/overlays_fs.js script/tut-office-01.json $W/layers-o1
SEGMENTS=tools/segments_tut_office.js DURATIONS=$W/voice-o1/durations.json node tools/record_fs.js script/tut-office-01.json $W/rec-o1 o1
python3 tools/frames2clips_fs.py $W/rec-o1/o1/ $W/clips-o1
PREFIX=aiec-studio-tut python3 tools/assemble_fs.py script/tut-office-01.json $W/clips-o1 $W/layers-o1 $W/voice-o1 $W/bed-500.wav tutorials/videos
unset FRAME
```

Check the frames before assembling: the lead form is longer than a phone screen, so a change in the app's layout can move a button off screen and the take will stop on that step.
