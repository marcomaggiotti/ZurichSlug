"""Build the end of the Badenerstrasse from the hand-drawn street art.

Two pictures go in:
  street  2000x667, four street panels on black (houses and the Coop, the
          underpass and the tram 2 stop, the Coop again, bushes and houses)
  wrecked 2000x667, the same Coop wrecked and burning, in four bands
and two images come out, both at 2 pixels per game unit, the resolution of
the street tiles in letziscape.js:
  assets/badener-street.png  the street from x=ART_X to the end, y 0..176
  assets/coop-wrecked.png    the burning Coop, laid over the intact one
It prints the positions letziscape.js needs (Coop block, wreck overlay,
fire spots), all in game units.

    python3 -I tools/make-badener-art.py street.webp wrecked.webp assets
"""
import json, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

street_src, wreck_src, out = sys.argv[1:4]
S = 2                      # tile pixels per game unit
KERB = 172                 # facade base in the game
ART_X = 1100               # where the art starts on the street
SCALE = .5                 # game units per pixel of the street panels

st = np.array(Image.open(street_src).convert('RGB'))
bands = [(0, 210), (214, 383), (386, 534), (537, 667)]
panel = lambda i: st[bands[i][0]:bands[i][1]]

def rgba(a, alpha=255):
    return np.dstack([a, np.full(a.shape[:2], alpha, np.uint8)])


# -- Panel 1: houses, a plane tree and the Coop --------------------------------
p1 = rgba(panel(0))
BASE1 = 183                       # foot of the facades
COOP = (497, 1525)                # canopy edge to the stone corner
# The Coop's glass storey is a regular curtain wall: repeat it upward past
# the top of the screen, three storeys like the wrecked picture, each one a
# little darker. The copies leave out the corner sign and the plane tree.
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


def save(im, path):
    # 256 colours keep the files small and look the same in the game.
    im.quantize(256, method=Image.FASTOCTREE, dither=Image.FLOYDSTEINBERG).save(path, optimize=True)


def fade_top(a, rows=30):
    a = a.copy()
    ramp = np.clip(np.arange(a.shape[0]) / rows, 0, 1)
    a[..., 3] = (a[..., 3] * ramp[:, None]).astype(np.uint8)
    return a


def fade_x(a, cols, left=True):
    a = a.copy()
    ramp = np.clip(np.arange(a.shape[1]) / cols, 0, 1)
    if not left:
        ramp = ramp[::-1]
    a[..., 3] = (a[..., 3] * ramp[None, :]).astype(np.uint8)
    return a


# -- Compose the street at tile resolution (panels are already 1:1) ---------
END = ART_X + 1860
pano = np.zeros((176 * S, (END - ART_X) * S, 4), np.uint8)


def put(a, wx, base, keep=4):
    """Paste a (rows from the top of a down to base+keep) with its base on the kerb."""
    a = a[:base + keep]
    x = int(round((wx - ART_X) * S))
    y = KERB * S - base
    y0 = max(0, y)
    a = a[y0 - y:]
    h, w = a.shape[:2]
    w = min(w, pano.shape[1] - x)
    a = a[:, :w]
    al = a[..., 3:4] / 255.0
    dst = pano[y0:y0 + h, x:x + w]
    dst[..., :3] = (a[..., :3] * al + dst[..., :3] * (1 - al)).astype(np.uint8)
    dst[..., 3] = np.maximum(dst[..., 3], a[..., 3])


put(fade_top(p1), ART_X, BASE1)
put(house_col, ART_X + HOUSES[0] * SCALE, BASE1 + roof_h + floor.shape[0])
put(coop_col, ART_X + COOP[0] * SCALE, BASE1 + COOP_UP)
# Panel 2 from the end of its Coop to just before its own tram: the
# underpass, graffiti, bins and the tram 2 shelter. The game's tram stops
# right of the shelter.
BASE2 = 140
p2 = fade_x(fade_top(rgba(panel(1)[:, 190:1690])), 20)
X2 = ART_X + 2000 * SCALE - 10
put(p2, X2, BASE2)
# A strip of hedge and bollards from panel 4 to close the street.
BASE4 = 94
p4 = fade_x(fade_top(rgba(panel(3)[:, 1000:1260]), 24), 20)
X4 = X2 + 1500 * SCALE - 10
put(p4, X4, BASE4)
save(Image.fromarray(pano, 'RGBA'), f'{out}/badener-street.png')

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
    'street': {'x': ART_X, 'end': END},
    'coop': [round(ART_X + COOP[0] * SCALE, 1), round(ART_X + COOP[1] * SCALE, 1)],
    'wreck': [round(wx, 2), round(wy, 2), round(w / S, 2), round(h / S, 2)],
    'shelter': [round(X2 + (1180 - 190) * SCALE), round(X2 + (1440 - 190) * SCALE)],
    'fires': sorted(fires),
}))
