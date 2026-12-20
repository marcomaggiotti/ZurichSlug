"""Cut the TOI-BOT sprite sheet into assets/toibot.png.

The sheet (black background, robot facing left) has labelled rows: idle,
walk, run, machine gun and the Feldschlösschen belly cannon, then the can
and its explosion (those two come from assets/beercan.png instead). Each
frame is used as drawn: the robot, plus the bits that fly off it (muzzle
flash, shells, dust). Frames are anchored on the red siren and on the row's
ground line, so nothing jitters.

In the cannon row the drawn can flies out backwards (to the right, while
the robot faces left) and runs over frames 6-8, so frames 6 and 7 are left
out (the game shoots its own can forwards) and the can is painted off frame
8 with the matching gun arm from frame 9.

Prints the frame table for toitoi.js: per animation a list of
[x, y, w, h, anchor x, anchor y] in atlas pixels, and under "sign" the
readable TOI TOI patch for each frame (see below).

    python3 -I tools/cut-toibot.py sheet.webp assets/toibot.png
"""
import json, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd

src, dst = sys.argv[1:3]
a = np.array(Image.open(src).convert('RGB'))
m = a.astype(int).max(2)
# Row bands between the purple rules, and where the labels end.
rows = {'idle': (0, 166, 140), 'walk': (172, 320, 140), 'run': (327, 471, 130),
        'shoot': (478, 629, 185), 'cannon': (636, 835, 188)}
SCALE = 1.0                      # atlas pixels per sheet pixel


def siren_x(px, body):
    """Centre of the red siren light on top of the booth."""
    red = (px[..., 0] > 170) & (px[..., 1] < 90) & (px[..., 2] < 90) & body
    ys, xs = np.nonzero(red)
    top = ys < ys.min() + 14          # the siren is the topmost red
    return (xs[top].min() + xs[top].max()) / 2


def cannon_frame8(y0, y1):
    """Frame 8 without the can: its gun arm comes from frame 9."""
    band = a[y0:y1].astype(int)
    f8 = (1138, 1268)
    f9 = (1274, 1404)
    c8 = band[:, f8[0]:f8[1]].copy()
    c9 = band[:, f9[0]:f9[1]]
    b8 = c8.max(2) > 18
    b9 = c9.max(2) > 18
    dx = int(round(siren_x(c9, b9) - siren_x(c8, b8)))
    # The can and its glow: belly height, left of x 1178 on the sheet.
    ry0, ry1, rx1 = 722 - y0, 770 - y0, 1178 - f8[0]
    for yy in range(ry0, ry1):
        for xx in range(0, rx1):
            sx = xx + dx
            c8[yy, xx] = c9[yy, sx] if 0 <= sx < c9.shape[1] else 0
    return c8


anims, cut = {}, []
for name, (y0, y1, x0) in rows.items():
    fg = m[y0:y1, x0:] > 18
    lab, n = nd.label(nd.binary_dilation(fg, iterations=2))
    objs = nd.find_objects(lab)
    areas = nd.sum(np.ones_like(lab), lab, range(1, n + 1))
    # Thin leftovers of the purple rules at the band edges.
    for i in range(n):
        sy, sx = objs[i]
        if sy.stop - sy.start < 8 and sx.stop - sx.start > 60:
            areas[i] = 0
    bodies = [i for i in range(n) if areas[i] > 3000]
    if name == 'cannon':
        # Drop frame 6 (can leaving the hatch) and the merged 7+8 blob.
        drop = [i for i in bodies if 860 <= objs[i][1].start + x0 <= 1270]
        bodies = [i for i in bodies if i not in drop]
        for i in drop:
            areas[i] = 0
    bodies.sort(key=lambda i: objs[i][1].start)
    owner = {}
    for i in range(n):
        if i in bodies:
            owner[i] = i
            continue
        if areas[i] < 6:
            continue
        s = objs[i][1]
        # The nearest robot by horizontal gap.
        gap = lambda b: max(objs[b][1].start - s.stop, s.start - objs[b][1].stop, 0)
        owner[i] = min(bodies, key=gap)
    baseline = max(objs[b][0].stop for b in bodies)
    frames = []
    for b in bodies:
        keep = np.isin(lab, [i + 1 for i, o in owner.items() if o == b])
        mask = nd.binary_fill_holes(fg & keep)
        ys, xs = np.nonzero(mask)
        bx0, bx1, by0, by1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
        crop = np.dstack([a[y0:y1, x0:][by0:by1, bx0:bx1], (mask[by0:by1, bx0:bx1] * 255).astype(np.uint8)])
        body = lab[by0:by1, bx0:bx1] == b + 1
        ax = siren_x(crop.astype(int), body)
        ay = baseline - by0
        frames.append((crop, ax, ay))
    if name == 'cannon':
        c8 = cannon_frame8(y0, y1)
        mask = c8.max(2) > 18
        mask = nd.binary_fill_holes(nd.binary_closing(mask, iterations=2)) & nd.binary_dilation(mask, iterations=1)
        ys, xs = np.nonzero(mask)
        by0, by1, bx0, bx1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
        crop = np.dstack([c8[by0:by1, bx0:bx1].astype(np.uint8), (mask[by0:by1, bx0:bx1] * 255).astype(np.uint8)])
        ax = siren_x(crop.astype(int), mask[by0:by1, bx0:bx1])
        frames.insert(5, (crop, ax, baseline - by0))
    anims[name] = frames
    cut += [(name, f) for f in frames]

# -- The TOI TOI sticker ----------------------------------------------------
# The game mirrors the frames to face right, which would print "IOT IOT".
# The lettering is found in every frame (matched against the idle frame's
# at small turns and sizes), and a patch of it is kept, turned so that,
# drawn unmirrored over the mirrored frame, it reads right at the panel's
# tilt: mirroring turns a tilt of t into -t, so the patch is turned by -2t.
def letters_box(crop, ax):
    """Dark strokes ringed by cream near the siren (clean in idle frames)."""
    f = crop.astype(int)
    al = f[..., 3] > 0
    cream = (f[..., 0] > 150) & (f[..., 1] > 115) & (f[..., 2] > 90) & al
    dark = (f[..., :3].max(2) < 110) & al
    lab, n = nd.label(dark)
    top = np.nonzero(al.any(1))[0][0]
    keep = []
    for j, (sy, sx) in enumerate(nd.find_objects(lab)):
        hh, ww = sy.stop - sy.start, sx.stop - sx.start
        cy, cx = (sy.start + sy.stop) / 2, (sx.start + sx.stop) / 2
        if not (6 <= hh <= 20 and 2 <= ww <= 18) or abs(cx - ax) > 26 or not top + 12 < cy < top + 85:
            continue
        m = lab == j + 1
        ring = nd.binary_dilation(m, iterations=3) & ~m
        if cream[ring].mean() >= .45:
            keep.append(j + 1)
    ys, xs = np.nonzero(np.isin(lab, keep))
    return xs.min() - 1, ys.min() - 1, xs.max() - xs.min() + 3, ys.max() - ys.min() + 3


def best_match(g, t):
    th, tw = t.shape
    if g.shape[0] < th or g.shape[1] < tw:
        return -1, 0, 0
    win = np.lib.stride_tricks.sliding_window_view(g, (th, tw))
    tz = t - t.mean()
    wz = win - win.mean(axis=(2, 3), keepdims=True)
    r = np.einsum('ijkl,kl->ij', wz, tz) / (np.sqrt((wz ** 2).sum(axis=(2, 3))) * np.sqrt((tz ** 2).sum()) + 1e-6)
    j = np.unravel_index(np.argmax(r), r.shape)
    return float(r[j]), j[1], j[0]


tcrop, tax, _ = anims['idle'][0]
bx, by, bw, bh = letters_box(tcrop, tax)
tmpl = Image.fromarray(tcrop[by:by + bh, bx:bx + bw, :3]).convert('L')
cream_v = float(np.median(np.array(tmpl)))
variants = []
for turn in range(-27, 28, 3):
    for size in (.85, .9, .95, 1, 1.05, 1.1, 1.15):
        t = tmpl.resize((round(bw * size), round(bh * size)), Image.BICUBIC)
        t = t.rotate(turn, Image.BICUBIC, expand=True, fillcolor=int(cream_v))
        variants.append((turn, size, np.array(t, float)))
signs = []
for name, (crop, ax, ay) in cut:
    g = np.array(Image.fromarray(crop[..., :3]).convert('L'), float)
    g[crop[..., 3] == 0] = 0
    top = np.nonzero(crop[..., 3].any(1))[0][0]
    sx0, sy0 = max(0, int(ax) - 40), top
    win = g[sy0:top + 105, sx0:int(ax) + 40]
    best = max((best_match(win, t) + (turn, size, t.shape) for turn, size, t in variants), key=lambda m: m[0])
    score, mx, my, turn, size, (th, tw) = best
    if score < .5:
        signs.append(None)
        continue
    cx, cy = sx0 + mx + tw / 2, sy0 + my + th / 2
    side = int(max(bw, bh) * size * 1.5) | 1
    half = side // 2
    src = np.zeros((side, side, 4), np.uint8)
    for yy in range(side):
        for xx in range(side):
            u, v = int(round(cx)) - half + xx, int(round(cy)) - half + yy
            if 0 <= u < crop.shape[1] and 0 <= v < crop.shape[0]:
                src[yy, xx] = crop[v, u]
    patch = np.array(Image.fromarray(src, 'RGBA').rotate(-2 * turn, Image.BICUBIC), float)
    # Keep only the lettering's box (as tilted in the mirrored frame), with
    # a one pixel feather so it sits in the panel.
    yy, xx = np.mgrid[0:side, 0:side] - half
    c, s_ = np.cos(np.radians(-turn)), np.sin(np.radians(-turn))
    u = xx * c - yy * s_
    v = xx * s_ + yy * c
    out = np.maximum(np.abs(u) - (bw * size / 2 + 1), np.abs(v) - (bh * size / 2 + 1))
    patch[..., 3] *= np.clip(1 - out / 1.5, 0, 1)
    # A fist or arm crossing the sticker stays the mirrored frame's own.
    r_, g_, b_ = patch[..., 0], patch[..., 1], patch[..., 2]
    patch[..., 3] *= ~((b_ > r_ * .75) & (g_ < r_ * .75) & (r_ > 60))
    signs.append((patch.astype(np.uint8), cx, cy))

pad = 2
width = 1400
atlas_rows, x, y, rowh = [], 0, 0, 0
placed = []
cut += [('sign', (sg[0], sg[1], sg[2])) for sg in signs if sg]
for name, (crop, ax, ay) in cut:
    h, w = crop.shape[:2]
    if x + w > width:
        x, y, rowh = 0, y + rowh + pad, 0
    placed.append((name, x, y, crop, ax, ay))
    x += w + pad
    rowh = max(rowh, h)
atlas = np.zeros((y + rowh, width, 4), np.uint8)
table = {k: [] for k in rows}
table['sign'] = []
for name, x, y, crop, ax, ay in placed:
    h, w = crop.shape[:2]
    atlas[y:y + h, x:x + w] = crop
    table[name].append([int(x), int(y), int(w), int(h), round(float(ax), 1), round(float(ay), 1)])
# Per animation frame: its sticker patch [x, y, w, h, centre x, centre y], or 0.
patches = iter(table.pop('sign'))
table['sign'] = {k: [next(patches) if sg else 0 for sg in signs[i:i + len(anims[k])]]
                 for i, k in zip(np.cumsum([0] + [len(anims[k]) for k in rows])[:-1], rows)}
im = Image.fromarray(atlas, 'RGBA')
im.quantize(256, method=Image.FASTOCTREE, dither=Image.FLOYDSTEINBERG).save(dst, optimize=True)
print(json.dumps(table))
