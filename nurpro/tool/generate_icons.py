#!/usr/bin/env python3
"""Draws the Nurpro launcher icon (purple→pink gradient, play + spark) for Android and iOS."""
import os
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.join(os.path.dirname(__file__), '..')


def icon(size, rounded=True):
    s = 1024
    img = Image.new('RGBA', (s, s))
    px = img.load()
    a, b = (0x7B, 0x2F, 0xF7), (0xF1, 0x07, 0xA3)
    for y in range(s):
        for x in range(s):
            t = (x + y) / (2 * s)
            px[x, y] = tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3)) + (255,)
    # soft glow
    glow = Image.new('RGBA', (s, s), (0, 0, 0, 0))
    ImageDraw.Draw(glow).ellipse((180, 120, 860, 800), fill=(255, 255, 255, 70))
    img = Image.alpha_composite(img, glow.filter(ImageFilter.GaussianBlur(120)))
    d = ImageDraw.Draw(img)
    # "N"-shaped play mark: play triangle with a cut
    d.polygon([(370, 270), (370, 754), (780, 512)], fill=(255, 255, 255, 255))
    d.polygon([(370, 470), (370, 560), (520, 512)], fill=(0xB0, 0x1B, 0xCD, 255))
    # spark
    d.ellipse((740, 220, 800, 280), fill=(255, 216, 107, 255))
    if rounded:
        mask = Image.new('L', (s, s), 0)
        ImageDraw.Draw(mask).rounded_rectangle((0, 0, s, s), radius=230, fill=255)
        img.putalpha(mask)
    return img.resize((size, size), Image.LANCZOS)


android = {'mdpi': 48, 'hdpi': 72, 'xhdpi': 96, 'xxhdpi': 144, 'xxxhdpi': 192}
for k, v in android.items():
    icon(v).save(os.path.join(ROOT, f'android/app/src/main/res/mipmap-{k}/ic_launcher.png'))

ios = os.path.join(ROOT, 'ios/Runner/Assets.xcassets/AppIcon.appiconset')
for f in os.listdir(ios):
    if f.endswith('.png'):
        dim = float(f.split('-')[-1].split('x')[0])
        scale = int(f.split('@')[1][0])
        icon(int(round(dim * scale)), rounded=False).convert('RGB').save(os.path.join(ios, f))
icon(512).save(os.path.join(ROOT, 'assets/branding/icon.png'))
print('icons written')
