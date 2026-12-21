"""Cut the two jet-ski sheets of the Limmat level into game atlases.

heroes: the four friends on their aquascooters, one band each (Lucky,
Uli, Grande Drago, Bibini), two labelled rows per band: idle, drive,
punch, kick, then hit, knockdown, get up, dodge (boost) and defeat.
banker: the UBS banker on his jet-ski, one labelled row per animation
(idle, walk, run, shoot, throw, hit / knockback with get up beside it,
defeat with the loose props beside it).

Every frame is matted off the sheet background and used as drawn. Frames
are anchored on the jet-ski: the ski is found in each frame by matching it
against the band's first idle frame, so the rider does not jitter between
animations. The anchor sits under the rider's seat, on the water line.

The banker faces right on the sheet. Mirrored to face left, his "UBS"
sticker would read backwards, so each frame also gets a patch of the
sticker (as drawn), placed so that drawn unmirrored over the mirrored
frame it covers the backwards lettering.

Some frames on the hero sheet show the wrong friend (Uli swimming in
Lucky's and Drago's get-up rows); those are left out (see WRONG).

The banker is drawn about twice as big as the friends on the sheets, so
he is packed at BANKER_SCALE to match their pixel size in the game.

Prints the two part tables for jetskis.js: [x, y, w, h, anchor x, anchor y]
in atlas pixels, named <who>_<animation><frame> (and <frame>_ubs for the
sticker patches).

    python3 -I tools/cut-jetskis.py heroes.webp banker.webp \\
        assets/jetski-heroes.png assets/ubs-banker.png
"""
import json, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd

hero_src, banker_src, hero_dst, banker_dst = sys.argv[1:5]

# -- Hero sheet layout -------------------------------------------------------
HEROES = ['lucky', 'uli', 'marco', 'bibi']
# Per band: top and bottom of the two panel rows, just under the rule along
# the top of the panels, and where the labels' tops are.
BANDS = [((15, 123, 6), (134, 250, 125)), ((271, 378, 261), (388, 503, 379)),
         ((521, 627, 512), (637, 749, 629)), ((769, 879, 760), (889, 1008, 881))]
# Per panel: animation, columns and frames. The labels' columns, and the
# rules between the panels (their rounded tops reach into the rows).
ROW_A = [('idle', 140, 433, 3), ('drive', 433, 856, 4), ('punch', 856, 1208, 4), ('kick', 1208, 1536, 4)]
ROW_B = [('hit', 140, 381, 3), ('knockdown', 381, 698, 3), ('getup', 698, 1025, 4),
         ('dodge', 1025, 1267, 2), ('defeat', 1267, 1536, 3)]
LABELS = {'A': [(146, 271), (456, 622), (864, 1011), (1215, 1353)],
          'B': [(146, 257), (368, 569), (709, 868), (1016, 1215), (1269, 1437)]}
DIVIDERS = {'A': [443, 852, 1203, 1526], 'B': [358, 699, 1005, 1260, 1526]}
LABEL_H = 32
WRONG = {('lucky', 'getup'): [0, 2, 3], ('marco', 'getup'): [0, 1]}

# -- Banker sheet layout -----------------------------------------------------
# name, y0, y1, x0, x1, frames
BANKER_ROWS = [('idle', 0, 143, 250, 1536, 7), ('walk', 148, 273, 118, 1536, 7),
               ('run', 278, 401, 118, 1536, 7), ('shoot', 406, 533, 118, 1536, 7),
               ('throw', 538, 665, 118, 1536, 7), ('hit', 671, 827, 118, 898, 5),
               ('getup', 671, 827, 905, 1536, 4), ('defeat', 831, 989, 118, 793, 5)]
PROPS = (831, 989, [('wreck', 905, 1080), ('goldbar', 1080, 1150), ('flash', 1150, 1232),
                    ('smoke', 1232, 1298), ('wake', 1298, 1536)])
GETUP_LABEL = (905, 672, 1000, 756)       # x0, y0, x1, y1 of "GET UP (ONCE)"
BANKER_SCALE = .55


RULES = ([74, 60, 80], 16), ([40, 16, 50], 10)   # panel frames, band lines


def foreground(px, bg, thresh, dividers=()):
    """Pixels that differ from the sheet's background colour, without the
    purple rules around the panels (long straight runs of their colours,
    and anything dull along the given divider columns)."""
    f = px.astype(int)
    fg = np.abs(f - bg).max(2) > thresh
    dull = (f.max(2) - f.min(2) < 45) & (f.max(2) < 125)
    for x in dividers:
        fg[:, max(0, x - 4):max(0, x + 5)] &= ~dull[:, max(0, x - 4):max(0, x + 5)]
        fg[:16, max(0, x - 16):max(0, x + 5)] &= ~dull[:16, max(0, x - 16):max(0, x + 5)]
    rule = np.zeros(fg.shape, bool)
    for colour, tol in RULES:
        rule |= np.abs(f - colour).max(2) < tol
    straight = (nd.binary_opening(rule, structure=np.ones((16, 1))) |
                nd.binary_opening(rule, structure=np.ones((1, 30))))
    return fg & ~nd.binary_dilation(straight, iterations=1)


def drop_rules(lab, n):
    """Labels of thin straight leftovers of the panel rules."""
    rules = []
    for i, (sy, sx) in enumerate(nd.find_objects(lab)):
        h, w = sy.stop - sy.start, sx.stop - sx.start
        if (w <= 6 and h >= 12) or (h <= 6 and w >= 40):
            rules.append(i + 1)
    return rules


def split(fg, count):
    """Column ranges of `count` frames side by side: cut at the emptiest
    column near each even split of the drawn width."""
    cols = nd.uniform_filter1d(fg.sum(0).astype(float), 7)
    xs = np.nonzero(fg.any(0))[0]
    x0, x1 = xs.min(), xs.max() + 1
    cuts = [x0]
    for k in range(1, count):
        guess = x0 + (x1 - x0) * k // count
        lo, hi = max(cuts[-1] + 20, guess - 26), min(x1 - 20, guess + 26)
        cuts.append(lo + int(np.argmin(cols[lo:hi])))
    return list(zip(cuts, cuts[1:] + [x1]))


def cut_row(px, fg, count, keep_piece=lambda piece, rgb: True):
    """Matte each frame of a row: the pieces whose centre falls in the
    frame's columns, holes filled, with the dark outline kept."""
    lab, n = nd.label(nd.binary_dilation(fg, iterations=2))
    rules = drop_rules(lab, n)
    fg = fg & ~np.isin(lab, rules)
    ranges = split(fg, count)
    # Splashes can touch the next frame: pieces never cross a cut.
    joined = nd.binary_dilation(fg, iterations=2)
    for c0, _ in ranges[1:]:
        joined[:, c0] = False
    lab, n = nd.label(joined)
    rules = drop_rules(lab, n)
    frames = []
    for c0, c1 in ranges:
        mine = []
        for i, (sy, sx) in enumerate(nd.find_objects(lab)):
            if i + 1 in rules or not c0 <= (sx.start + sx.stop) / 2 < c1:
                continue
            piece = lab == i + 1
            if piece.sum() < 30 or not keep_piece(piece & fg, px):
                continue
            mine.append(i + 1)
        own = np.isin(lab, mine)
        mask = nd.binary_fill_holes(nd.binary_closing(fg & own, iterations=2)) & own
        mask |= nd.binary_dilation(mask, iterations=1) & own
        ys, xs = np.nonzero(mask)
        y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
        rgba = np.dstack([px[y0:y1, x0:x1], (mask[y0:y1, x0:x1] * 255).astype(np.uint8)])
        frames.append({'rgba': rgba})
    return frames


def solid(rgba):
    """The frame without its splashes: hull, rider and props."""
    f = rgba.astype(int)
    splash = (f[..., 2] > f[..., 0] + 35) & (f[..., 2] > 120)
    return (f[..., 3] > 0) & ~splash


def anchor_on_ski(frames, ref, sure=.5):
    """Anchor each frame under the seat by finding the reference frame's
    jet-ski in it. Frames without a ski (swimming) keep their middle."""
    rs = solid(ref['rgba'])
    h = rs.shape[0]
    hull = rs[int(h * .55):]
    ys, xs = np.nonzero(hull)
    tmpl = hull[ys.min():ys.max() + 1, xs.min():xs.max() + 1].astype(float)
    th, tw = tmpl.shape
    ty, tx = int(h * .55) + ys.min(), xs.min()
    seat_x = np.nonzero(rs[:int(h * .45)])[1].mean()
    keel = np.nonzero(rs)[0].max()
    for f in frames:
        s = np.pad(solid(f['rgba']).astype(float), ((th, th), (tw, tw)))
        win = np.lib.stride_tricks.sliding_window_view(s, (th, tw))
        score = np.einsum('ijkl,kl->ij', win, tmpl) / (tmpl.sum() + win.sum(axis=(2, 3)) * .35 + 1e-6)
        j = np.unravel_index(np.argmax(score), score.shape)
        f['score'] = float(score[j])
        f['ski'] = f['score'] > sure
        if f['ski']:
            f['ax'] = j[1] - tw + (seat_x - tx)
            f['ay'] = j[0] - th + (keel - ty)
        else:
            m = f['rgba'][..., 3] > 0
            f['ax'] = np.nonzero(m)[1].mean()
            f['ay'] = np.nonzero(m)[0].max() - 2


def shrink(f, k):
    """The frame at k times its size (anchor included)."""
    img = Image.fromarray(f['rgba'], 'RGBA')
    size = (max(1, round(img.width * k)), max(1, round(img.height * k)))
    out = dict(f, rgba=np.array(img.resize(size, Image.LANCZOS)))
    out['ax'], out['ay'] = f['ax'] * k, f['ay'] * k
    return out


def pack(items, width=2048):
    """Shelf-pack (name, rgba) pieces; returns the atlas and positions."""
    order = sorted(items, key=lambda it: -it[1].shape[0])
    x = y = shelf = 0
    spots = {}
    for name, img in order:
        h, w = img.shape[:2]
        if x + w > width:
            x, y, shelf = 0, y + shelf + 1, 0
        spots[name] = (x, y)
        x += w + 1
        shelf = max(shelf, h)
    atlas = np.zeros((y + shelf + 1, width, 4), np.uint8)
    for name, img in items:
        sx, sy = spots[name]
        atlas[sy:sy + img.shape[0], sx:sx + img.shape[1]] = img
    used = np.nonzero(atlas[..., 3].any(0))[0].max() + 1
    return atlas[:, :used], spots


def table(frames, spots):
    out = {}
    for name, f in frames:
        x, y = spots[name]
        h, w = f['rgba'].shape[:2]
        out[name] = [int(x), int(y), int(w), int(h), round(float(f['ax']), 1), round(float(f['ay']), 1)]
    return out


# -- Heroes -------------------------------------------------------------------
sheet = np.array(Image.open(hero_src).convert('RGB'))
bg = np.median(sheet[300:360, 0:20].reshape(-1, 3), 0)
hero_frames = []
for hero, (row_a, row_b) in zip(HEROES, BANDS):
    cut = {}
    for (y0, y1, label_y), row, panels in ((row_a, 'A', ROW_A), (row_b, 'B', ROW_B)):
        for anim, x0, x1, count in panels:
            px = sheet[y0:y1, x0:x1].copy()
            # The labels sit over the top of the frames' rows.
            for lx0, lx1 in LABELS[row]:
                px[:label_y + LABEL_H - y0, max(0, lx0 - 3 - x0):max(0, lx1 + 3 - x0)] = bg
            fg = foreground(px, bg, 20, [x - x0 for x in DIVIDERS[row] if x0 - 6 < x < x1 + 6])
            frames = cut_row(px, fg, count)
            cut[anim] = [f for i, f in enumerate(frames) if i not in WRONG.get((hero, anim), [])]
    ref = cut['idle'][0]
    for anim, frames in cut.items():
        anchor_on_ski(frames, ref)
        hero_frames += [(f'{hero}_{anim}{i}', f) for i, f in enumerate(frames)]

atlas, spots = pack([(n, f['rgba']) for n, f in hero_frames])
Image.fromarray(atlas, 'RGBA').save(hero_dst, optimize=True)
print('HEROES', json.dumps(table(hero_frames, spots), separators=(',', ':')))

# -- UBS banker ------------------------------------------------------------
sheet = np.array(Image.open(banker_src).convert('RGB'))
bg = np.median(sheet[160:260, 130:250].reshape(-1, 3), 0)


def loose_gold(piece, px):
    """The gold bar flying off on its own in the throw row."""
    f = px[piece].astype(int)
    gold = (f[:, 0] > 170) & (f[:, 1] > 120) & (f[:, 2] < 110)
    return not (piece.sum() < 2500 and gold.mean() > .12)


def sticker(rgba, ax, ay):
    """The UBS lettering as a patch that reads right when drawn unmirrored
    over the mirrored frame, or None when the sticker is out of sight."""
    f = rgba.astype(int)
    al = f[..., 3] > 0
    white = (f[..., :3].min(2) > 175) & al
    red = (f[..., 0] > 140) & (f[..., 1] < 90) & (f[..., 2] < 100) & al
    dark = (f[..., :3].max(2) < 70) & al        # the black UBS keys
    h = f.shape[0]
    # The letters split the white panel: close over them, then fill.
    lab, n = nd.label(nd.binary_closing(white, iterations=3) & al)
    best = None
    for i, (sy, sx) in enumerate(nd.find_objects(lab)):
        if (sy.start + sy.stop) / 2 < h * .45:
            continue
        panel = nd.binary_fill_holes(lab == i + 1)
        ink = (red | dark) & panel & ~white
        if ink.sum() < 25 or panel.sum() < 120:
            continue
        if best is None or ink.sum() > best[1].sum():
            best = (panel, ink)
    if best is None:
        return None
    panel, ink = best
    ys, xs = np.nonzero(ink)
    y0, y1, x0, x1 = ys.min() - 1, ys.max() + 2, xs.min() - 1, xs.max() + 2
    # Over the mirrored frame: paper over its backwards letters (all that
    # is not white in the sticker, soft edges included) with the sticker's
    # white, then draw the letters as drawn.
    sheet_white = white[y0:y1, x0:x1]
    paper_area = panel[y0:y1, x0:x1]
    letters = paper_area & ~sheet_white
    paper = np.median(rgba[white][:, :3], 0).astype(np.uint8)
    box = np.zeros((y1 - y0, x1 - x0, 4), np.uint8)
    box[..., :3] = paper
    cover = nd.binary_dilation(letters | letters[:, ::-1], iterations=1)
    cover &= paper_area | paper_area[:, ::-1]
    box[..., 3] = np.where(cover, 255, 0)
    box[letters, :3] = rgba[y0:y1, x0:x1][letters, :3]
    # Mirrored about the anchor, the box's right edge x1 lands at ax-(x1-ax):
    # drawn unmirrored with this pivot at the anchor, the patch lands there.
    return box, x1 - ax, ay - y0


banker_frames, cut = [], {}
for anim, y0, y1, x0, x1, count in BANKER_ROWS:
    px = sheet[y0:y1, x0:x1].copy()
    if anim == 'getup':
        gx0, gy0, gx1, gy1 = GETUP_LABEL
        px[gy0 - y0:gy1 - y0, gx0 - x0:gx1 - x0] = bg
    keep = loose_gold if anim == 'throw' else (lambda piece, rgb: True)
    cut[anim] = cut_row(px, foreground(px, bg, 24), count, keep)
ref = cut['idle'][0]
patches = []
for anim, frames in cut.items():
    anchor_on_ski(frames, ref)
    for i, f in enumerate(frames):
        name = f'banker_{anim}{i}'
        banker_frames.append((name, f))
        s = sticker(f['rgba'], f['ax'], f['ay'])
        if s:
            box, pax, pay = s
            patches.append((name + '_ubs', {'rgba': box, 'ax': pax, 'ay': pay}))

# The loose props: the empty jet-ski (anchored like the riders), then the
# gold bar, muzzle flash, smoke puff and wake (anchored in their middle,
# the wake on its water line).
y0, y1, props = PROPS
for name, x0, x1 in props:
    px = sheet[y0:y1, x0:x1]
    f = cut_row(px, foreground(px, bg, 24), 1)[0]
    h, w = f['rgba'].shape[:2]
    f['ax'], f['ay'] = w / 2, (h - 3 if name == 'wake' else h / 2)
    if name == 'wreck':
        anchor_on_ski([f], ref)
        s = sticker(f['rgba'], f['ax'], f['ay'])
        patches.append(('banker_wreck_ubs', {'rgba': s[0], 'ax': s[1], 'ay': s[2]}))
    banker_frames.append(('banker_' + name, f))

# Drawn about twice as big as the friends: packed at their pixel size.
every = [(n, shrink(f, BANKER_SCALE)) for n, f in banker_frames + patches]
atlas, spots = pack([(n, f['rgba']) for n, f in every])
Image.fromarray(atlas, 'RGBA').save(banker_dst, optimize=True)
print('BANKER', json.dumps(table(every, spots), separators=(',', ':')))
