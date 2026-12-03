# Tutorials: Marathi, vertical, app full-screen

| Part | File | Length | Screens |
|---|---|---|---|
| 3 · Installation technician | `videos/aiec-studio-tut-t3-technician-tutorial.mp4` (+ `.srt`, `.chapters.txt`) | 5:48 | all 13 technician screens |

The remaining parts are planned scene by scene in `../plan/plan.html`, section 4:

* Part 0 (start) and Part 2 (surveyor) can be made now.
* Part 1 (customer) and Part 4 (supplier) should wait until the demo customer has data and each role sees only its own records (plan issues 4 and 6).
* The office series is 14 episodes, recorded 16:9 on a desktop screen.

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

## YouTube / WhatsApp description (paste as is)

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

## Re-make after the app changes

```bash
cd aiec-studio; W=/tmp/aiec-work
python3 ../aiec-video/tools/voice.py script/tut-technician.json <modelDir> mr_female_vits_30hrs.pt $W/voice-t3 0.95
python3 tools/qr_fs.py script/tut-technician.json $W/layers-t3 && node tools/overlays_fs.js script/tut-technician.json $W/layers-t3
SEGMENTS=tools/segments_tut_technician.js DURATIONS=$W/voice-t3/durations.json node tools/record_fs.js script/tut-technician.json $W/rec-t3
for s in t3z t3; do python3 tools/frames2clips_fs.py $W/rec-t3/$s/ $W/clips-t3; done
python3 ../aiec-video/tools/music.py $W/bed-long.wav 420 11
PREFIX=aiec-studio-tut python3 tools/assemble_fs.py script/tut-technician.json $W/clips-t3 $W/layers-t3 $W/voice-t3 $W/bed-long.wav tutorials/videos
```
