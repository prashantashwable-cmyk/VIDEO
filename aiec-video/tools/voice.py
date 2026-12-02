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
    'QR': 'क्यू आर', 'UPI': 'यू पी आय', 'UTR': 'यू टी आर', 'CSV': 'सी एस व्ही', 'EMI': 'ई एम आय',
}
NUM = ['शून्य', 'एक', 'दोन', 'तीन', 'चार', 'पाच', 'सहा', 'सात', 'आठ', 'नऊ', 'दहा']

def speakable(text):
    text = re.sub(r'[A-Za-z]+', lambda m: SAY.get(m.group(0), m.group(0)), text)
    text = re.sub(r'\d+', lambda m: ' '.join(NUM[int(ch)] for ch in m.group(0)) if len(m.group(0)) > 2 or int(m.group(0)) > 10
                  else NUM[int(m.group(0))], text)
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
