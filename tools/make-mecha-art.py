"""Draws the TOI-BOT street booth and Die Kurve parts as pixel art into
assets/mecha.png.

Run from the game folder:  python3 tools/make-mecha-art.py
It prints the atlas table that mecha.js keeps (name: x, y, w, h, pivot).
Every part is drawn facing right in game units; pivots are the joint the
game rotates the part around.
"""
import json, math, sys, os
sys.path.insert(0, os.path.dirname(__file__))
from pixelkit import Part, Atlas, darker, P

atlas = Atlas()
def add(name, part, far=False, **kw):
    img = part.render(**kw)
    atlas.add(name, img, part.pivot_px())
    if far:
        atlas.add(name + '_far', darker(img), part.pivot_px())
    return img

# ------------------------------------------------------- TOI-BOT booth
def sign(p, x, y, s):
    """The TOI TOI sticker with its red heart."""
    p.flat('rect', x, y, x + s, y + s * 1.05, color=(246, 248, 252, 255), r=.4)
    p.flat('rect', x, y + s * .98, x + s, y + s * 1.05, color=(170, 180, 200, 255))
    p.text('TOI', x + s * .46, y + s * .33, s * .34, (20, 21, 28, 255))
    p.text('TOI', x + s * .46, y + s * .74, s * .34, (20, 21, 28, 255))
    hx, hy, r = x + s * .87, y + s * .1, s * .06
    p.flat('ellipse', hx - 2 * r, hy - r, hx, hy + r, color=(230, 36, 46, 255))
    p.flat('ellipse', hx, hy - r, hx + 2 * r, hy + r, color=(230, 36, 46, 255))
    p.flat('poly', [(hx - 2 * r, hy + r * .1), (hx + 2 * r, hy + r * .1), (hx, hy + r * 2.4)], color=(230, 36, 46, 255))

def street_booth(h=44):
    """The booth on the street, in the drawn TOI-BOT's colours: cream walls
    in a blue frame, the red siren on the roof, the TOI TOI sticker."""
    top = -h
    p = Part((-15, top - 8, 15, 1), (0, 0))
    p.shape('rect', -11, top + 2, 11, 0, mat='ivory', bevel=2.2, r=1.8)
    p.shape('rect', -11.4, top + 3, -8.8, 0, mat='blue', bevel=.9, r=.8)
    p.shape('rect', 8.8, top + 3, 11.4, 0, mat='blue', bevel=.9, r=.8)
    p.shape('rect', -12.4, top, 12.4, top + 5, mat='ivory', bevel=1.6, r=2.6)
    p.shape('rect', -11.6, top + 4.2, 11.6, top + 5.6, mat='navy', bevel=.5, r=.4)
    # The siren: a red dome on a dark collar.
    p.shape('rect', -3.4, top - 1.6, 3.4, top + .6, mat='dark', bevel=.6, r=.6)
    p.shape('ellipse', -3, top - 7, 3, top - .6, mat='red', dome=True)
    # Door with vents, handle and the vacant slider.
    p.shape('rect', -7.6, top + 7, 7.6, -1.2, mat='ivory', bevel=1.0, z=.6, r=1)
    for k in range(4):
        p.groove([(-5, top + 8.6 + k * 1.3), (5, top + 8.6 + k * 1.3)], .4)
    p.shape('rect', -6.8, top + h * .5, -4.6, top + h * .5 + 4.4, mat='dark', bevel=.6, z=.8, r=.6)
    p.flat('rect', 4.6, top + h * .44, 6.8, top + h * .44 + 1.4, color=(84, 220, 120, 255))
    p.shape('rect', -11.8, -2, 11.8, 0, mat='navy', bevel=.7, r=.5)
    sign(p, -5.5, top + 15, 11)
    return p

add('booth', street_booth())



# ------------------------------------------------------------- DIE KURVE
LEN, THICK = 13.5, 10.5
def rot(pts, a):
    c, s_ = math.cos(a), math.sin(a)
    return [(x * c - y * s_, x * s_ + y * c) for x, y in pts]

def pill(a):
    """A body segment turned to angle a, lit from the floodlights above."""
    p = Part((-18, -18, 18, 18), (0, 0))
    pts = []
    for k in range(25):
        t = -math.pi / 2 + math.pi * k / 24
        pts.append((LEN - THICK + THICK * math.cos(t), THICK * math.sin(t)))
    for k in range(25):
        t = math.pi / 2 + math.pi * k / 24
        pts.append((-(LEN - THICK) + THICK * math.cos(t), THICK * math.sin(t)))
    shell = p.shape('poly', rot(pts, a), mat='chrome', dome=True, shine=1.3)
    # Club-blue band, a navy pinstripe and the end-plate seams.
    p.recolor('poly', rot([(-4.2, -12), (4.2, -12), (4.2, 12), (-4.2, 12)], a), mat='blue', clip=shell)
    p.recolor('poly', rot([(2.8, -12), (4.2, -12), (4.2, 12), (2.8, 12)], a), mat='navy', clip=shell)
    for x in (-LEN + 4.2, LEN - 4.2):
        q = rot([(x, -THICK + 1), (x, THICK - 1)], a)
        p.groove(q, .45)
    return p

def kbone(length, width, mat):
    p = Part((-width, -width, length + width, width), (0, 0))
    p.shape('line', [(0, 0), (length, 0)], width, mat=mat, dome=True, shine=1.2)
    for t in (.35, .7):
        p.groove([(length * t, -width / 2 + .6), (length * t, width / 2 - .6)], .4)
    p.shape('rect', length * .4, -width / 2 + .4, length * .62, -width / 2 + 1.6, mat='white', bevel=.4, z=width / 2)
    return p

def kshin():
    p = Part((-3, -3, 17, 4), (0, 0))
    p.shape('line', [(0, 0), (8.6, 0)], 3, mat='gold2', dome=True)
    p.shape('poly', [(8, -2.8), (15.6, 0), (8, 2.8), (9, 0)], mat='red', bevel=.8, shine=1.3)
    return p

def ball(r, mat='chrome'):
    p = Part((-r - .5, -r - .5, r + .5, r + .5), (0, 0))
    p.shape('ellipse', -r, -r, r, r, mat=mat, dome=True, shine=1.5)
    return p

def lion():
    """Steel lion head facing right, centre at (0,0), jaw left out."""
    p = Part((-27, -27, 29, 20), (0, 0), density=4)
    for k in range(7):
        ang = math.pi * (.62 + k * .13)
        L = 19 + (-3 if k % 2 else 2)
        cx, cy = math.cos(ang), math.sin(ang)
        tip = (-3 + cx * L, cy * L)
        pts = [(-3 - cy * 5.6, cx * 5.6), tip, (-3 + cy * 5.6, -cx * 5.6)]
        p.shape('poly', pts, mat='white' if k % 2 else 'blue', bevel=1.4, shine=1.2)
    # Ear plate.
    p.shape('poly', [(-8.4, -10), (-4, -19.6), (1.6, -11)], mat='blue', bevel=1)
    # Skull and muzzle in polished steel-white.
    p.shape('ellipse', -13, -16, 17, 10, mat='white', bevel=4, shine=1.4)
    p.shape('poly', [(4, -11.4), (19.6, -7.6), (25.4, -2.8), (24.6, 3.2), (4.4, 4.2)], mat='white', bevel=2.4, shine=1.4)
    # Brow armour in club blue with rivets.
    p.shape('poly', [(-5.6, -12.6), (15.8, -9.8), (17, -6.6), (2, -7)], mat='blue', bevel=1.2, z=2.5, shine=1.3)
    for k in range(4):
        p.rivet(-1 + k * 4.4, -11.6 + k * .6)
    # Eye socket (the eye itself is a separate glowing piece).
    p.shape('poly', [(5.6, -7.2), (16, -6.6), (13.2, -3), (6.6, -3.6)], mat='glass', bevel=.6, z=1)
    # Nose, cheek vents, upper fangs.
    p.shape('ellipse', 22.4, -5, 26.6, -.6, mat='dark', dome=True)
    for k in range(3):
        p.groove([(14 + k * 2.6, -1.2 + k * .3), (15.4 + k * 2.6, -1.2 + k * .3)], .5)
    for k in range(5):
        big = k in (0, 4)
        p.shape('poly', [(6 + k * 3.6, 2.8), (7.7 + k * 3.6, 6.4 + (1.8 if big else 0)), (9.4 + k * 3.6, 2.8)], mat='ivory', bevel=.6, shine=1.3)
    p.groove([(-6, 3), (6, 4)], .5)
    return p

def jaw():
    p = Part((-5, -5, 21, 9), (0, 0), density=4)
    p.shape('poly', [(-2, -1), (18, 1), (16, 5.6), (-1, 5)], mat='white', bevel=1.8, shine=1.3)
    for k in range(4):
        p.shape('poly', [(5 + k * 3.4, .2), (6.6 + k * 3.4, -3.2), (8.2 + k * 3.4, .4)], mat='ivory', bevel=.5)
    p.groove([(1, 3), (14, 3.6)], .4)
    return p

def eye(mat):
    p = Part((-5, -2.5, 5, 2.5), (0, 0), density=4)
    p.shape('poly', [(-3.6, -1), (3.4, -.8), (1.6, .8), (-3, .4)], mat=mat, dome=True, shine=1.6)
    return p

def megaphone():
    p = Part((-1, -6.4, 11.5, 6.4), (0, 0), density=4)
    p.shape('poly', [(0, -2.2), (9.4, -5.2), (9.4, 5.2), (0, 2.2)], mat='ivory', bevel=1.4, shine=1.2)
    p.shape('rect', 8.6, -5.6, 10.6, 5.6, mat='red', bevel=.7, r=.6)
    p.shape('rect', -.8, -2.6, 1.2, 2.6, mat='dark', bevel=.5)
    return p

def saddle():
    p = Part((-8, -2, 8, 4), (0, 0), density=4)
    p.shape('rect', -7.2, -1.4, 7.2, 3.4, mat='red', bevel=1.4, r=1.6)
    p.groove([(-5, 1), (5, 1)], .4)
    return p

def scarf():
    p = Part((-6, -2, 6, 8), (0, 0), density=4)
    p.shape('rect', -5, -1.2, 5, 1.6, mat='blue', bevel=.6, r=.6)
    for k in range(-4, 5, 2):
        p.recolor('rect', k, -2, k + 1, 2, mat='white')
    p.shape('rect', -3.2, 1, -1.4, 7, mat='blue', bevel=.5, r=.4)
    p.recolor('rect', -3.4, 3.4, -1.2, 4.6, mat='white')
    return p

def claw():
    p = Part((-5, -4.5, 5, 5), (0, 0))
    p.shape('rect', -4, -3.4, 4, 2.4, mat='gold', bevel=1.4, r=1.6, shine=1.3)
    for x in (-3.6, -.6, 2.4):
        p.shape('poly', [(x, 1.6), (x + 1.4, 1.6), (x + .7, 4.4)], mat='red', bevel=.4)
    return p

def hammer():
    p = Part((-14.5, -5, 14.5, 40), (0, 0))
    p.shape('rect', -1.5, -4, 1.5, 26, mat='wood', bevel=.8, r=.6)
    for y in range(0, 10, 3):
        p.recolor('rect', -2, y, 2, y + 1.4, mat='blue')
    p.shape('rect', -12.5, 23.5, 12.5, 38.5, mat='chrome', bevel=2, r=1.6, shine=1.4)
    p.shape('rect', -14, 24, -11.5, 38, mat='steel', bevel=.8, r=.6)
    p.shape('rect', 11.5, 24, 14, 38, mat='steel', bevel=.8, r=.6)
    p.recolor('rect', -12, 28, 12, 32, mat='blue')
    p.flat('rect', -11.5, 29.5, 11.5, 30.4, color=(240, 244, 252, 255))
    for x in (-9, 9):
        for y in (26, 35.5):
            p.rivet(x, y)
    return p

def sickle():
    p = Part((-3, -12, 37, 15), (0, 0))
    p.shape('rect', -1.4, -3, 1.4, 12, mat='red', bevel=.8, r=.6)
    for y in range(-2, 11, 2):
        p.flat('rect', -1.4, y, 1.4, y + .6, color=(100, 16, 24, 255))
    p.shape('rect', -2.6, 9.6, 2.6, 13, mat='steel', bevel=.8, r=.5)
    outer = [(14 + 22 * math.cos(t), 14 + 22 * math.sin(t)) for t in [math.pi * (1.05 + .9 * k / 30) for k in range(31)]]
    inner = [(16 + 17.5 * math.cos(t), 13.5 + 17.5 * math.sin(t)) for t in [math.pi * (1.92 - .84 * k / 30) for k in range(31)]]
    p.shape('poly', outer + inner, mat='teal', bevel=1.6, shine=1.6)
    return p

for i in range(32):
    add('seg%d' % i, pill(i * math.pi * 2 / 32))
add('kthigh', kbone(8.6, 3.4, 'gold'), far=True)
add('kshin', kshin(), far=True)
add('kball', ball(2.3), far=True)
add('kball_l', ball(3.6), far=True)
add('kjoint', ball(5.4, 'dark'))
add('kup', kbone(22, 7, 'gold'), far=True)
add('kfore', kbone(22, 6, 'gold'), far=True)
add('lion', lion())
add('jaw', jaw())
add('eye_calm', eye('red'), outline=1)
add('eye_angry', eye('orange'), outline=1)
add('eye_dazed', eye('amber'), outline=1)
add('megaphone', megaphone())
add('saddle', saddle())
add('scarf', scarf())
add('claw', claw(), far=True)
add('hammer', hammer())
add('sickle', sickle())

if __name__ == '__main__':
    sheet, meta = atlas.pack()
    sheet.save(sys.argv[1] if len(sys.argv) > 1 else 'assets/mecha.png')
    print(json.dumps(meta, separators=(',', ':')))
