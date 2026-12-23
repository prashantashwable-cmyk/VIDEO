"""Make the clearly labelled sample photo that Chromium's fake camera shows during recording.

The surveyor's lead form only accepts photos from the live camera (anti-fraud). For the tutorial the
recorder points Chromium's fake camera at this picture, so the three captured photos are honest
"sample photo" cards rather than pretend site photos.

usage: python3 sample_photo.py <out.y4m>     (also writes <out>.png next to it)
"""
import os
import subprocess
import sys

from PIL import Image, ImageDraw, ImageFont

FONT = os.path.join(os.path.dirname(__file__), '..', '..', 'aiec-video', 'assets', 'fonts', 'Mukta-Bold.ttf')
W, H = 640, 480


def main(out):
    im = Image.new('RGB', (W, H))
    d = ImageDraw.Draw(im)
    for y in range(H):                                   # soft sky
        t = y / H
        d.line([(0, y), (W, y)], fill=(int(205 - 40 * t), int(222 - 30 * t), int(236 - 20 * t)))
    d.rectangle([0, 392, W, H], fill=(120, 124, 120))     # road
    # a plain four-storey building with a lift shaft column
    d.rectangle([170, 110, 470, 392], fill=(236, 228, 212), outline=(150, 140, 120), width=3)
    d.rectangle([300, 110, 340, 392], fill=(214, 204, 186))
    for fl in range(4):
        y = 130 + fl * 64
        for x in (190, 240, 360, 410):
            d.rectangle([x, y, x + 36, y + 36], fill=(150, 176, 196), outline=(120, 130, 140), width=2)
    d.rectangle([302, 330, 338, 392], fill=(120, 96, 70))    # entrance
    # label band
    d.rectangle([0, 0, W, 64], fill=(18, 54, 44))
    f = ImageFont.truetype(FONT, 34)
    txt = 'नमुना फोटो · डेमो'
    w = d.textlength(txt, font=f)
    d.text(((W - w) / 2, 8), txt, font=f, fill=(244, 226, 190))
    png = os.path.splitext(out)[0] + '.png'
    im.save(png)
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-loop', '1', '-i', png, '-t', '2', '-r', '15',
                    '-pix_fmt', 'yuv420p', out], check=True)
    print(out)


if __name__ == '__main__':
    main(sys.argv[1])
