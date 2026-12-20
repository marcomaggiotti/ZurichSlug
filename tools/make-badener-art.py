"""Build the Badenerstrasse (level 2) from the hand-drawn street art.

Three pictures go in:
  shops   2000x667, the Migros block, the Machida Shoten ramen corner and a
          row of loose parts (signs, lamps, the wet pavement tiles)
  street  2000x667, four street panels on black (houses and the Coop, the
          underpass and the tram 2 stop, the Coop again, bushes and houses)
  wrecked 2000x667, the same Coop wrecked and burning, in four bands
and two images come out, at 2 pixels per game unit:
  assets/badener-street.png  the whole street, x 0..end, y 0..224: night
                             sky, facades, pavement and the wet road, all
                             from the pictures (nothing is painted in code)
  assets/coop-wrecked.png    the burning Coop, laid over the intact one
It prints the positions letziscape.js and letzi.js need, in game units.

Walking west: the Migros block (the Migros fight), the Machida Shoten
ramen corner (the bike gang), then houses, the Coop, the underpass and the
tram 2 stop. Buildings cut off at the top of a panel are carried up to the
top of the screen with copies of their own top storey; trees and lamps
against the sky fade into one night sky taken from the pictures.

    python3 -I tools/make-badener-art.py shops.webp street.webp wrecked.webp assets
"""
import json, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

shops_src, street_src, wreck_src, out = sys.argv[1:5]
S = 2                      # tile pixels per game unit
KERB = 172                 # facade base in the game
H = 224                    # the game's height
SCALE = .5                 # game units per pixel of the panels (1:1 at S=2)
PAVE = 27                  # pavement rows kept under every facade
ROAD_Y = KERB * S + PAVE - 8   # where the road tiles start (pixels)

sh = np.array(Image.open(shops_src).convert('RGB'))
st = np.array(Image.open(street_src).convert('RGB'))


def rgba(a, alpha=255):
    return np.dstack([a, np.full(a.shape[:2], alpha, np.uint8)])


def save(im, path):
    # 256 colours keep the files small and look the same in the game.
    im.quantize(256, method=Image.FASTOCTREE, dither=Image.FLOYDSTEINBERG).save(path, optimize=True)


def fade_top(a, rows=36, cols=None):
    """Fade the top rows out (only in the given column ranges, if any)."""
    a = a.copy()
    ramp = np.clip(np.arange(a.shape[0]) / rows, 0, 1)[:, None]
    if cols is None:
        a[..., 3] = (a[..., 3] * ramp).astype(np.uint8)
    else:
        for x0, x1 in cols:
            a[:, x0:x1, 3] = (a[:, x0:x1, 3] * ramp).astype(np.uint8)
    return a


def fade_x(a, cols, left=True):
    a = a.copy()
    ramp = np.clip(np.arange(a.shape[1]) / cols, 0, 1)
    if not left:
        ramp = ramp[::-1]
    a[..., 3] = (a[..., 3] * ramp[None, :]).astype(np.uint8)
    return a


def fade_bottom(a, rows=8):
    a = a.copy()
    ramp = np.clip(np.arange(a.shape[0])[::-1] / rows, 0, 1)[:, None]
    a[..., 3] = (a[..., 3] * ramp).astype(np.uint8)
    return a


def carry_up(strip, base, spans):
    """Stack copies of each building's top storey above the strip until the
    facades reach the top of the screen, a little darker each storey up.
    spans: (x0, x1, band rows, source columns or None). Columns outside the
    spans (trees, lamps, sky) get nothing and fade into the sky instead.
    Returns the taller strip, the rows added and the open column ranges."""
    need = KERB * S - base           # rows from the top of the screen to the strip
    up = np.zeros((need, strip.shape[1], 4), np.uint8)
    covered = np.zeros(strip.shape[1], bool)
    for x0, x1, rows, src in spans:
        sx0, sx1 = src or (x0, x1)
        band = strip[:rows, sx0:sx1]
        band = np.tile(band, (1, int(np.ceil((x1 - x0) / band.shape[1])), 1))[:, :x1 - x0]
        y, k = need, 1
        while y > 0:
            b = (band.astype(float) * (.9 ** k)).astype(np.uint8)
            y0 = max(0, y - rows)
            up[y0:y, x0:x1, :3] = b[rows - (y - y0):]
            up[y0:y, x0:x1, 3] = 255
            y, k = y0, k + 1
        covered[x0:x1] = True
    open_cols, x = [], 0
    while x < len(covered):
        if covered[x]:
            x += 1
            continue
        e = x
        while e < len(covered) and not covered[e]:
            e += 1
        open_cols.append((x, e))
        x = e
    tall = np.vstack([up, rgba(strip)])
    # Trees and lamps against the sky: fade their cut-off tops.
    for x0, x1 in open_cols:
        ramp = np.clip((np.arange(tall.shape[0]) - need) / 36, 0, 1)[:, None]
        tall[:, x0:x1, 3] = (tall[:, x0:x1, 3] * ramp).astype(np.uint8)
    return tall, need


# -- The night sky: the colour of the sky in the pictures ---------------------
def sky_samples(a, boxes):
    px = np.concatenate([a[y0:y1, x0:x1].reshape(-1, 3) for x0, y0, x1, y1 in boxes]).astype(float)
    return np.median(px[px.max(1) < 70], 0)

sky_c = sky_samples(sh, [(90, 0, 240, 70), (1900, 0, 2000, 90)]) * .5 + \
        sky_samples(st, [(700, 214, 1180, 250), (1500, 214, 1690, 250)]) * .5
rng = np.random.default_rng(7)
segments = []   # (image, world x, base row)

# -- 1. The Migros block -------------------------------------------------------
BASE_M = 211
m_crop = (60, 1740)
m1, up_m = carry_up(sh[0:243], BASE_M, [
    (248, 600, 62, None), (600, 805, 36, None), (805, 1277, 22, None),
    (1277, 1440, 62, None), (1690, 1740, 62, None)])
X_M = 0
segments.append((m1[:, m_crop[0]:m_crop[1]], X_M, BASE_M + up_m))
MIGROS = [X_M + (795 - m_crop[0]) * SCALE, X_M + (1140 - m_crop[0]) * SCALE]

# -- 2. Machida Shoten ---------------------------------------------------------
BASE_R = 191
r_crop = (700, 1710)
r2, up_r = carry_up(sh[251:480], BASE_R, [
    (700, 875, 22, None), (875, 1265, 22, (700, 875)), (1265, 1385, 24, None)])
X_R = X_M + (m_crop[1] - m_crop[0]) * SCALE - 10
segments.append((fade_x(r2[:, r_crop[0]:r_crop[1]], 20), X_R, BASE_R + up_r))
MACHIDA = [X_R + (790 - r_crop[0]) * SCALE, X_R + (1330 - r_crop[0]) * SCALE]

# -- 3. Houses, the Coop, the underpass and the tram stop ---------------------
ART_X = X_R + (r_crop[1] - r_crop[0]) * SCALE - 10
bands = [(0, 210), (214, 383), (386, 534), (537, 667)]
panel = lambda i: st[bands[i][0]:bands[i][1]]
p1 = rgba(panel(0))
BASE1 = 183                       # foot of the facades
COOP = (497, 1525)                # canopy edge to the stone corner
# The Coop's glass storey is a regular curtain wall: repeat it upward past
# the top of the screen, each copy a little darker. The copies leave out the
# corner sign and the plane tree.
top_px = (KERB - BASE1 * SCALE + 12) * S     # rows needed above the panel
storey = p1[0:66, COOP[0]:COOP[1]].copy()    # glass, transom, glass, slab
storey[62:66] = p1[62:66, COOP[0]:COOP[1]]
sign = (1400 - COOP[0], 1488 - COOP[0])
storey[:, sign[0]:sign[1]] = storey[:, sign[0] - 88:sign[1] - 88]
storey[:, 0:50] = storey[:, 70:120]
pillar = (1486 - COOP[0], COOP[1] - COOP[0])
storey[30:62, pillar[0]:pillar[1]] = storey[0:32, pillar[0]:pillar[1]]
up = []
for k in range(int(np.ceil(top_px / storey.shape[0])), 0, -1):
    b = storey.copy()
    b[..., :3] = (b[..., :3] * (.92 ** k)).astype(np.uint8)
    up.append(b)
coop_col = np.vstack(up + [p1[:, COOP[0]:COOP[1]]])
COOP_UP = sum(len(b) for b in up)
# The houses get one more floor (the lamp is left out of the copy) and a roof.
HOUSES = (0, 322)
floor = p1[2:76, HOUSES[0]:HOUSES[1]].copy()
floor[:, 250:285] = floor[:, 215:250]
floor[..., :3] = (floor[..., :3] * .9).astype(np.uint8)
roof_h = 22
roof = np.zeros((roof_h, HOUSES[1] - HOUSES[0], 4), np.uint8)
img = Image.fromarray(roof, 'RGBA')
d = ImageDraw.Draw(img)
for x0, x1, top in [(0, 106, 8), (106, 250, 2), (250, 322, 10)]:
    d.polygon([(x0, roof_h), (x0 + 6, top), (x1 - 6, top), (x1, roof_h)], fill=(29, 24, 46, 255))
    d.line([(x0 + 6, top), (x1 - 6, top)], fill=(92, 78, 120, 255), width=1)
    d.rectangle([x0, roof_h - 3, x1, roof_h - 1], fill=(120, 100, 140, 255))
for cx in (40, 170, 214, 290):
    d.rectangle([cx, 0, cx + 7, 12], fill=(48, 38, 62, 255))
    d.rectangle([cx - 1, 0, cx + 8, 1], fill=(110, 92, 130, 255))
roof = np.array(img)
house_col = np.vstack([roof, floor, p1[:, HOUSES[0]:HOUSES[1]]])
segments.append((fade_x(fade_top(p1, 48), 20), ART_X, BASE1))
segments.append((house_col, ART_X + HOUSES[0] * SCALE, BASE1 + roof_h + floor.shape[0]))
segments.append((coop_col, ART_X + COOP[0] * SCALE, BASE1 + COOP_UP))
# Panel 2 from the end of its Coop to just before its own tram: the
# underpass, graffiti, bins and the tram 2 shelter. The game's tram stops
# right of the shelter.
BASE2 = 140
X2 = ART_X + 2000 * SCALE - 10
segments.append((fade_x(fade_top(rgba(panel(1)[:, 190:1690]), 48), 20), X2, BASE2))
# A strip of hedge and bollards from panel 4 to close the street.
BASE4 = 94
X4 = X2 + 1500 * SCALE - 10
segments.append((fade_x(fade_top(rgba(panel(3)[:, 1000:1260]), 48), 20), X4, BASE4))
END = int(X4 + 260 * SCALE)

# -- Compose ------------------------------------------------------------------
pano = np.zeros((H * S, END * S, 3), np.uint8)
# Sky first: the pictures' own night colour, darker towards the top, with
# the drizzle streaks the panels have.
grad = np.linspace(.62, 1.0, KERB * S)[:, None, None]
pano[:KERB * S] = np.clip(sky_c[None, None, :] * grad, 0, 255).astype(np.uint8)
for _ in range(END * S // 6):
    x, y, ln = rng.integers(0, END * S), rng.integers(0, KERB * S), rng.integers(3, 9)
    pano[y:y + ln, x] = np.minimum(255, pano[y:y + ln, x].astype(int) + 14)


def blend(a, x, y):
    """Alpha-blend the RGBA array a onto the pano at pixel (x, y)."""
    h, w = a.shape[:2]
    x0, y0 = max(0, x), max(0, y)
    x1, y1 = min(pano.shape[1], x + w), min(pano.shape[0], y + h)
    if x1 <= x0 or y1 <= y0:
        return
    a = a[y0 - y:y1 - y, x0 - x:x1 - x]
    al = a[..., 3:4] / 255.0
    dst = pano[y0:y1, x0:x1]
    dst[:] = (a[..., :3] * al + dst * (1 - al)).astype(np.uint8)


# The road: the wet pavement tiles from the parts row, side by side in two
# rows, blended at the seams; the lower row darker, further from the lamps.
tiles = [(281, 604, 76, 49), (373, 605, 67, 48), (455, 605, 64, 48), (533, 605, 66, 48),
         (612, 605, 71, 48), (1360, 604, 111, 49), (1487, 603, 72, 50), (1659, 604, 106, 49),
         (1782, 604, 84, 49), (1884, 604, 87, 48)]
calm = [6, 8, 9, 1, 3]            # the tiles with the softer reflections
TILE_H = 44
for row, (y, shade) in enumerate([(ROAD_Y, 1.0), (ROAD_Y + TILE_H - 6, .7)]):
    x = -int(rng.integers(0, 40))
    while x < END * S:
        i = int(rng.choice(calm)) if rng.random() < .65 else int(rng.integers(0, len(tiles)))
        tx, ty, tw, th = tiles[i]
        t = np.clip(sh[ty + 2:ty + 2 + TILE_H, tx + 2:tx + tw - 2].astype(float) * shade, 0, 255)
        t = fade_x(fade_x(rgba(t.astype(np.uint8)), 6), 6, left=False)
        t[:6, :, 3] = (t[:6, :, 3] * np.linspace(.2, 1, 6)[:, None]).astype(np.uint8)
        blend(t, x, y)
        x += t.shape[1] - 10
# Darker towards the bottom edge of the screen.
n = H * S - ROAD_Y
pano[ROAD_Y:] = (pano[ROAD_Y:] * np.linspace(1, .55, n)[:, None, None]).astype(np.uint8)

for a, wx, base in segments:
    a = fade_bottom(a[:base + PAVE], 7)
    blend(a, int(round(wx * S)), KERB * S - base)
save(Image.fromarray(pano, 'RGB'), f'{out}/badener-street.png')

# -- The wrecked Coop --------------------------------------------------------
wr = np.array(Image.open(wreck_src).convert('RGB')).astype(float)
for y0, y1 in [(237, 248), (383, 393), (538, 549)]:
    # The picture comes in bands split by black rules: blend across them.
    a, b = wr[y0 - 1], wr[y1]
    for y in range(y0, y1):
        t = (y - y0 + 1) / (y1 - y0 + 1)
        wr[y] = a * (1 - t) + b * t
wr = wr.astype(np.uint8)
BASE8, CANOPY8, SHOPEND8 = 530, 250, 1640
# Canopy edge to the end of the shopfront lines up with the intact Coop.
k8 = (COOP[1] - COOP[0]) * SCALE / (SHOPEND8 - CANOPY8)
CROP = (240, 1648, int(BASE8 - KERB / k8), 534)       # from the top of the screen
crop = rgba(wr[CROP[2]:CROP[3], CROP[0]:CROP[1]])
yy, xx = np.mgrid[CROP[2]:CROP[3], CROP[0]:CROP[1]]
# Leave out the sky and tree on the left and the corner sign on the right.
crop[..., 3][((xx < 305) | (xx > 1598)) & (yy < 248)] = 0
crop = fade_x(crop, 16)
im = Image.fromarray(crop, 'RGBA')
w, h = round(im.width * k8 * S), round(im.height * k8 * S)
im = im.resize((w, h), Image.LANCZOS)
save(im, f'{out}/coop-wrecked.png')
wx = ART_X + COOP[0] * SCALE + (CROP[0] - CANOPY8) * k8
wy = KERB - (BASE8 - CROP[2]) * k8

# Fires: bright orange flames, for flickering light in the game.
f = wr[CROP[2]:CROP[3], CROP[0]:CROP[1]].astype(int)
flame = (f[..., 0] > 230) & (f[..., 1] > 100) & (f[..., 1] < 215) & (f[..., 2] < 110)
lab, n = nd.label(nd.binary_dilation(flame, iterations=4))
fires = []
for i, s in enumerate(nd.find_objects(lab)):
    m = lab[s] == i + 1
    area = int((flame[s] & m).sum())
    cy = (s[0].start + s[0].stop) / 2 + CROP[2]
    cx = (s[1].start + s[1].stop) / 2 + CROP[0]
    # Skip the orange Coop signs and the leaves against the sky.
    signs = [(930, 1080, 290, 350), (1480, 1640, 460, 515)]
    if area < 80 or ((cx < 305 or cx > 1598) and cy < 248) or any(a <= cx <= b and c <= cy <= d for a, b, c, d in signs):
        continue
    r = max(s[0].stop - s[0].start, s[1].stop - s[1].start) / 2
    fires.append([round(wx + (cx - CROP[0]) * k8, 1), round(KERB - (BASE8 - cy) * k8, 1), round(r * k8, 1)])

print(json.dumps({
    'end': END,
    'migros': [round(v, 1) for v in MIGROS],
    'machida': [round(v, 1) for v in MACHIDA],
    'art_x': ART_X,
    'coop': [round(ART_X + COOP[0] * SCALE, 1), round(ART_X + COOP[1] * SCALE, 1)],
    'wreck': [round(wx, 2), round(wy, 2), round(w / S, 2), round(h / S, 2)],
    'shelter': [round(X2 + (1180 - 190) * SCALE), round(X2 + (1440 - 190) * SCALE)],
    'fires': sorted(fires),
}))
