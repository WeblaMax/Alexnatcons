#!/usr/bin/env python3
"""Generează codul QR (static, local, fără servicii externe) pentru flyer.

Rulare (din rădăcina proiectului):   python3 qr-assets/generate_qr.py
Necesită:  pip install qrcode pillow reportlab
Ieșire în qr-assets/:  qr-alexnatcons.svg  (tipar, vectorial)
                       qr-alexnatcons.png  (2000x2000)
                       qr-alexnatcons-print.pdf (vectorial, 50x50 mm)
Corecție de erori H; logo în centru (<= 20% din lățimea codului) pe pătrat alb;
module aproape negre pe alb; margine albă de 4 module."""
import base64, io, os
import qrcode
from qrcode.constants import ERROR_CORRECT_H
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'qr-assets')
URL = 'https://alexnatcons.md/qr/?utm_source=flyer&utm_medium=print&utm_campaign=flyer'
DARK = '#161a1e'          # gri carbon foarte închis
QUIET = 4                 # margine, în module
LOGO_FRAC = 0.16          # lățimea logo-ului, din lățimea codului (fără margine)
PAD_FRAC = 0.015         # pătratul alb depășește logo-ul cu atât, pe fiecare parte

qr = qrcode.QRCode(error_correction=ERROR_CORRECT_H, border=0, box_size=1)
qr.add_data(URL, optimize=0)
qr.make(fit=True)
M = qr.get_matrix()
N = len(M)
TOTAL = N + 2 * QUIET
print('versiunea %d, %dx%d module, total cu margine %d' % (qr.version, N, N, TOTAL))

# logo: PNG pe fundal alb
logo = Image.open(os.path.join(ROOT, 'assets', 'favicon-512.png')).convert('RGBA')
flat = Image.new('RGB', logo.size, 'white'); flat.paste(logo, mask=logo.split()[3])
flat = flat.resize((384, 384), Image.LANCZOS)
buf = io.BytesIO(); flat.save(buf, 'PNG', optimize=True)
logo_png = buf.getvalue()

logo_w = N * LOGO_FRAC
box_w = logo_w + 2 * N * PAD_FRAC            # pătratul alb
cx = TOTAL / 2
box_x = cx - box_w / 2
logo_x = cx - logo_w / 2
print('logo = %.1f%% din lățimea codului, pătrat alb = %.1f%%' % (100 * logo_w / N, 100 * box_w / N))

# --- SVG ---
rects = []
for y, row in enumerate(M):
    x = 0
    while x < N:
        if row[x]:
            s = x
            while x < N and row[x]:
                x += 1
            rects.append('M%d %dh%dv1h-%dz' % (s + QUIET, y + QUIET, x - s, x - s))
        else:
            x += 1
svg = ('<?xml version="1.0" encoding="UTF-8"?>\n'
       '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" '
       'viewBox="0 0 %d %d" width="%d" height="%d" shape-rendering="crispEdges">\n'
       '<title>Cod QR ALEXNATCONS</title>\n'
       '<rect width="%d" height="%d" fill="#ffffff"/>\n'
       '<path fill="%s" d="%s"/>\n'
       '<rect x="%.3f" y="%.3f" width="%.3f" height="%.3f" fill="#ffffff"/>\n'
       '<image x="%.3f" y="%.3f" width="%.3f" height="%.3f" xlink:href="data:image/png;base64,%s"/>\n'
       '</svg>\n') % (TOTAL, TOTAL, 600, 600, TOTAL, TOTAL, DARK, ''.join(rects),
                      box_x, box_x, box_w, box_w, logo_x, logo_x, logo_w, logo_w,
                      base64.b64encode(logo_png).decode())
open(os.path.join(OUT, 'qr-alexnatcons.svg'), 'w', encoding='utf-8').write(svg)

# --- PNG 2000x2000 (module întregi, centrat) ---
SIZE = 2000
px = SIZE // TOTAL
img = Image.new('RGB', (SIZE, SIZE), 'white')
off = (SIZE - px * TOTAL) // 2
pix = Image.new('RGB', (px * TOTAL, px * TOTAL), 'white')
from PIL import ImageDraw
d = ImageDraw.Draw(pix)
for y, row in enumerate(M):
    for x, v in enumerate(row):
        if v:
            d.rectangle([(x + QUIET) * px, (y + QUIET) * px, (x + QUIET + 1) * px - 1, (y + QUIET + 1) * px - 1], fill=DARK)
bx0 = int(round(box_x * px)); bx1 = int(round((box_x + box_w) * px))
d.rectangle([bx0, bx0, bx1, bx1], fill='white')
lw = int(round(logo_w * px)); lx = int(round(logo_x * px))
pix.paste(flat.resize((lw, lw), Image.LANCZOS), (lx, lx))
img.paste(pix, (off, off))
img.save(os.path.join(OUT, 'qr-alexnatcons.png'), 'PNG', optimize=True)
print('png %dx%d, modul = %d px' % (SIZE, SIZE, px))

# --- PDF vectorial 50x50 mm ---
try:
    from reportlab.pdfgen import canvas
    from reportlab.lib.units import mm
    from reportlab.lib.utils import ImageReader
    S = 50 * mm; k = S / TOTAL
    c = canvas.Canvas(os.path.join(OUT, 'qr-alexnatcons-print.pdf'), pagesize=(S, S))
    c.setTitle('Cod QR ALEXNATCONS'); c.setFillColorRGB(1, 1, 1); c.rect(0, 0, S, S, stroke=0, fill=1)
    c.setFillColor(DARK)
    for y, row in enumerate(M):
        for x, v in enumerate(row):
            if v:
                c.rect((x + QUIET) * k, S - (y + QUIET + 1) * k, k + 0.02, k + 0.02, stroke=0, fill=1)
    c.setFillColorRGB(1, 1, 1); c.rect(box_x * k, S - (box_x + box_w) * k, box_w * k, box_w * k, stroke=0, fill=1)
    c.drawImage(ImageReader(io.BytesIO(logo_png)), logo_x * k, S - (logo_x + logo_w) * k, logo_w * k, logo_w * k)
    c.showPage(); c.save(); print('pdf scris')
except ImportError:
    print('reportlab lipsește: PDF omis')
print('link codat:', URL)
print('mărime minimă recomandată: %.1f mm (modul 0,40 mm)' % (TOTAL * 0.40))
