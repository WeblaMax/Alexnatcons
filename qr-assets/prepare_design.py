#!/usr/bin/env python3
"""Pregătește imaginea de design pentru pagina /qr/ și scrie fișierul vCard.

Rulare (din rădăcina proiectului):   python3 qr-assets/prepare_design.py
Intrare : qr-assets/source/qr-design.png   (imaginea originală, 9:16)
Ieșire  : assets/qr/qr-design.webp  (principal, <400 KB)
          assets/qr/qr-design.jpg   (rezervă pentru browsere vechi)
          qr/alexnatconstruct.vcf   (contactul, cu logo mic)
Rezoluția originală se păstrează (nu se mărește)."""
import base64, io, os, textwrap
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'qr-assets', 'source', 'qr-design.png')
OUT = os.path.join(ROOT, 'assets', 'qr')
os.makedirs(OUT, exist_ok=True)

im = Image.open(SRC).convert('RGB')
print('imagine', im.size)

# WebP: cea mai mare calitate (<= 80) care încape sub 400 KB
for q in (80, 76, 72, 68, 64):
    p = os.path.join(OUT, 'qr-design.webp')
    im.save(p, 'WEBP', quality=q, method=6)
    if os.path.getsize(p) <= 400 * 1024:
        break
print('webp q=%d  %d KB' % (q, os.path.getsize(p) // 1024))
p = os.path.join(OUT, 'qr-design.jpg')
im.save(p, 'JPEG', quality=82, optimize=True, progressive=True)
print('jpg  %d KB' % (os.path.getsize(p) // 1024))

# logo mic pentru vCard (JPEG pe fundal alb, < 30 KB)
logo = Image.open(os.path.join(ROOT, 'assets', 'favicon-512.png')).convert('RGBA')
bg = Image.new('RGB', logo.size, 'white'); bg.paste(logo, mask=logo.split()[3])
bg = bg.resize((160, 160), Image.LANCZOS)
buf = io.BytesIO(); bg.save(buf, 'JPEG', quality=82, optimize=True)
photo = base64.b64encode(buf.getvalue()).decode()
print('photo %d bytes' % len(buf.getvalue()))

def fold(line):                                  # vCard 3.0: linii de max 75 caractere
    parts = textwrap.wrap(line, 75, drop_whitespace=False, break_long_words=True, break_on_hyphens=False)
    return '\r\n '.join(parts)

lines = [
    'BEGIN:VCARD', 'VERSION:3.0',
    'N:;Alexnatconstruct;;;', 'FN:Alexnatconstruct', 'ORG:ALEXNATCONS SRL',
    'TEL;TYPE=CELL,VOICE:+37360621387',
    'URL:https://alexnatcons.md/',
    'ADR;TYPE=WORK:;;str. Burebista 20;Ungheni;;MD-3602;Moldova',
    'GEO:47.191351;27.832085',
    'PHOTO;ENCODING=b;TYPE=JPEG:' + photo,
    'END:VCARD',
]
with open(os.path.join(ROOT, 'qr', 'alexnatconstruct.vcf'), 'w', encoding='utf-8', newline='') as f:
    f.write('\r\n'.join(fold(l) if l.startswith('PHOTO') else l for l in lines) + '\r\n')
print('vcf scris')
