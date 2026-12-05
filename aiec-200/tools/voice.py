"""Make one Marathi narration WAV per scene with the free SYSPIN VITS voice (CC-BY-4.0).
Usage: python voice.py <script.json> <modelDir> <modelFile> <outDir> [tempo]
The model reads Devanagari only, so English words and digits are spelled out in Marathi first.
tempo < 1 slows the speech without changing pitch (default 0.92 for clear instructions)."""
import json, os, re, subprocess, sys
import numpy as np, torch, soundfile as sf

script_path, model_dir, model_file, out_dir = sys.argv[1:5]
tempo = float(sys.argv[5]) if len(sys.argv) > 5 else 0.92
os.makedirs(out_dir, exist_ok=True)

SAY = {  # how the voice should pronounce non-Devanagari words
    'AIEC': 'ए आय ई सी', 'OS': 'ओ एस', 'QC': 'क्यू सी', 'PIN': 'पिन', 'WhatsApp': 'व्हॉट्सॲप',
    'EN': 'ई एन', 'SOS': 'एस ओ एस', 'GST': 'जी एस टी', 'AMC': 'ए एम सी', 'OTP': 'ओ टी पी', 'GPS': 'जी पी एस',
    'mm': 'मिलिमीटर', 'IS': 'आय एस', 'QR': 'क्यू आर', 'UPI': 'यू पी आय', 'UTR': 'यू टी आर', 'CSV': 'सी एस व्ही', 'EMI': 'ई एम आय',
    'GSTIN': 'जी एस टी आय एन', 'KYC': 'के वाय सी', 'MRL': 'एम आर एल', 'ARD': 'ए आर डी', 'SLA': 'एस एल ए', 'PDF': 'पी डी एफ',
    'IFSC': 'आय एफ एस सी', 'PAN': 'पॅन', 'SMS': 'एस एम एस', 'ID': 'आय डी', 'Google': 'गूगल', 'AI': 'ए आय', 'KPI': 'के पी आय',
    'CRM': 'सी आर एम', 'SOP': 'एस ओ पी', 'ITI': 'आय टी आय', 'DND': 'डी एन डी', 'Cr': 'कोटी', 'L': 'लाख', 'km': 'किलोमीटर',
    'Demo': 'डेमो', 'Admin': 'ॲडमिन',
}
NUM = ['शून्य', 'एक', 'दोन', 'तीन', 'चार', 'पाच', 'सहा', 'सात', 'आठ', 'नऊ', 'दहा']
W100 = ('शून्य एक दोन तीन चार पाच सहा सात आठ नऊ दहा अकरा बारा तेरा चौदा पंधरा सोळा सतरा अठरा एकोणीस वीस एकवीस बावीस तेवीस चोवीस '
        'पंचवीस सव्वीस सत्तावीस अठ्ठावीस एकोणतीस तीस एकतीस बत्तीस तेहतीस चौतीस पस्तीस छत्तीस सदतीस अडतीस एकोणचाळीस चाळीस एक्केचाळीस '
        'बेचाळीस त्रेचाळीस चव्वेचाळीस पंचेचाळीस सेहेचाळीस सत्तेचाळीस अठ्ठेचाळीस एकोणपन्नास पन्नास एक्कावन्न बावन्न त्रेपन्न चोपन्न पंचावन्न '
        'छप्पन्न सत्तावन्न अठ्ठावन्न एकोणसाठ साठ एकसष्ट बासष्ट त्रेसष्ट चौसष्ट पासष्ट सहासष्ट सदुसष्ट अडुसष्ट एकोणसत्तर सत्तर एक्काहत्तर '
        'बाहत्तर त्र्याहत्तर चौऱ्याहत्तर पंच्याहत्तर शहात्तर सत्याहत्तर अठ्ठ्याहत्तर एकोणऐंशी ऐंशी एक्याऐंशी ब्याऐंशी त्र्याऐंशी चौऱ्याऐंशी '
        'पंच्याऐंशी शहाऐंशी सत्याऐंशी अठ्ठ्याऐंशी एकोणनव्वद नव्वद एक्याण्णव ब्याण्णव त्र्याण्णव चौऱ्याण्णव पंच्याण्णव शहाण्णव सत्याण्णव '
        'अठ्ठ्याण्णव नव्व्याण्णव').split()
def words(n):
    """Marathi number words (Indian grouping: हजार, लाख)."""
    if n < 100: return W100[n]
    out = []
    for unit, size in (('लाख', 100000), ('हजार', 1000)):
        if n >= size: out.append(f'{words(n // size)} {unit}'); n %= size
    if n >= 100: out.append('शंभर' if n == 100 else ('एकशे' if n < 200 else W100[n // 100] + 'शे')); n = 0 if n == 100 else n % 100
    if n: out.append(W100[n])
    return ' '.join(out)
def number(m):
    d = m.group(0)
    if len(d) > 7 or (len(d) > 1 and d[0] == '0'): return ' '.join(NUM[int(ch)] for ch in d)   # phone numbers, codes: digit by digit
    return words(int(d))
def speakable(text):
    text = re.sub(r'[A-Za-z]+', lambda m: SAY.get(m.group(0), m.group(0)), text)
    text = re.sub(r'(?<=\d),(?=\d)', '', text).replace('%', ' टक्के').replace('₹', 'रुपये ')
    text = re.sub(r'\b1\.5\b', 'दीड', text).replace('१.५', 'दीड')
    text = re.sub(r'(\d+)\.(\d+)', lambda m: m.group(1) + ' पॉइंट ' + ' '.join(m.group(2)), text)
    text = re.sub(r'[०-९]', lambda m: str('०१२३४५६७८९'.index(m.group(0))), text)   # Devanagari digits -> ASCII, then spelled out
    text = re.sub(r'\d+', number, text)
    left = re.findall(r'[A-Za-z]+', text)
    if left: print('  warning: no pronunciation for', left)
    return text

sys.path.insert(0, model_dir)  # extra.py ships with the model (stdlib-only tokenizer helpers)
from extra import TTSTokenizer, VitsConfig, CharactersConfig, VitsCharacters
letters = open(os.path.join(model_dir, 'chars.txt'), encoding='utf-8').read().strip('\n')
config = VitsConfig(text_cleaner='multilingual_cleaners', characters=CharactersConfig(
    characters_class=VitsCharacters, pad='<PAD>', eos='<EOS>', bos='<BOS>', blank='<BLNK>',
    characters=letters, punctuations="!¡'(),-.:;¿? ", phonemes=None))
tok, config = TTSTokenizer.init_from_config(config)
net = torch.jit.load(os.path.join(model_dir, model_file))
torch.set_num_threads(4)
SR = 22050

def synth(sentence):
    ids = torch.from_numpy(np.array(tok.text_to_ids(sentence))).unsqueeze(0)
    with torch.no_grad():
        return net(ids).squeeze().cpu().numpy().astype(np.float32)

script = json.load(open(script_path, encoding='utf-8'))
report = {}
for ch in script['chapters']:
    for sc in ch['scenes']:
        text = speakable(sc['narration'])
        parts = []
        for s in [x.strip() for x in re.split(r'(?<=[.!?।])\s+', text) if x.strip()]:
            parts += [synth(s), np.zeros(int(SR * 0.32), np.float32)]
        audio = np.concatenate([np.zeros(int(SR * 0.15), np.float32)] + parts)
        raw = os.path.join(out_dir, f"{sc['id']}.raw.wav"); sf.write(raw, audio, SR)
        out = os.path.join(out_dir, f"{sc['id']}.wav")
        # slow slightly, even out loudness, 48 kHz stereo for the video
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', raw, '-af',
                        f'atempo={tempo},loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000', '-ac', '2', out], check=True)
        os.remove(raw)
        d = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', out]))
        report[sc['id']] = round(d, 2)
        print(f"{sc['id']}: {d:.1f}s")
json.dump(report, open(os.path.join(out_dir, 'durations.json'), 'w'), indent=1)
print(f'total {sum(report.values()) / 60:.1f} min')
