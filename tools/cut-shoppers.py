"""Cut the Coop / Migros / ZFC character sheet into assets/shoppers.png.

The sheet is six columns (Coop m/f, Migros m/f, ZFC m/f) by four rows
(standing and running in the work outfit, then standing and running in
the hoodie outfit) on a black background. Each figure is matted off the
black, used as drawn, and packed at half size. Prints the frame table for
cast.js: [x, y, w, h, pivot, hip] per frame, row-major like the sheet.

    python3 -I tools/cut-shoppers.py sheet.webp assets/shoppers.png
"""
import json, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd

src, dst = sys.argv[1], sys.argv[2]
a = np.array(Image.open(src).convert('RGB'))
m = a.astype(int).max(2)
cols = [(8, 209), (209, 398), (398, 598), (598, 795), (795, 1003), (1003, 1199)]
rows = [(108, 488), (488, 762), (762, 1115), (1115, 1312)]
cells = []
for r, (y0, y1) in enumerate(rows):
    for c, (x0, x1) in enumerate(cols):
        X0, X1 = max(0, x0 - 30), min(a.shape[1], x1 + 30)
        fg = m[y0:y1, X0:X1] > 16
        # Keep the pieces whose centre lies in this column; outlines break
        # figures into several pieces, so join them with a small dilation.
        big = nd.binary_dilation(fg, iterations=3)
        lab, _ = nd.label(big)
        keep = np.zeros_like(fg)
        for i, s in enumerate(nd.find_objects(lab)):
            if (lab[s] == i + 1).sum() > 400 and x0 <= (s[1].start + s[1].stop) / 2 + X0 < x1:
                keep |= lab == i + 1
        mask = nd.binary_fill_holes(nd.binary_closing(fg & keep, iterations=2) & keep)
        ys, xs = np.nonzero(mask)
        b = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)
        rgba = np.dstack([a[y0:y1, X0:X1], (mask * 255).astype(np.uint8)])[b[1]:b[3], b[0]:b[2]]
        mk = mask[b[1]:b[3], b[0]:b[2]]
        h = mk.shape[0]
        # Pivot: the middle of the feet when standing, of the hips when running.
        band = mk[int(h * .93):] if r % 2 == 0 else mk[int(h * .45):int(h * .65)]
        pivot = float(np.nonzero(band)[1].mean() / mk.shape[1])
        # Hip: the top of the gap between the legs (standing only).
        hip = 0.0
        if r % 2 == 0:
            for y in range(int(h * .9), int(h * .4), -1):
                runs = np.diff(np.r_[0, mk[y].astype(int), 0])
                if (runs == 1).sum() < 2:
                    hip = y / h
                    break
        im = Image.fromarray(rgba, 'RGBA')
        im = im.resize((round(im.width / 2), round(im.height / 2)), Image.LANCZOS)
        cells.append((im, round(pivot, 3), round(hip, 3)))

pad = 2
row_h = [max(cells[r * 6 + c][0].height for c in range(6)) for r in range(4)]
width = max(sum(cells[r * 6 + c][0].width + pad for c in range(6)) for r in range(4))
atlas = Image.new('RGBA', (width, sum(row_h) + pad * 4))
table, y = [], 0
for r in range(4):
    x = 0
    for c in range(6):
        im, pivot, hip = cells[r * 6 + c]
        atlas.paste(im, (x, y))
        table.append([x, y, im.width, im.height, pivot, hip])
        x += im.width + pad
    y += row_h[r] + pad
atlas.save(dst, optimize=True)
print(json.dumps(table))
