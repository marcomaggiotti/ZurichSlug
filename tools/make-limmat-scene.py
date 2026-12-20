"""Paints the Limmat level's scenery as pixel art, at 2 pixels per game unit.

Run from the game folder:  python3 tools/make-limmat-scene.py
Writes into assets/:
  limmat-sky.png      night sky, Uetliberg with its TV tower, Zürichberg
  limmat-bank.png     the old town along the river, Bellevue to the
                      Landesmuseum: houses, Grossmünster, Fraumünster,
                      St. Peter, the Rathaus, the ETH dome, Hauptbahnhof
  limmat-reflect.png  the bank's lights mirrored and smeared on the water
  limmat-water.png    a tileable strip of dark, rippling river
  limmat-bridge.png   a bridge deck overhead with the far pier behind
It prints the landmark table that riverscape.js keeps.
"""
import json, math, random, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

def font(units):
    return ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', int(units * 2))

S = 2                      # pixels per game unit
BANK_W = 2100              # game units of riverbank
BANK_H = 172               # sky-line to the water, game units
QUAY = 150                 # street level on the far bank
WATER_TOP = 170            # where the far bank meets the water
out = sys.argv[1] if len(sys.argv) > 1 else 'assets'
rng = random.Random(1291)  # the year Zürich... close enough

def c(r, g, b, a=255):
    return (int(r), int(g), int(b), int(a))

def shade(col, k):
    return c(*(min(255, max(0, v * k)) for v in col[:3]), col[3] if len(col) > 3 else 255)

def night(col):
    """Facade colours at night: dim, pushed towards violet like the
    hand-drawn streets."""
    r, g, b = col[:3]
    return c(r * .42 + 34, g * .3 + 18, b * .42 + 56)

LIT = [c(255, 214, 128), c(255, 196, 102), c(255, 226, 160), c(250, 180, 96), c(200, 220, 255)]
DARK_GLASS = c(30, 38, 66)
INK = c(10, 10, 22)


class Canvas:
    """An RGBA picture addressed in game units (scaled by S)."""
    def __init__(self, w, h):
        self.im = Image.new('RGBA', (w * S, h * S), (0, 0, 0, 0))
        self.d = ImageDraw.Draw(self.im)

    def rect(self, x0, y0, x1, y1, col):
        if x1 <= x0 or y1 <= y0:
            return
        X0, Y0 = round(x0 * S), round(y0 * S)
        self.d.rectangle([X0, Y0, max(X0, round(x1 * S) - 1), max(Y0, round(y1 * S) - 1)], fill=col)

    def poly(self, pts, col):
        self.d.polygon([(round(x * S), round(y * S)) for x, y in pts], fill=col)

    def ellipse(self, x0, y0, x1, y1, col):
        X0, Y0 = round(x0 * S), round(y0 * S)
        self.d.ellipse([X0, Y0, max(X0, round(x1 * S) - 1), max(Y0, round(y1 * S) - 1)], fill=col)

    def line(self, pts, col, w=1):
        self.d.line([(round(x * S), round(y * S)) for x, y in pts], fill=col, width=max(1, round(w * S)))

    def px(self, x, y, col):
        self.d.point((round(x * S), round(y * S)), fill=col)

    def glow(self, x, y, r, col, k=.5):
        """Additive light, quantised into a few rings like hand-placed pixels."""
        a = np.array(self.im).astype(float)
        cx, cy, R = x * S, y * S, r * S
        y0, y1 = max(0, int(cy - R)), min(a.shape[0], int(cy + R) + 1)
        x0, x1 = max(0, int(cx - R)), min(a.shape[1], int(cx + R) + 1)
        if y1 <= y0 or x1 <= x0:
            return
        yy, xx = np.mgrid[y0:y1, x0:x1]
        t = 1 - np.hypot(xx - cx, yy - cy) / R
        t = np.floor(np.clip(t, 0, 1) * 4) / 4
        sel = a[y0:y1, x0:x1, 3] > 0
        add = (t * k)[..., None] * np.array(col[:3])[None, None, :]
        blk = a[y0:y1, x0:x1, :3]
        blk[sel] = np.clip(blk[sel] + add[sel], 0, 255)
        self.im = Image.fromarray(a.astype(np.uint8), 'RGBA')
        self.d = ImageDraw.Draw(self.im)


# ---------------------------------------------------------------- pieces
def window(cv, x, y, w, h, lit, shutters=None, arched=False):
    cv.rect(x - .5, y - .5, x + w + .5, y + h + .5, INK)
    if lit:
        col = rng.choice(LIT)
        cv.rect(x, y, x + w, y + h, col)
        cv.rect(x, y, x + w, y + h * .35, shade(col, 1.08))
        cv.rect(x + w * .45, y, x + w * .55, y + h, shade(col, .72))     # glazing bar
        if rng.random() < .35:
            cv.rect(x, y, x + w * .4, y + h, shade(col, .82))           # half a curtain
    else:
        cv.rect(x, y, x + w, y + h, DARK_GLASS)
        cv.rect(x, y, x + w * .4, y + h * .3, c(60, 72, 110))            # moon glint
    if arched:
        cv.ellipse(x - .5, y - w * .5 - .5, x + w + .5, y + w * .5 + .5, INK)
        cv.ellipse(x, y - w * .5, x + w, y + w * .5, rng.choice(LIT) if lit else DARK_GLASS)
    if shutters:
        cv.rect(x - 2.2, y - .3, x - .6, y + h + .3, shutters)
        cv.rect(x + w + .6, y - .3, x + w + 2.2, y + h + .3, shutters)
    cv.rect(x - .8, y + h + .5, x + w + .8, y + h + 1.2, c(150, 150, 160))  # sill


def roof(cv, x, w, top, kind, col, ridge=c(120, 130, 170)):
    if kind == 'gable':
        h = w * .42
        cv.poly([(x - 1.5, top), (x + w / 2, top - h), (x + w + 1.5, top)], INK)
        cv.poly([(x - .5, top - .2), (x + w / 2, top - h + 1), (x + w + .5, top - .2)], col)
        cv.line([(x + w / 2, top - h + 1), (x + w + .5, top - .2)], shade(col, .7), .8)
        cv.line([(x - .5, top - .2), (x + w / 2, top - h + 1)], ridge, .5)
        return top - h
    h = min(18, w * .36)
    cv.poly([(x - 1.5, top), (x + 4, top - h), (x + w - 4, top - h), (x + w + 1.5, top)], INK)
    cv.poly([(x - .5, top - .2), (x + 4.5, top - h + 1), (x + w - 4.5, top - h + 1), (x + w + .5, top - .2)], col)
    cv.line([(x + 4.5, top - h + 1), (x + w - 4.5, top - h + 1)], ridge, .5)
    # Dormers with a lit window now and then.
    for k in range(int(w // 14)):
        dx = x + 6 + k * 14 + rng.random() * 3
        if dx + 6 > x + w - 4:
            break
        cv.rect(dx - .5, top - h * .62 - .5, dx + 6.5, top - h * .2, INK)
        cv.rect(dx, top - h * .62, dx + 6, top - h * .2, shade(col, 1.2))
        window(cv, dx + 1.6, top - h * .55, 2.8, 3.6, rng.random() < .55)
    if rng.random() < .7:
        cx = x + w * rng.choice((.25, .7))
        cv.rect(cx - .5, top - h - 5, cx + 3.5, top - h + 3, INK)
        cv.rect(cx, top - h - 4.5, cx + 3, top - h + 3, c(80, 56, 52))
    return top - h


PALETTE = [(220, 170, 108), (214, 140, 120), (150, 176, 140), (140, 160, 196), (230, 216, 186),
           (210, 150, 160), (196, 196, 206), (236, 200, 120), (176, 120, 96)]
ROOFS = [c(78, 40, 38), c(52, 54, 72), c(92, 52, 44), c(60, 44, 50)]
SHUTTERS = [c(40, 92, 60), c(110, 40, 40), c(56, 70, 100), None, None]


def house(cv, x, w, floors, base=QUAY, col=None, kind=None, shop=None):
    col = night(col or rng.choice(PALETTE))
    fh = 11
    top = base - floors * fh - 6
    cv.rect(x - .5, top - .5, x + w + .5, base, INK)
    cv.rect(x, top, x + w, base, col)
    cv.rect(x, top, x + 1, base, shade(col, 1.18))                        # moonlit edge
    cv.rect(x + w - 1.4, top, x + w, base, shade(col, .74))
    cv.rect(x, top, x + w, top + 1.6, shade(col, 1.12))                   # cornice
    cv.rect(x, top + 1.6, x + w, top + 2.2, shade(col, .6))
    sh = rng.choice(SHUTTERS)
    cols = max(1, int((w - 4) // 8))
    gap = (w - cols * 4.2) / (cols + 1)
    for f in range(1, floors):
        y = top + 4 + (f - 1) * fh
        cv.rect(x, y + fh - 2.2, x + w, y + fh - 1.6, shade(col, .82))     # string course
        for k in range(cols):
            window(cv, x + gap + k * (4.2 + gap), y, 4.2, 6.4, rng.random() < .58, sh)
    # Ground floor: a lit shop, an arcade or a big door.
    g = base - fh + 1
    kind = shop or rng.choice(('shop', 'shop', 'arcade', 'door'))
    if kind == 'shop':
        cv.rect(x + 2.5, g + 1, x + w - 2.5, base - 1, INK)
        cv.rect(x + 3, g + 1.5, x + w - 3, base - 1.5, rng.choice((c(255, 200, 110), c(255, 226, 170), c(140, 220, 255))))
        cv.rect(x + 3, g + 1.5, x + w - 3, g + 3, rng.choice((c(160, 40, 40), c(40, 90, 60), c(40, 50, 100))))
    elif kind == 'arcade':
        for ax in np.arange(x + 2, x + w - 7, 8):
            cv.rect(ax, g + 3, ax + 6, base, INK)
            cv.ellipse(ax, g, ax + 6, g + 6, INK)
            cv.rect(ax + 1, g + 4, ax + 5, base, c(60, 44, 40))
    else:
        dx = x + w / 2 - 3
        cv.rect(dx - .5, g, dx + 6.5, base, INK)
        cv.rect(dx, g + .5, dx + 6, base, c(70, 44, 32))
        cv.rect(dx + 1, g + 1.5, dx + 5, g + 3.5, c(255, 210, 130))
    return roof(cv, x, w, top, rng.choice(('gable', 'hip', 'hip')), rng.choice(ROOFS))


def tower(cv, x, w, top, base, col, cap, clock=True, belfry=True):
    """A church tower from base up to top, with its cap: 'dome' (the
    Grossmünster's), 'spire' (Fraumünster, St. Peter)."""
    col = night(col)
    cv.rect(x - .5, top - .5, x + w + .5, base, INK)
    cv.rect(x, top, x + w, base, col)
    cv.rect(x, top, x + 1.2, base, shade(col, 1.2))
    cv.rect(x + w - 1.6, top, x + w, base, shade(col, .72))
    for y in np.arange(top + 14, base - 8, 18):
        cv.rect(x, y, x + w, y + .8, shade(col, .78))
        window(cv, x + w / 2 - 1.6, y + 4, 3.2, 7, rng.random() < .3, arched=True)
    if belfry:
        for k in range(2):
            bx = x + w * (.22 + .4 * k)
            cv.rect(bx - .5, top + 3, bx + w * .2 + .5, top + 12, INK)
            cv.ellipse(bx - .5, top + 1, bx + w * .2 + .5, top + 5, INK)
            cv.rect(bx, top + 3.5, bx + w * .2, top + 11.5, c(30, 22, 30))
            for ly in np.arange(top + 5, top + 11, 1.6):
                cv.rect(bx, ly, bx + w * .2, ly + .5, shade(col, .9))
    if clock:
        cy = top + 18 if belfry else top + 8
        r = min(7.2, w * .3)
        cv.ellipse(x + w / 2 - r - .7, cy - r - .7, x + w / 2 + r + .7, cy + r + .7, c(190, 150, 60))
        cv.ellipse(x + w / 2 - r, cy - r, x + w / 2 + r, cy + r, c(250, 238, 200))
        cv.line([(x + w / 2, cy), (x + w / 2, cy - r * .7)], INK, .6)
        cv.line([(x + w / 2, cy), (x + w / 2 + r * .5, cy + r * .2)], INK, .6)
        cv.glow(x + w / 2, cy, r * 2.6, c(255, 220, 140), .35)
    if cap == 'dome':
        # Octagonal drum, a bulging dark dome and a little lantern.
        cv.rect(x + 1, top - 10, x + w - 1, top, INK)
        cv.rect(x + 1.5, top - 9.5, x + w - 1.5, top, shade(col, .9))
        for k in range(3):
            window(cv, x + 3 + k * (w - 6) / 3, top - 8, 2.4, 5, False)
        cv.ellipse(x - .5, top - 26, x + w + .5, top - 6, INK)
        cv.ellipse(x, top - 25.5, x + w, top - 6.5, c(46, 58, 70))
        cv.ellipse(x + 2, top - 24, x + w * .45, top - 14, c(90, 112, 130))
        cv.rect(x + w / 2 - 1.5, top - 33, x + w / 2 + 1.5, top - 24, INK)
        cv.rect(x + w / 2 - 1, top - 32.5, x + w / 2 + 1, top - 24, c(96, 120, 130))
        cv.line([(x + w / 2, top - 40), (x + w / 2, top - 32)], INK, .6)
    else:
        h = w * 3.4
        cv.poly([(x - 1.2, top + .5), (x + w / 2, top - h), (x + w + 1.2, top + .5)], INK)
        cv.poly([(x, top), (x + w / 2, top - h + 1.5), (x + w, top)], c(56, 110, 102))
        cv.poly([(x, top), (x + w / 2, top - h + 1.5), (x + w * .42, top)], c(92, 150, 136))
        cv.line([(x + w / 2, top - h - 6), (x + w / 2, top - h)], INK, .6)
        cv.rect(x + w / 2 - 1.4, top - h - 4.6, x + w / 2 + 1.4, top - h - 3.8, c(220, 190, 90))


def tree(cv, x, base, r):
    cv.rect(x - .8, base - r, x + .8, base, c(30, 22, 24))
    for k in range(7):
        a = k * 2.4
        ox, oy = math.cos(a) * r * .5, math.sin(a) * r * .32
        rr = r * (.55 + .2 * (k % 3) / 2)
        cv.ellipse(x + ox - rr - .6, base - r * 1.4 + oy - rr - .6, x + ox + rr + .6, base - r * 1.4 + oy + rr + .6, INK)
    for k in range(7):
        a = k * 2.4
        ox, oy = math.cos(a) * r * .5, math.sin(a) * r * .32
        rr = r * (.55 + .2 * (k % 3) / 2)
        cv.ellipse(x + ox - rr, base - r * 1.4 + oy - rr, x + ox + rr, base - r * 1.4 + oy + rr,
                   rng.choice((c(22, 44, 40), c(26, 52, 44), c(18, 36, 36))))
    cv.ellipse(x - r * .6, base - r * 2.1, x, base - r * 1.5, c(44, 80, 62))


def lamp(cv, x, base):
    cv.rect(x - .6, base - 16, x + .6, base, c(24, 26, 36))
    cv.rect(x - 2, base - 18.6, x + 2, base - 15.6, INK)
    cv.rect(x - 1.4, base - 18, x + 1.4, base - 16.2, c(255, 236, 180))
    cv.glow(x, base - 17, 22, c(255, 200, 120), .42)


# ---------------------------------------------------------------- sky
def sky():
    w, h = 384, 172
    cv = Canvas(w, h)
    a = np.zeros((h * S, w * S, 4), np.uint8)
    top, mid, low = np.array([4, 4, 16]), np.array([14, 10, 40]), np.array([52, 30, 86])
    for y in range(h * S):
        t = y / (h * S)
        col = top + (mid - top) * min(1, t / .55) if t < .55 else mid + (low - mid) * ((t - .55) / .45)
        a[y, :, :3] = np.floor(col / 4) * 4
        a[y, :, 3] = 255
    cv.im = Image.fromarray(a, 'RGBA'); cv.d = ImageDraw.Draw(cv.im)
    for _ in range(230):
        x, y = rng.random() * w, rng.random() * h * .62
        cv.px(x, y, rng.choice((c(255, 255, 255), c(190, 210, 255), c(255, 240, 200), c(120, 140, 200))))
    cv.ellipse(304, 18, 318, 32, c(250, 244, 222))
    cv.ellipse(309, 21, 312, 24, c(222, 214, 194)); cv.ellipse(313, 26, 316, 29, c(226, 220, 200))
    cv.im = bloom(cv.im, 230, 10, .5)
    # Uetliberg on the left with its TV tower, Zürichberg on the right.
    hills = [(0, 122), (40, 104), (90, 92), (130, 96), (170, 112), (220, 124), (260, 118), (320, 104), (384, 112), (384, 172), (0, 172)]
    cv.poly(hills, c(22, 20, 46))
    cv.poly([(0, 134), (60, 126), (140, 130), (230, 138), (300, 130), (384, 136), (384, 172), (0, 172)], c(30, 26, 58))
    cv.rect(96, 52, 98, 94, c(40, 40, 64)); cv.rect(94.5, 60, 99.5, 63, c(40, 40, 64))
    cv.px(97, 51, c(255, 60, 60)); cv.glow(97, 51, 6, c(255, 60, 60), .5)
    for _ in range(90):  # houses on the hillsides
        x = rng.random() * w; y = 128 + rng.random() * 30
        if rng.random() < .5:
            cv.px(x, y, rng.choice(LIT))
    return cv.im


# ---------------------------------------------------------------- the bank
def bank():
    cv = Canvas(BANK_W, BANK_H)
    marks = {}
    # Far layer first: the ETH dome and the big churches stand behind.
    def far_houses(x0, x1, base):
        x = x0
        while x < x1:
            w = rng.choice((18, 22, 26, 30))
            col = night(night(rng.choice(PALETTE)))
            top = base - rng.choice((26, 32, 38, 44))
            cv.rect(x, top, x + w, base, col)
            roof(cv, x, w, top, 'gable', c(40, 30, 40), ridge=c(80, 80, 120))
            for f in range(int((base - top) // 10)):
                for k in range(int(w // 7)):
                    if rng.random() < .45:
                        cv.rect(x + 2 + k * 7, top + 4 + f * 10, x + 4.4 + k * 7, top + 7.6 + f * 10, rng.choice(LIT))
            x += w + rng.choice((0, 2, 4))
    far_houses(0, BANK_W, QUAY - 26)

    # The ETH on the hill: long facade with the green dome.
    ex = 1360
    cv.rect(ex - .5, 52 - .5, ex + 150.5, 112, INK)
    cv.rect(ex, 52, ex + 150, 112, night((206, 196, 170)))
    for f in range(4):
        for k in range(18):
            window(cv, ex + 4 + k * 8.2, 58 + f * 13, 3.6, 7, rng.random() < .4, arched=f == 0)
    cv.ellipse(ex + 52, 18, ex + 98, 66, INK)
    cv.ellipse(ex + 53, 19, ex + 97, 66, c(58, 112, 104))
    cv.ellipse(ex + 58, 22, ex + 74, 40, c(96, 154, 138))
    cv.rect(ex + 72, 10, ex + 78, 22, INK); cv.rect(ex + 73, 11, ex + 77, 22, c(80, 130, 120))
    marks['eth'] = ex + 75

    # Big landmarks.
    tower(cv, 330, 26, 40, QUAY - 8, (204, 182, 140), 'dome')                 # Grossmünster
    tower(cv, 370, 26, 40, QUAY - 8, (204, 182, 140), 'dome')
    cv.rect(320, 96, 406, QUAY, night((198, 176, 136)))                      # its nave
    cv.poly([(318, 96), (363, 74), (408, 96)], c(70, 46, 44))
    for k in range(9):
        window(cv, 324 + k * 9.2, 104, 4, 12, rng.random() < .5, arched=True)
    marks['grossmuenster'] = 363
    tower(cv, 640, 18, 56, QUAY - 6, (176, 170, 160), 'spire', belfry=False)  # Fraumünster
    cv.rect(600, 100, 660, QUAY, night((176, 170, 160)))
    cv.poly([(598, 100), (630, 84), (662, 100)], c(60, 48, 52))
    for k in range(6):
        window(cv, 604 + k * 9, 108, 3.6, 14, rng.random() < .6, arched=True)
    marks['fraumuenster'] = 649
    tower(cv, 760, 30, 46, QUAY - 10, (214, 196, 168), 'spire', belfry=True)  # St. Peter, giant clock
    cv.ellipse(763, 52, 787, 76, c(30, 30, 40)); cv.ellipse(764, 53, 786, 75, c(250, 236, 190))
    cv.line([(775, 64), (775, 55)], INK, .9); cv.line([(775, 64), (782, 67)], INK, .9)
    cv.glow(775, 64, 30, c(255, 220, 140), .4)
    marks['stpeter'] = 775

    # Houses along the quay, with gaps for the landmarks' fronts.
    x = 0
    plan = []
    while x < BANK_W:
        w = rng.choice((20, 24, 28, 30, 34, 40))
        plan.append((x, w))
        x += w + rng.choice((0, 0, 1, 2))
    skip = [(326, 410), (596, 664), (842, 914), (944, 1052), (1184, 1252), (1796, 2100)]
    for x, w in plan:
        if any(a - 4 < x + w and x < b + 4 for a, b in skip):
            continue
        house(cv, x, w, rng.choice((3, 4, 4, 5, 5, 6)))

    # The UBS branch: sandstone with the red letters lit up.
    ux = 846
    cv.rect(ux - .5, 70 - .5, ux + 66.5, QUAY, INK)
    cv.rect(ux, 70, ux + 66, QUAY, night((214, 198, 172)))
    for f in range(6):
        for k in range(7):
            window(cv, ux + 4 + k * 9, 82 + f * 10.4, 4.2, 6.6, rng.random() < .7)
    cv.rect(ux + 12, 72, ux + 54, 80, c(20, 14, 18))
    cv.d.text(((ux + 33) * S, 76 * S), 'UBS', fill=c(255, 40, 50), font=font(7.5), anchor='mm')
    cv.glow(ux + 33, 76, 26, c(255, 40, 50), .4)
    marks['ubs'] = ux + 33

    # The Rathaus, standing in the river on its arches.
    rx = 948
    cv.rect(rx - .5, 86 - .5, rx + 100.5, WATER_TOP, INK)
    cv.rect(rx, 86, rx + 100, QUAY + 4, night((226, 206, 160)))
    cv.rect(rx, 86, rx + 100, 89, night((240, 226, 190)))
    for f in range(3):
        for k in range(10):
            window(cv, rx + 5 + k * 9.6, 96 + f * 16, 4.6, 9, rng.random() < .75, c(40, 92, 60), arched=f == 0)
    for k in range(5):
        ax = rx + 6 + k * 19
        cv.rect(ax, QUAY - 4, ax + 14, WATER_TOP, c(30, 26, 34))
        cv.ellipse(ax, QUAY - 10, ax + 14, QUAY + 2, c(30, 26, 34))
    roof(cv, rx, 100, 86, 'hip', c(84, 46, 40))
    marks['rathaus'] = rx + 50

    # The old Credit Suisse branch, dark, its sign half dead.
    cx = 1188
    cv.rect(cx - .5, 78 - .5, cx + 60.5, QUAY, INK)
    cv.rect(cx, 78, cx + 60, QUAY, night((150, 156, 170)))
    for f in range(6):
        for k in range(6):
            window(cv, cx + 4 + k * 9.4, 92 + f * 9.6, 4.6, 5.8, False)
    cv.rect(cx + 2, 80, cx + 58, 87, c(12, 16, 30))
    for i, ch in enumerate('CREDIT SUISSE'):
        lit = ch != ' ' and i not in (8, 10)
        cv.d.text(((cx + 5 + i * 4.2) * S, 83.6 * S), ch, fill=c(120, 170, 255) if lit else c(40, 46, 70), font=font(4.6), anchor='mm')
    cv.glow(cx + 26, 83, 18, c(90, 140, 255), .25)
    marks['cs'] = cx + 30

    # Landesmuseum castle and the Hauptbahnhof at the end.
    lx = 1800
    cv.rect(lx, 74, lx + 110, QUAY, night((206, 200, 186)))
    for k in range(9):
        cv.rect(lx + k * 12.2, 70, lx + k * 12.2 + 7, 74, night((206, 200, 186)))
    for f in range(4):
        for k in range(10):
            window(cv, lx + 6 + k * 10.4, 82 + f * 16, 4, 9, rng.random() < .45, arched=True)
    for tx, tw, th in ((lx - 6, 22, 30), (lx + 70, 26, 58), (lx + 100, 18, 22)):
        cv.rect(tx - .5, th - .5, tx + tw + .5, QUAY, INK)
        cv.rect(tx, th, tx + tw, QUAY, night((214, 208, 192)))
        cv.rect(tx, th, tx + 1.2, QUAY, night((240, 236, 222)))
        for y in np.arange(th + 10, QUAY - 12, 15):
            window(cv, tx + tw / 2 - 2, y, 4, 8, rng.random() < .5, arched=True)
        cv.poly([(tx - 2, th + .5), (tx + tw / 2, th - tw * 1.3), (tx + tw + 2, th + .5)], INK)
        cv.poly([(tx - 1, th), (tx + tw / 2, th - tw * 1.3 + 1.5), (tx + tw + 1, th)], c(70, 60, 74))
        cv.poly([(tx - 1, th), (tx + tw / 2, th - tw * 1.3 + 1.5), (tx + tw * .4, th)], c(104, 92, 112))
    marks['landesmuseum'] = lx + 80
    hx = 1930
    cv.rect(hx - .5, 64 - .5, hx + 170, QUAY, INK)
    cv.rect(hx, 64, hx + 170, QUAY, night((212, 196, 166)))
    cv.ellipse(hx + 50, 50, hx + 120, 120, INK)
    cv.ellipse(hx + 52, 52, hx + 118, 118, night((230, 216, 186)))
    glass, frame = c(176, 128, 92), c(70, 46, 50)
    cv.ellipse(hx + 60, 60, hx + 110, 110, glass)
    cv.rect(hx + 50, 85, hx + 120, QUAY, night((212, 196, 166)))
    cv.rect(hx + 60, 96, hx + 110, QUAY, glass)
    # The station hall's glass: a lead grid with a few panes lit warmer.
    for k in range(7):
        cv.rect(hx + 60 + k * 8, 60, hx + 61 + k * 8, 85, frame)
        cv.rect(hx + 60 + k * 8, 96, hx + 61 + k * 8, QUAY, frame)
    for y in (70, 78, 104, 114, 124, 134):
        cv.rect(hx + 60, y, hx + 110, y + .7, frame)
    for k in range(6):
        if k % 2:
            cv.rect(hx + 61.5 + k * 8, 104.7, hx + 67.5 + k * 8, 113.5, c(236, 186, 120))
    for side in (hx + 6, hx + 126):
        for f in range(5):
            for k in range(4):
                window(cv, side + k * 10, 74 + f * 14, 4.4, 8, rng.random() < .65, arched=f == 0)
    cv.rect(hx + 70, 66, hx + 100, 73, c(20, 20, 30))
    cv.d.text(((hx + 85) * S, 69.6 * S), 'ZÜRICH HB', fill=c(255, 255, 255), font=font(4.6), anchor='mm')
    cv.glow(hx + 85, 96, 44, c(255, 190, 120), .16)
    marks['hb'] = hx + 85

    # Lindenhof: the linden trees on the hill.
    for k in range(8):
        tree(cv, 1530 + k * 22 + rng.random() * 6, QUAY - 18 + (k % 2) * 4, 12 + (k % 3) * 2)

    # The quay: stone wall, railing, lamps and trees, boats moored below.
    cv.rect(0, QUAY, BANK_W, WATER_TOP, c(70, 66, 74))
    for y in np.arange(QUAY + 3, WATER_TOP, 4):
        off = 0 if int(y) % 8 < 4 else 6
        cv.rect(0, y, BANK_W, y + .5, c(46, 42, 52))
        for x in np.arange(off, BANK_W, 12):
            cv.rect(x, y - 3.5, x + .5, y, c(46, 42, 52))
    cv.rect(0, QUAY, BANK_W, QUAY + 1.6, c(130, 124, 132))
    cv.rect(0, WATER_TOP - 2, BANK_W, WATER_TOP, c(32, 34, 48))
    cv.rect(0, QUAY - 6, BANK_W, QUAY - 5.2, c(28, 28, 40))
    for x in np.arange(0, BANK_W, 6):
        cv.rect(x, QUAY - 6, x + .6, QUAY, c(28, 28, 40))
    for x in np.arange(30, BANK_W, 96):
        if not (948 < x < 1050):
            tree(cv, x + 44, QUAY, 10)
            lamp(cv, x, QUAY)
    for x in np.arange(140, BANK_W - 100, 260):
        bx = x + rng.random() * 40
        cv.poly([(bx, WATER_TOP - 6), (bx + 26, WATER_TOP - 6), (bx + 22, WATER_TOP - 1), (bx + 4, WATER_TOP - 1)], INK)
        cv.poly([(bx + 1, WATER_TOP - 5.5), (bx + 25, WATER_TOP - 5.5), (bx + 21.5, WATER_TOP - 1.5), (bx + 4.5, WATER_TOP - 1.5)],
                rng.choice((c(200, 200, 210), c(60, 100, 160), c(150, 50, 50))))
    return cv.im, marks


def bloom(im, threshold, radius, k):
    """Soft light around everything brighter than threshold."""
    a = np.array(im).astype(float)
    lum = a[..., :3].max(2)
    bright = np.where((lum > threshold)[..., None] & (a[..., 3:] > 0), a[..., :3], 0)
    glow = np.array(Image.fromarray(bright.astype(np.uint8)).filter(ImageFilter.GaussianBlur(radius))).astype(float)
    a[..., :3] = np.clip(a[..., :3] + glow * k, 0, 255)
    return Image.fromarray(a.astype(np.uint8), 'RGBA')


def light_pass(im):
    """Warm window and lamp light spilling over the facades, soft bloom,
    and a fine plaster grain, the way the hand-drawn streets are lit."""
    a = np.array(im).astype(float)
    opaque = a[..., 3] > 0
    lum = a[..., :3].max(2)
    warm = (lum > 200) & (a[..., 0] > a[..., 2] + 40) & opaque
    spill = np.array(Image.fromarray((warm * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(14))).astype(float) / 255
    spill = np.clip(spill * 2.2, 0, 1)[..., None]
    a[..., :3] = a[..., :3] * (1 + spill * .55) + spill * np.array([70, 30, -10])
    grain = np.random.default_rng(7).normal(0, 5, a.shape[:2])[..., None]
    a[..., :3] += grain * opaque[..., None]
    a[..., :3] = np.floor(np.clip(a[..., :3], 0, 255) / 3) * 3
    return bloom(Image.fromarray(a.astype(np.uint8), 'RGBA'), 215, 5, .45)


def reflection(bank_im):
    """The bank turned upside down on the water: squashed, darker and
    bluer, gently waving, with each light drawn out into a long soft
    streak the way wet asphalt mirrors the neon in the street levels."""
    a = np.array(bank_im).astype(float)
    h = 54 * S
    src = a[(WATER_TOP - 92) * S:WATER_TOP * S][::-1]
    # Squash vertically: the far bank looks lower on the water.
    rows = np.minimum((np.arange(h) * 1.7).astype(int), src.shape[0] - 1)
    src = src[rows]
    lum = src[..., :3].max(2)
    bright = np.where((lum > 160)[..., None], src[..., :3], 0)
    streak = ndimage_max(bright, 34)
    streak = np.array(Image.fromarray(streak.astype(np.uint8)).filter(ImageFilter.BoxBlur(1))).astype(float)
    out = np.zeros((h, a.shape[1], 4))
    for y in range(h):
        k = 1 - y / h
        band = y // S  # waves move in whole unit-rows, like hand-drawn ripples
        shift = int(round(math.sin(band * .8) * 1.5 + math.sin(band * .31) * 1.5)) * S // 2
        row = np.roll(src[y, :, :3], shift, axis=0) * .26 + np.array([12, 8, 32])
        lit = np.roll(streak[y], shift, axis=0) * (.75 * k + .15) * (.85 if band % 3 else .6)
        out[y, :, :3] = np.maximum(row, lit)
        out[y, :, 3] = 255 * (.25 + .6 * k)
    out[..., :3] = np.floor(np.clip(out[..., :3], 0, 255) / 4) * 4
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8), 'RGBA')


def ndimage_max(img, length):
    from scipy import ndimage
    return ndimage.maximum_filter1d(img, length, axis=0, origin=-(length // 2))


def water():
    """A 192 x 54 unit strip of river: deep blue, darker below, with
    ripples. It tiles left to right."""
    w, h = 192, 54
    a = np.zeros((h * S, w * S, 4), np.uint8)
    for y in range(h * S):
        t = y / (h * S)
        a[y, :, :3] = np.floor((np.array([30, 22, 70]) * (1 - t) + np.array([10, 8, 30]) * t) / 4) * 4
        a[y, :, 3] = 255
    im = Image.fromarray(a, 'RGBA'); d = ImageDraw.Draw(im)
    for _ in range(260):
        y = rng.random() ** 1.4 * h
        x = rng.random() * w
        ln = 2 + rng.random() * 9 * (1 - y / h * .6)
        col = rng.choice((c(70, 60, 150), c(110, 90, 200), c(50, 40, 110), c(255, 170, 90), c(200, 110, 220)))
        for wrap in (0, -w, w):
            d.rectangle([round((x + wrap) * S), round(y * S), round((x + wrap + ln) * S), round(y * S)], fill=col)
    return im


BRIDGE_WATER = 152  # the far waterline as the level draws it (bank raised 18)
BRIDGE_TOP = 14     # headroom above the deck for the lamps and walkers


class Shifted:
    """Draws onto a canvas with every y moved down by dy."""
    def __init__(self, cv, dy):
        self.cv, self.dy = cv, dy

    def rect(self, x0, y0, x1, y1, col):
        self.cv.rect(x0, y0 + self.dy, x1, y1 + self.dy, col)

    def poly(self, pts, col):
        self.cv.poly([(x, y + self.dy) for x, y in pts], col)

    def ellipse(self, x0, y0, x1, y1, col):
        self.cv.ellipse(x0, y0 + self.dy, x1, y1 + self.dy, col)

    def line(self, pts, col, w=1):
        self.cv.line([(x, y + self.dy) for x, y in pts], col, w)

    def glow(self, x, y, r, col, k=.5):
        self.cv.glow(x, y + self.dy, r, col, k)


def bridge():
    """A stone bridge seen from the river as it passes overhead: the
    balustrade and lamps against the sky, the cornice and the arch ring
    of the deck, and the far pier standing in the water behind the lane,
    with its cutwater, moss line and a lamp's light running down it."""
    w, h = 150, BRIDGE_WATER + BRIDGE_TOP
    base = Canvas(w, h)
    cv = Shifted(base, BRIDGE_TOP)
    stone = night((150, 140, 128))
    lite, dark, deep = shade(stone, 1.25), shade(stone, .62), shade(stone, .4)
    # The far pier: dressed stone courses, lit from the lamp above.
    px0, px1 = 48, 102
    cv.rect(px0 - .5, 30, px1 + .5, BRIDGE_WATER, INK)
    cv.rect(px0, 30, px1, BRIDGE_WATER, dark)
    for k, y in enumerate(np.arange(36, BRIDGE_WATER, 6)):
        cv.rect(px0, y, px1, y + .6, deep)
        off = 9 if k % 2 else 0
        for x in np.arange(px0 + off, px1, 18):
            cv.rect(x, y - 6, x + .6, y, deep)
    cv.rect(px0, 30, px0 + 3, BRIDGE_WATER, shade(stone, .85))      # lit edge
    cv.rect(px1 - 2, 30, px1, BRIDGE_WATER, shade(stone, .48))      # shadow edge
    cv.rect(px0, BRIDGE_WATER - 14, px1, BRIDGE_WATER - 8, c(36, 58, 52))   # moss line
    cv.rect(px0, BRIDGE_WATER - 8, px1, BRIDGE_WATER, c(28, 30, 44))       # wet stone
    # Cutwater: a pointed prow facing upstream, catching the light.
    cv.poly([(px0 - 6, BRIDGE_WATER), (px0, BRIDGE_WATER - 22), (px0, BRIDGE_WATER)], INK)
    cv.poly([(px0 - 4.5, BRIDGE_WATER - .5), (px0, BRIDGE_WATER - 19), (px0, BRIDGE_WATER - .5)], lite)
    cv.glow((px0 + px1) / 2, 44, 40, c(255, 196, 120), .28)
    # The deck: arch ring, spandrel, cornice and balustrade.
    under = shade(stone, .5)
    cv.poly([(0, 0), (w, 0), (w, 30), (px1 + 2, 34), ((px0 + px1) / 2, 40), (px0 - 2, 34), (0, 30)], INK)
    cv.poly([(0, 0), (w, 0), (w, 28.5), (px1 + 2, 32.5), ((px0 + px1) / 2, 38.5), (px0 - 2, 32.5), (0, 28.5)], under)
    # Voussoirs: the wedge stones of the arch ring along the soffit.
    for x in np.arange(2, w, 7):
        t = abs(x - w / 2) / (w / 2)
        y = 38.5 - 10 * t
        cv.line([(x, y - 9), (x + (x - w / 2) * .04, y)], deep, 1)
    cv.rect(0, 10, w, 19, stone)
    for x in np.arange(0, w, 14):
        cv.rect(x, 10, x + .6, 19, dark)
    cv.rect(0, 14.4, w, 15, dark)
    cv.rect(0, 8, w, 10, lite)                    # cornice, moonlit
    cv.rect(0, 10, w, 10.8, INK)
    cv.rect(0, 19, w, 20, INK)
    cv.rect(0, 0, w, 1.6, lite)                   # hand rail
    cv.rect(0, 6.4, w, 8, stone)
    for x in np.arange(2, w, 5):                  # balusters
        cv.rect(x, 1.6, x + 2, 6.4, dark)
        cv.rect(x + .4, 2.4, x + 1.2, 5.6, stone)
    for x in (28, 122):
        cv.rect(x - 1.6, -6, x + 1.6, 8, INK)
        cv.rect(x - 1, -6, x + 1, 8, dark)
        cv.ellipse(x - 3, -12, x + 3, -5, c(255, 226, 160))
        cv.glow(x, -8, 26, c(255, 200, 130), .55)
    cv.glow(w / 2, 14, 70, c(150, 90, 200), .12)   # violet bounce from the city
    # Late walkers on the bridge, in silhouette.
    for x, tall in ((60, 9), (66, 8.4), (104, 9.2)):
        cv.rect(x - 1.4, -tall + 1.6, x + 1.4, 1.6, INK)
        cv.ellipse(x - 1.4, -tall - .8, x + 1.4, -tall + 2, INK)
    return base.im


if __name__ == '__main__':
    import os
    sky().save(os.path.join(out, 'limmat-sky.png'))
    b, marks = bank()
    b = light_pass(b)
    b.save(os.path.join(out, 'limmat-bank.png'))
    reflection(b).save(os.path.join(out, 'limmat-reflect.png'))
    water().save(os.path.join(out, 'limmat-water.png'))
    light_pass(bridge()).save(os.path.join(out, 'limmat-bridge.png'))
    print(json.dumps(marks, separators=(',', ':')))
