"""Tailors the hand-drawn bodyguard and the woman from the pickpocket sheet
into UBS bankers for the Limmat level, and writes assets/bankers.png.

Run from the game folder:  python3 tools/make-banker-cast.py
  The bodyguard (claus-sprites.png) keeps his black suit and sunglasses;
  his lilac tie and pocket square turn UBS red.
  The woman (pickpocket.png) trades the cyan jacket for a navy blazer, the
  pink dress for a charcoal one, and her scrunchie turns red too.
It prints the frame table that limmatart.js keeps:
  name: [x, y, w, h, foot x, foot y, units per pixel]
"""
import json, sys
import numpy as np
from PIL import Image
from scipy import ndimage

HALF = .5                     # the sheet is stored at half the source size
STANDING = 36                 # game units from boots to the top of the head

guard = Image.open('assets/claus-sprites.png').convert('RGBA')
woman = Image.open('assets/pickpocket.png').convert('RGBA')
FRAMES = {
    # name: (sheet, source box, which foot carries the weight 0..1 across)
    'banker_ride':  (guard, (124, 572, 399, 997), .5),
    'banker_step':  (guard, (592, 573, 885, 997), .5),
    'banker_throw': (guard, (1015, 594, 1484, 996), .62),
    'bankerin_ride':  (woman, (150, 15, 332, 478), .5),
    'bankerin_throw': (woman, (43, 564, 516, 990), .42),
    'bankerin_ko':    (woman, (1038, 667, 1504, 990), .45),
}


def hsv(img):
    a = np.array(img.convert('RGB').convert('HSV')).astype(float)
    return a[..., 0] * 360 / 255, a[..., 1] / 255, a[..., 2] / 255


def ramp(lum, stops):
    """Map 0..1 luminance onto a dark-to-light list of colours."""
    stops = np.array(stops, float)
    t = np.clip(lum, 0, 1) * (len(stops) - 1)
    lo = np.floor(t).astype(int); hi = np.minimum(lo + 1, len(stops) - 1)
    f = (t - lo)[..., None]
    return stops[lo] * (1 - f) + stops[hi] * f


def recolor(img, mask, stops, gain=1.0):
    a = np.array(img).astype(float)
    lum = (a[..., :3] @ np.array([.3, .55, .15])) / 255 * gain
    a[mask, :3] = ramp(lum, stops)[mask]
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGBA')


UBS_RED = [(40, 0, 6), (120, 0, 16), (200, 4, 28), (236, 30, 50), (255, 120, 130)]
NAVY = [(6, 8, 22), (14, 22, 52), (28, 44, 96), (58, 84, 150), (150, 176, 230)]
CHARCOAL = [(14, 14, 20), (34, 34, 44), (60, 62, 76), (98, 100, 118), (180, 184, 200)]


def tailor_guard(img):
    h, s, v = hsv(img)
    alpha = np.array(img)[..., 3] > 128
    inside = ndimage.distance_transform_edt(alpha) > 9        # not the rim light
    lilac = (h > 245) & (h < 305) & (s > .16) & (v > .62) & inside
    return recolor(img, lilac, UBS_RED, 1.25)


def tailor_woman(img):
    h, s, v = hsv(img)
    alpha = np.array(img)[..., 3] > 128
    jacket = (h > 170) & (h < 205) & (s > .3) & alpha
    dress = (h > 300) & (h < 345) & (s > .45) & (v > .3) & alpha
    img = recolor(img, jacket, NAVY, 1.1)
    img = recolor(img, dress, CHARCOAL, 1.2)
    return img


def cut(sheet, box, foot):
    img = sheet.crop(box)
    a = np.array(img)
    a[a[..., 3] < 40] = 0                                     # drop the faint halo
    img = Image.fromarray(a, 'RGBA')
    img = tailor_guard(img) if sheet is guard else tailor_woman(img)
    img = img.resize((round(img.width * HALF), round(img.height * HALF)), Image.LANCZOS)
    ys, xs = np.nonzero(np.array(img)[..., 3] > 100)
    bottom = ys.max() + 1
    feet = xs[ys > bottom - 12]
    fx = feet.min() + (feet.max() - feet.min()) * foot
    return img, fx, bottom


if __name__ == '__main__':
    parts = {name: cut(sheet, box, foot) for name, (sheet, box, foot) in FRAMES.items()}
    # Both bankers stand STANDING units tall in their riding pose.
    k_guard = STANDING / parts['banker_ride'][0].height
    k_woman = STANDING / parts['bankerin_ride'][0].height
    width = sum(p[0].width + 2 for p in parts.values())
    height = max(p[0].height for p in parts.values())
    sheet = Image.new('RGBA', (width, height), (0, 0, 0, 0))
    meta, x = {}, 0
    for name, (img, fx, fy) in parts.items():
        sheet.paste(img, (x, 0))
        k = k_woman if name.startswith('bankerin') else k_guard
        meta[name] = [x, 0, img.width, img.height, round(float(fx), 1), int(fy), round(k, 4)]
        x += img.width + 2
    sheet.save(sys.argv[1] if len(sys.argv) > 1 else 'assets/bankers.png')
    print(json.dumps(meta, separators=(',', ':')))
