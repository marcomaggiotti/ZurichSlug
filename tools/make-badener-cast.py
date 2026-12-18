#!/usr/bin/env python3
"""Tailor the Badenerstrasse cast from the street thugs.

The four bruisers in assets/thugs.png keep their faces, poses and outlines.
Only their clothes change colour, pixel by pixel, so the shop staff and the
biker gang match the painted art of the first level.

    python3 tools/make-badener-cast.py

writes assets/badener.png (half the size of the thug sheet):
  row 0-1, columns 0-3: Coop, Migros, butcher, Kaneko biker (idle, punch)
  row 2-3, columns 0-3: three more bikers and a spare Migros cashier
"""
import colorsys
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'assets', 'thugs.png')
OUT = os.path.join(ROOT, 'assets', 'badener.png')

# Column ranges and the waist line of each figure in the idle (top) and punch
# (bottom) rows, measured on the source sheet.
COLUMNS = [(0, 422), (380, 798), (760, 1182), (1150, 1536)]
WAIST = [(300, 860), (276, 800), (330, 850), (290, 840)]
ROW_SPLIT = 590


def hsv(arr):
    r, g, b = arr[..., 0], arr[..., 1], arr[..., 2]
    mx = np.max(arr[..., :3], axis=-1)
    mn = np.min(arr[..., :3], axis=-1)
    d = mx - mn
    h = np.zeros_like(mx)
    m = d > 1e-6
    rm = m & (mx == r)
    gm = m & (mx == g) & ~rm
    bm = m & ~rm & ~gm
    h[rm] = ((g - b)[rm] / d[rm]) % 6
    h[gm] = (b - r)[gm] / d[gm] + 2
    h[bm] = (r - g)[bm] / d[bm] + 4
    h = h * 60
    s = np.where(mx > 0, d / np.maximum(mx, 1e-6), 0)
    return h, s, mx


def from_hsv(h, s, v):
    h = (h % 360) / 60
    i = np.floor(h).astype(int) % 6
    f = h - np.floor(h)
    p = v * (1 - s)
    q = v * (1 - s * f)
    t = v * (1 - s * (1 - f))
    out = np.zeros(h.shape + (3,))
    for k, (a, b, c) in enumerate([(v, t, p), (q, v, p), (p, v, t), (p, q, v), (t, p, v), (v, p, q)]):
        sel = i == k
        out[sel, 0] = a[sel]
        out[sel, 1] = b[sel]
        out[sel, 2] = c[sel]
    return out


def region(shape, col, part):
    """Boolean mask for one figure: part is 'top' or 'bottom' half of the body."""
    H, Wd = shape
    yy, xx = np.mgrid[0:H, 0:Wd]
    x0, x1 = COLUMNS[col]
    inside = (xx >= x0) & (xx < x1)
    idle = yy < ROW_SPLIT
    waist = np.where(idle, WAIST[col][0], WAIST[col][1])
    if part == 'top':
        return inside & (yy < waist)
    if part == 'bottom':
        return inside & (yy >= waist)
    return inside


def tint(img, mask, hue=None, sat=None, val=None, sat_mul=1.0, val_mul=1.0, val_add=0.0):
    h, s, v = hsv(img)
    nh = np.where(mask, hue if hue is not None else h, h)
    ns = np.where(mask, np.clip((sat if sat is not None else s) * sat_mul, 0, 1), s)
    nv = np.where(mask, np.clip((val if val is not None else v) * val_mul + val_add, 0, 1), v)
    rgb = from_hsv(nh, ns, nv)
    img[..., :3] = np.where(mask[..., None], rgb, img[..., :3])


def garment(img, col, part, hues, smin=.2, vmin=.06):
    h, s, v = hsv(img)
    m = region(img.shape[:2], col, part) & (img[..., 3] > .5) & (s >= smin) & (v >= vmin)
    sel = np.zeros_like(m)
    for lo, hi in hues:
        sel |= (h >= lo) & (h <= hi) if lo <= hi else (h >= lo) | (h <= hi)
    return m & sel


def tailor(src, cast):
    img = src.copy()
    sheet = img.shape[:2]
    for col, kind in enumerate(cast):
        top = region(sheet, col, 'top')
        bottom = region(sheet, col, 'bottom')
        opaque = img[..., 3] > .5
        if kind == 'coop':
            # Green bomber becomes the anthracite Coop jacket.
            m = garment(img, 0, 'top', [(55, 170)], smin=.15)
            tint(img, m, hue=225, sat=.12, val_mul=.75, val_add=.04)
        elif kind == 'migros':
            # Red tracksuit: orange Migros top, charcoal trousers.
            m = garment(img, 1, 'top', [(330, 25)], smin=.5)
            tint(img, m, hue=24, sat_mul=1.15, val_mul=1.12, val_add=.04)
            m = garment(img, 1, 'bottom', [(320, 25)], smin=.35)
            tint(img, m, hue=225, sat=.18, val_mul=.42)
        elif kind == 'metzg':
            # Yellow puffer becomes a white butcher's apron.
            m = garment(img, 2, 'top', [(30, 70)], smin=.3)
            tint(img, m, hue=210, sat=.05, val_mul=.35, val_add=.62)
        elif kind == 'biker':
            # Red leather racing jacket for the bike gang.
            hues = {0: [(55, 170)], 1: [(330, 25)], 2: [(30, 70)], 3: [(180, 300)]}[col]
            m = garment(img, col, 'top', hues, smin=.08 if col == 3 else .5 if col == 1 else .2)
            tint(img, m, hue=356, sat=.82, val_mul=1.25, val_add=.05)
            if col in (1, 2):
                m = garment(img, col, 'bottom', [(0, 360)], smin=.05)
                tint(img, m, hue=230, sat=.25, val_mul=.45)
        elif kind == 'biker-black':
            m = garment(img, col, 'all', [(325, 6)], smin=.5)
            tint(img, m, hue=350, sat=.35, val_mul=.32)
        elif kind == 'biker-white':
            hues = {0: [(55, 170)], 1: [(330, 25)], 2: [(30, 70)], 3: [(180, 300)]}[col]
            m = garment(img, col, 'top', hues, smin=.08 if col == 3 else .2)
            tint(img, m, hue=205, sat=.06, val_mul=.4, val_add=.58)
    return img


def badge(draw, x, y, size, text, bg, fg, font):
    draw.rounded_rectangle([x - size, y - size, x + size, y + size], radius=size // 4, fill=bg)
    draw.text((x, y + 1), text, fill=fg, font=font, anchor='mm')


def main():
    src = np.asarray(Image.open(SRC).convert('RGBA')).astype(float) / 255
    staff = tailor(src, ['coop', 'migros', 'metzg', 'biker'])
    gang = tailor(src, ['biker', 'biker-black', 'biker', 'biker-white'])
    top = Image.fromarray((staff * 255).astype(np.uint8))
    low = Image.fromarray((gang * 255).astype(np.uint8))
    try:
        font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 34)
        small = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 26)
    except OSError:
        font = small = ImageFont.load_default()
    d = ImageDraw.Draw(top)
    # Chest patches, placed by eye on the idle and punch frames.
    for (x, y) in [(160, 210), (148, 760)]:
        d.rounded_rectangle([x - 34, y - 13, x + 34, y + 13], radius=6, fill='#2d3038')
        d.text((x, y + 1), 'coop', fill='#ff6a00', font=small, anchor='mm')
    for (x, y) in [(555, 210), (528, 740)]:
        badge(d, x, y, 18, 'M', '#ffffff', '#ff6a00', font)
    # Butcher: a red stripe and a few stains on the apron.
    for (x, y, r) in [(905, 250, 9), (940, 300, 6), (880, 330, 7), (880, 760, 8), (920, 800, 6)]:
        d.ellipse([x - r, y - r, x + r, y + r], fill='#b3121f')
    sheet = Image.new('RGBA', (1536, 2048), (0, 0, 0, 0))
    sheet.paste(top, (0, 0))
    sheet.paste(low, (0, 1024))
    sheet = sheet.resize((768, 1024), Image.LANCZOS)
    sheet.save(OUT, optimize=True)
    print('wrote', OUT, os.path.getsize(OUT), 'bytes')


if __name__ == '__main__':
    main()
