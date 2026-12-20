"""Tiny pixel-art painter used to draw the TOI-BOT and Die Kurve parts.

A part is laid out in game units and painted at P pixels per unit. Each
shape gets a material (a colour ramp) and a bevel; the painter turns the
bevels into a height field, lights it from the upper left like the hero
sheets, snaps the result onto the material's ramp, adds hard specular
glints, dark seams between overlapping plates and a thick ink outline.
Decals (text, stripes, rivets, panel grooves) go on top.
"""
import math
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage

P = 3          # pixels per game unit
M = 4          # margin in pixels for the outline
INK = (12, 13, 24, 255)

def hexc(h, a=255):
    h = h.lstrip('#')
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), a)

# Ramps run dark to light; the last entry is the glint.
MAT = {
    'blue':   ['#081f52', '#0c3a86', '#155fbd', '#2482e2', '#4aa6ff', '#a6dcff', '#ffffff'],
    'blue2':  ['#06183f', '#0a2f6e', '#114c9c', '#1a6ac8', '#3b8ce6', '#8ac6ff', '#ffffff'],
    'white':  ['#3a4460', '#66748f', '#97a4bd', '#c3cddd', '#e6ecf5', '#ffffff', '#ffffff'],
    'chrome': ['#2a3044', '#4c5670', '#7c8aa6', '#b4c0d6', '#dfe7f3', '#ffffff', '#ffffff'],
    'steel':  ['#141a28', '#262f44', '#3e4a66', '#5d6c8c', '#8898b8', '#c4d2ec', '#ffffff'],
    'dark':   ['#0a0d18', '#141a2a', '#202a40', '#323e58', '#4a5a78', '#7a8cb0', '#d0dcf0'],
    'gold':   ['#3a1e06', '#6a3a0c', '#a2661a', '#d0962e', '#f2c24e', '#ffe9a0', '#fffbe6'],
    'gold2':  ['#2a1404', '#4e2a08', '#7a4c14', '#a47024', '#c89640', '#e8c27a', '#fff4d6'],
    'red':    ['#3c060c', '#701018', '#ac1c26', '#de3440', '#ff6670', '#ffb0b4', '#ffffff'],
    'orange': ['#4a1a00', '#8c3a06', '#d0620e', '#ff8a1f', '#ffb04e', '#ffdca0', '#ffffff'],
    'amber':  ['#4a3000', '#8a5c00', '#d09a10', '#ffcf3a', '#ffe680', '#fff4c4', '#ffffff'],
    'glass':  ['#02050c', '#061022', '#0c1c38', '#14304f', '#20486e', '#5a8cc0', '#d8ecff'],
    'ivory':  ['#5a5248', '#8e867a', '#bcb4a6', '#e0d9cc', '#f6f2ea', '#ffffff', '#ffffff'],
    'wood':   ['#2a160a', '#4a2a14', '#6e4422', '#946032', '#b88250', '#dcae7e', '#fff0d8'],
    'teal':   ['#0c2a32', '#1a4652', '#2e6c78', '#4e94a0', '#7ebcc6', '#c4eef4', '#ffffff'],
    'navy':   ['#050a1c', '#0b1636', '#142656', '#1f3a7a', '#2f56a8', '#6a92dc', '#ffffff'],
    'green':  ['#0a2a10', '#18501c', '#2c8a30', '#4cc048', '#8cf06a', '#d4ffb8', '#ffffff'],
}
RAMPS = {k: [hexc(c) for c in v] for k, v in MAT.items()}
LIGHT = np.array([-0.55, -0.72, 0.62]); LIGHT /= np.linalg.norm(LIGHT)
HALF = LIGHT + np.array([0, 0, 1.0]); HALF /= np.linalg.norm(HALF)


class Part:
    def __init__(self, box, pivot=(0, 0), density=None):
        self.P = density or P
        P_ = self.P
        self.x0, self.y0, x1, y1 = box
        self.w = int(math.ceil((x1 - self.x0) * P_)) + 2 * M
        self.h = int(math.ceil((y1 - self.y0) * P_)) + 2 * M
        self.pivot = pivot
        self.mat = np.full((self.h, self.w), -1, int)
        self.hgt = np.zeros((self.h, self.w))
        self.prim = np.full((self.h, self.w), -1, int)
        self.shine = np.ones((self.h, self.w))
        self.mats = []
        self.n = 0
        self.decals = []

    def px(self, x, y):
        return ((x - self.x0) * self.P + M, (y - self.y0) * self.P + M)

    def _mask(self, kind, *a, **k):
        im = Image.new('L', (self.w, self.h), 0)
        d = ImageDraw.Draw(im)
        if kind == 'poly':
            d.polygon([self.px(x, y) for x, y in a[0]], fill=255)
        elif kind == 'ellipse':
            x0, y0 = self.px(a[0], a[1]); x1, y1 = self.px(a[2], a[3])
            d.ellipse([x0, y0, x1 - 1, y1 - 1], fill=255)
        elif kind == 'rect':
            x0, y0 = self.px(a[0], a[1]); x1, y1 = self.px(a[2], a[3])
            r = k.get('r', 0) * self.P
            d.rounded_rectangle([x0, y0, x1 - 1, y1 - 1], radius=r, fill=255)
        elif kind == 'line':
            pts = [self.px(x, y) for x, y in a[0]]
            d.line(pts, fill=255, width=max(1, int(round(a[1] * self.P))), joint='curve')
            r = a[1] * self.P / 2
            for x, y in (pts[0], pts[-1]):
                d.ellipse([x - r, y - r, x + r, y + r], fill=255)
        return np.array(im) > 127

    def shape(self, kind, *a, mat='steel', bevel=1.5, z=0, dome=False, shine=1.0, clip=None, curve=.55, **k):
        """Add a plate. bevel in game units: how far in from the edge the
        surface stays rounded. dome=True makes it round all the way."""
        m = self._mask(kind, *a, **k)
        if clip is not None:
            m &= clip
        if not m.any():
            return m
        d = ndimage.distance_transform_edt(m) / self.P
        if dome:
            R = max(d.max(), 1e-3)
            t = np.clip(d / R, 0, 1)
            h = z + R * np.sqrt(1 - (1 - t) ** 2)
        else:
            t = np.clip(d / max(bevel, 1e-3), 0, 1)
            h = z + bevel * np.sqrt(1 - (1 - t) ** 2)
            # A gentle swell over the whole plate so light rolls across it.
            R = max(d.max(), 1e-3)
            u = np.clip(d / R, 0, 1)
            h = h + curve * R * np.sqrt(1 - (1 - u) ** 2)
        if mat not in self.mats:
            self.mats.append(mat)
        self.mat[m] = self.mats.index(mat)
        self.hgt[m] = h[m]
        self.prim[m] = self.n
        self.shine[m] = shine
        self.n += 1
        return m

    def recolor(self, kind, *a, mat, clip=None, **k):
        """Repaint part of a plate in another material, keeping its shape."""
        m = self._mask(kind, *a, **k) & (self.mat >= 0)
        if clip is not None:
            m &= clip
        if mat not in self.mats:
            self.mats.append(mat)
        self.mat[m] = self.mats.index(mat)
        return m

    def decal(self, fn):
        self.decals.append(fn)

    def groove(self, pts, width=0.5):
        """A pressed-in panel line: dark seam with a lit lower lip."""
        def f(img, part):
            d = ImageDraw.Draw(img)
            q = [part.px(x, y) for x, y in pts]
            d.line(q, fill=(0, 0, 0, 120), width=max(1, int(width * part.P)))
            d.line([(x, y + max(1, int(width * part.P))) for x, y in q], fill=(255, 255, 255, 60), width=1)
        self.decal(f)

    def rivet(self, x, y):
        def f(img, part):
            d = ImageDraw.Draw(img)
            cx, cy = part.px(x, y)
            d.rectangle([cx - 1, cy - 1, cx, cy], fill=(255, 255, 255, 200))
            d.rectangle([cx + 1, cy + 1, cx + 1, cy + 1], fill=(0, 0, 0, 170))
        self.decal(f)

    def text(self, s, x, y, size, color, anchor='mm', font='DejaVuSans-Bold.ttf'):
        def f(img, part):
            d = ImageDraw.Draw(img)
            try:
                fnt = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/' + font, int(size * part.P))
            except OSError:
                fnt = ImageFont.load_default()
            d.text(part.px(x, y), s, fill=color, font=fnt, anchor=anchor)
        self.decal(f)

    def flat(self, kind, *a, color, **k):
        """A flat painted area (sticker, stripe) on top of the shading."""
        def f(img, part):
            m = part._mask(kind, *a, **k)
            arr = np.array(img)
            c = np.array(color if len(color) == 4 else (*color, 255))
            a_ = c[3] / 255
            arr[m, :3] = (arr[m, :3] * (1 - a_) + c[:3] * a_).astype(np.uint8)
            img.paste(Image.fromarray(arr))
        self.decal(f)

    def render(self, outline=2, seams=True, glints=True, smooth=False, rim=None, rim_w=2.5, ink=INK):
        """smooth: shade with 16 tones per material and no dither, like the
        hand-painted sheets. rim: an (r, g, b) back light along the right
        and lower edges, rim_w pixels deep."""
        has = self.mat >= 0
        gy, gx = np.gradient(ndimage.gaussian_filter(self.hgt, 0.6) * self.P)
        gx /= self.P; gy /= self.P
        n = np.dstack([-gx, -gy, np.ones_like(gx)])
        n /= np.linalg.norm(n, axis=2, keepdims=True)
        diff = np.clip(n @ LIGHT, 0, 1)
        spec = np.clip(n @ HALF, 0, 1) ** 28 * self.shine
        out = np.zeros((self.h, self.w, 4), np.uint8)
        for i, name in enumerate(self.mats):
            ramp = RAMPS[name]
            if smooth:
                ramp = fine_ramp(ramp)
            body = len(ramp) - 1
            sel = self.mat == i
            v = -0.05 + 1.12 * diff[sel] ** 1.2
            # Ordered dither on the band edges, like the sprite sheets.
            yy, xx = np.nonzero(sel)
            bayer = np.array([[0, 2], [3, 1]])[yy % 2, xx % 2] / 4 - 0.375
            if smooth:
                bayer = bayer * 0
            idx = np.clip(np.floor(v * (body - 1) + 0.5 + bayer * 0.35), 0, body - 1).astype(int)
            col = np.array(ramp)[idx]
            if glints:
                g = spec[sel] > 0.55
                col[g] = ramp[body]
                g2 = (spec[sel] > 0.3) & ~g
                col[g2] = ramp[body - 1]
            out[sel] = col
        if seams:
            # Dark seam where a later plate overlaps an earlier one.
            pr = self.prim
            for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nb = np.roll(np.roll(pr, dy, 0), dx, 1)
                edge = has & (nb > pr) & (nb >= 0)
                for i, name in enumerate(self.mats):
                    sel = edge & (self.mat == i)
                    out[sel] = RAMPS[name][0]
        if rim is not None:
            out = rim_light(out, has, rim, rim_w)
        img = Image.fromarray(out, 'RGBA')
        for f in self.decals:
            f(img, self)
        arr = np.array(img)
        # Decals never paint outside the plates.
        arr[~has] = 0
        alpha = arr[..., 3] > 0
        if outline:
            ring = ndimage.binary_dilation(alpha, iterations=outline) & ~alpha
            arr[ring] = ink
        return Image.fromarray(arr, 'RGBA')

    def pivot_px(self):
        return self.px(*self.pivot)


def fine_ramp(ramp, steps=16):
    """Spread a ramp's body colours over more tones; keep the glint."""
    body = np.array(ramp[:-1], float)
    t = np.linspace(0, len(body) - 1, steps)
    lo = np.floor(t).astype(int); hi = np.minimum(lo + 1, len(body) - 1); f = (t - lo)[:, None]
    fine = body[lo] * (1 - f) + body[hi] * f
    return [tuple(int(round(v)) for v in col) for col in fine] + [ramp[-1]]


def rim_light(out, has, col, width):
    """Night back light: brighten pixels near the silhouette whose edge
    faces right or down, fading inwards."""
    d = ndimage.distance_transform_edt(has)
    gy, gx = np.gradient(ndimage.gaussian_filter(d, 1.2))
    facing = np.clip(-(gx * .8 + gy * .6) / (np.hypot(gx, gy) + 1e-6), 0, 1)
    k = np.clip(1 - (d - 1) / width, 0, 1) * facing * has
    o = out.astype(float)
    o[..., :3] = o[..., :3] * (1 - k[..., None] * .75) + np.array(col)[None, None, :] * k[..., None] * .75
    return np.clip(o, 0, 255).astype(np.uint8)


def darker(img, k=0.62, tint=(10, 16, 40)):
    a = np.array(img).astype(float)
    a[..., :3] = a[..., :3] * k + np.array(tint) * (1 - k) * 0.6
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGBA')


class Atlas:
    def __init__(self):
        self.items = []

    def add(self, name, img, pivot):
        self.items.append((name, img, pivot))

    def pack(self, width=1024):
        x = y = row = 0
        place = []
        for name, img, pv in sorted(self.items, key=lambda t: -t[1].height):
            if x + img.width > width:
                x = 0; y += row + 1; row = 0
            place.append((name, img, pv, x, y))
            x += img.width + 1; row = max(row, img.height)
        H = y + row + 1
        sheet = Image.new('RGBA', (width, H), (0, 0, 0, 0))
        meta = {}
        for name, img, pv, x, y in place:
            sheet.paste(img, (x, y))
            meta[name] = [x, y, img.width, img.height, round(pv[0], 1), round(pv[1], 1)]
        return sheet, meta
