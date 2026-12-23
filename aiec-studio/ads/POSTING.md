# Posting guide: AIEC studio app role ads (vertical, Marathi, app full-screen)

![The five ads](gallery.jpg)

All five videos are 1080×1920 and 50–56 s long, so they fit WhatsApp Status, Instagram Reels and YouTube Shorts.
The Marathi captions are burned in, so the ads work with the sound off, and there is a `.srt` file next to each video for YouTube.

**Before posting to the public:** fix sign-in and put the real SOS number in the app first (plan issues 1 and 2, in `../plan/plan.html`).
The office, surveyor and technician ads can go to your own staff now, because they only ask people to try Demo mode.

Every description must carry the voice credit:

> Marathi AI voice: SYSPIN project, IISc Bangalore (CC BY 4.0).

**Link**: the QR codes and messages use the app address `https://all-india-elevators-company-aiec.ai.studio/`.
A short branded link is better (plan issue 9). Once you have one, run `python3 tools/qr_fs.py script/ads.json <layersDir> <your link>`, re-run the overlays and assembly steps, and replace `{link}` below.
If your link service can count clicks per link, make one link per role. That's how you'll see which ad works.

| File | Who | Post where | Ready-to-paste message |
|---|---|---|---|
| `aiec-studio-ad-s1-grahak.mp4` | Flat owners, societies, builders | WhatsApp Status, housing-society and builder groups, Reels, Shorts, Google Business Profile | तुमची लिफ्ट बसवण्याचं काम कुठपर्यंत आलं, हे आता फोनवर पाहा 🛗 ट्रक नकाशावर, टप्प्यानुसार पेमेंट, आणि अडचण आली तर लगेच मदत. खाते न बनवता आत्ताच पाहा: लिंक उघडा → डेमो मोड → क्लायंट 👉 {link} |
| `aiec-studio-ad-s2-surveyor.mp4` | Field surveyors, job seekers | Local job groups, your field staff | साइटवर उभं राहून लीड नोंदवा, GPS मुळे श्रेय तुमचंच ✅ प्रत्येक लीडचं कमिशन बँकेत जमा होईपर्यंत दिसतं. स्वतः पाहा: लिंक उघडा → डेमो मोड → सर्व्हेयर 👉 {link} |
| `aiec-studio-ad-s3-technician.mp4` | Installation teams, ITI groups | Technician and ITI WhatsApp groups, your installers | आजचं काम, साइटवर एका टॅपमध्ये चेक-इन, टप्प्याटप्प्याने SOP आणि फोटो पुरावा 🔧 तुमचं चांगलं काम कायम नोंदीत. स्वतः पाहा: लिंक उघडा → डेमो मोड → तंत्रज्ञ 👉 {link} |
| `aiec-studio-ad-s4-supplier.mp4` | Machine, cabin and rail suppliers | Direct WhatsApp to each supplier, industry groups, LinkedIn | ऑर्डरपासून पेमेंटपर्यंत सगळं एका ॲपमध्ये 📦 डील पक्की होताच खरेदी आदेश, उत्पादन आणि ट्रकची स्थिती, बँक संदर्भासह प्रत्येक पेमेंट. स्वतः पाहा: लिंक उघडा → डेमो मोड → पुरवठादार 👉 {link} |
| `aiec-studio-ad-s5-office.mp4` | Office staff, managers, partners | Your own team first, then business owner groups and LinkedIn | संपूर्ण व्यवसाय एका स्क्रीनवर 📊 लीड, कोटेशन, साइट, पुरवठा आणि पैसे; आपत्कालीन कॉल लगेच समोर; आठवण आपोआप. स्वतः पाहा: लिंक उघडा → डेमो मोड → मास्टर ॲडमिन 👉 {link} |

## Order

1. **Week 1, your own people:** send the office, surveyor and technician ads to your staff. Ask each person to try their role in Demo mode and tell you one thing that is wrong or unclear.
2. **Week 2, partners:** send the supplier ad directly to each supplier, the technician ad to installer and ITI groups, and the surveyor ad to local job groups.
3. **Week 3, customers:** post the customer ad everywhere: Status, groups, Reels, Shorts, Google Business Profile. Do this only after plan issues 1 and 2 are fixed.

## Measure every week

* Clicks per role link, if your short-link service counts them.
* Demo roles picked inside the app. This needs an analytics event (plan issue 12), and until it exists you are guessing.
* Enquiries and sign-ups that mention the video.

Keep the ad that brings the most demo opens per 100 views, then re-cut the weakest ad's first 3 seconds (the hook) and post it again.
