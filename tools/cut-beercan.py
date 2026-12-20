"""Cut the TOI-BOT's Feldschlösschen can and its explosion into assets/beercan.png.

The sheet (transparent background) has five flight frames on top, from a
plain can to a can on fire, and seven explosion frames below, from the
first spark to the last smoke. Frames are used as drawn and packed at three
pixels per game unit. Prints the frame table for toitoi.js:
[x, y, w, h, anchor x, anchor y] per frame, anchors in atlas pixels from
the frame's corner: the middle of the can, or the centre of the blast.

    python3 -I tools/cut-beercan.py sheet.webp assets/beercan.png
"""
import json, sys
import numpy as np
from PIL import Image

src, dst = sys.argv[1:3]
sheet = Image.open(src).convert('RGBA')
a = np.array(sheet)
DENSITY = 3
CAN, BOOM = .1, .2             # game units per sheet pixel: an 18 unit can, a 75 unit blast
rows = {'can': (40, 300), 'boom': (300, 580)}
cols = {'can': [(155, 338), (430, 656), (727, 1021), (1055, 1467), (1487, 1926)],
        'boom': [(85, 151), (203, 334), (363, 549), (566, 849), (862, 1250), (1277, 1615), (1632, 1944)]}
BLAST_Y = 470                  # the blasts share this centre line on the sheet

frames = []
for kind in ('can', 'boom'):
    y0, y1 = rows[kind]
    k = (CAN if kind == 'can' else BOOM) * DENSITY
    for x0, x1 in cols[kind]:
        x0, x1 = max(0, x0 - 8), min(a.shape[1], x1 + 8)
        al = a[y0:y1, x0:x1, 3]
        ys, xs = np.nonzero(al > 6)
        bx0, bx1, by0, by1 = x0 + xs.min(), x0 + xs.max() + 1, y0 + ys.min(), y0 + ys.max() + 1
        crop = a[by0:by1, bx0:bx1]
        if kind == 'can':
            # The middle of the can: its blue label, whatever trails behind.
            px = crop.astype(int)
            label = (px[..., 2] > px[..., 0] + 40) & (px[..., 3] > 200)
            ly, lx = np.nonzero(label)
            ax, ay = (lx.min() + lx.max()) / 2, (ly.min() + ly.max()) / 2
        else:
            ax, ay = (bx1 - bx0) / 2, BLAST_Y - by0
        im = Image.fromarray(crop, 'RGBA').convert('RGBa')
        im = im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS).convert('RGBA')
        frames.append((im, ax * k, ay * k))

pad = 2
width = sum(f[0].width + pad for f in frames[:5])
width = max(width, sum(f[0].width + pad for f in frames[5:]))
h0 = max(f[0].height for f in frames[:5])
height = h0 + pad + max(f[0].height for f in frames[5:])
atlas = Image.new('RGBA', (width, height))
table, x, y = [], 0, 0
for i, (im, ax, ay) in enumerate(frames):
    if i == 5:
        x, y = 0, h0 + pad
    atlas.paste(im, (x, y))
    table.append([x, y, im.width, im.height, round(ax, 1), round(ay, 1)])
    x += im.width + pad
atlas.save(dst, optimize=True)
print(json.dumps(table))
