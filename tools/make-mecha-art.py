"""Draws the TOI-BOT and Die Kurve parts as pixel art into assets/mecha.png.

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

# ---------------------------------------------------------------- TOI-BOT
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

def booth(h, chest=False):
    """The blue booth, foot at (0,0). As the robot's chest it is 30 tall and
    wears white collar armour, a cockpit window and the hip block."""
    top = -h
    p = Part((-17, top - (6 if chest else 2), 13, 4 if chest else 1), (0, 0))
    if chest:
        # Exhaust stack behind the shoulder.
        p.shape('rect', -15.4, -35, -11.6, -21, mat='steel', bevel=1.2, r=.8)
        p.shape('rect', -15.8, -36, -11.2, -33.6, mat='dark', bevel=.6, r=.5)
        # Hip block.
        p.shape('rect', -10.5, -4.5, 10.5, 2.5, mat='dark', bevel=1.4, r=2)
    # Shell: walls, roof cap, a raised door with vents.
    p.shape('rect', -11, top + 2, 11, 0, mat='blue', bevel=2.2, r=1.8)
    p.shape('rect', -12, top, 12, top + 5, mat='blue2', bevel=1.6, r=2.4)
    p.shape('rect', -8.4, top + 7, 8.4, -1, mat='blue', bevel=1.0, z=.6, r=1)
    if not chest:
        for k in range(4):
            p.groove([(-5.5, top + 8.6 + k * 1.3), (5.5, top + 8.6 + k * 1.3)], .4)
    p.groove([(-9.6, top + 6), (-9.6, -1.5)], .4)
    p.groove([(9.6, top + 6), (9.6, -1.5)], .4)
    for x in (-10, -6, -2, 2, 6, 10):
        p.rivet(x, top + 2.4)
    # Door handle and the vacant / occupied slider.
    p.shape('rect', -7.6, top + h * .5, -5.2, top + h * .5 + 4.4, mat='dark', bevel=.6, z=.8, r=.6)
    p.flat('rect', 5.2, top + h * .44, 7.4, top + h * .44 + 1.4, color=(84, 220, 120, 255))
    # Base skirt.
    p.shape('rect', -11.6, -2, 11.6, 0, mat='blue2', bevel=.7, r=.5)
    if chest:
        sign(p, -5.5, top + 12, 11)
        # Cockpit window over the door, and the white collar armour.
        p.shape('rect', -7.4, top + 4.6, 7.4, top + 9, mat='glass', bevel=1.2, z=1, r=1.4)
        p.flat('poly', [(-6.6, top + 5.2), (-4.4, top + 5.2), (-5.6, top + 8.4), (-6.8, top + 8.4)], color=(160, 220, 255, 110))
        p.shape('poly', [(-11.8, -29.6), (11.8, -29.6), (8.6, -34.4), (-8.6, -34.4)], mat='white', bevel=1.4)
        p.shape('rect', -12.6, -20, -10, -6, mat='white', bevel=1, r=1)
        p.shape('rect', 10, -20, 12.6, -6, mat='white', bevel=1, r=1)
        for y in (-18, -8):
            p.rivet(-11.3, y); p.rivet(11.3, y)
        # Hazard stripes on the hip.
        for k in range(-9, 9, 3):
            p.flat('poly', [(k, -3.4), (k + 1.6, -3.4), (k + .4, 1.4), (k - 1.2, 1.4)], color=(255, 207, 58, 255))
    else:
        sign(p, -5.5, top + 15, 11)
    return p

add('booth', booth(44))
add('chest', booth(30, True))

def thigh():
    p = Part((-5, -3, 5, 16), (0, 0))
    p.shape('line', [(0, 0), (0, 14)], 3, mat='steel', dome=True)
    p.shape('poly', [(-4.2, -1), (4, -1.4), (3.6, 10), (0, 13.6), (-3.4, 10.6)], mat='blue', bevel=1.8)
    p.shape('poly', [(-3.2, 1), (-1.6, 1), (-1.2, 9), (-2.6, 9.6)], mat='white', bevel=.6, z=1.4)
    p.rivet(1.6, 2); p.rivet(1.2, 8)
    p.shape('ellipse', -2.6, -2.6, 2.6, 2.6, mat='dark', dome=True)
    return p

def shin():
    p = Part((-4.5, -3, 4.5, 15), (0, 0))
    p.shape('line', [(0, 0), (0, 13)], 2.6, mat='steel', dome=True)
    p.shape('poly', [(-3.4, .4), (3.4, .4), (2.6, 12.6), (-2.6, 12.6)], mat='white', bevel=1.6)
    p.shape('rect', -.8, 2, .8, 11.4, mat='blue', bevel=.5, z=1.6)
    p.shape('ellipse', -2.7, -2.7, 2.7, 2.7, mat='orange', dome=True, shine=1.4)
    return p

def foot():
    p = Part((-8, -9, 10, 1.5), (0, 0))
    p.shape('line', [(0, -2), (-3.4, -7.4)], 2.4, mat='steel', dome=True)
    p.shape('poly', [(-6, 0), (8, 0), (6.4, -4), (-4.2, -4.8)], mat='steel', bevel=1.4)
    p.shape('poly', [(5, -1.8), (9.4, 0), (5, 0)], mat='orange', bevel=.5)
    p.shape('poly', [(-6.4, 0), (-3, -2.2), (-2.4, 0)], mat='orange', bevel=.5)
    p.shape('ellipse', -1.8, -9, 1.8, -5.4, mat='dark', dome=True)
    p.groove([(-3.6, -2.2), (5.6, -2.2)], .4)
    return p

def pylon(flush=False):
    sx, sy = .85, .8
    q = lambda pts: [(x * sx, y * sy) for x, y in pts]
    p = Part((-6.2, -26 if flush else -17, 6, 1.5), (0, 0))
    p.shape('poly', q([(-5.6, 1), (-6.6, -15), (1, -19), (6, -14), (5.6, 1)]), mat='blue', bevel=2)
    p.shape('poly', q([(-5.2, -14), (1, -18.2), (1.6, -16), (-4.4, -12.4)]), mat='white', bevel=.8, z=1.2)
    p.flat('rect', -4 * sx, -9 * sy, 4.4 * sx, -7.4 * sy, color=(255, 138, 31, 255))
    for k in range(3):
        p.groove([((-3 + k * 2.4) * sx, -6 * sy), ((-3 + k * 2.4) * sx, -2 * sy)], .5)
    p.rivet(-3.6 * sx, -1.2 * sy); p.rivet(3.6 * sx, -1.2 * sy)
    if flush:
        p.shape('rect', -2.4 * sx, -25 * sy, 3.4 * sx, -16.5 * sy, mat='chrome', bevel=1.2, r=.8)
        p.shape('ellipse', -1.2 * sx, -24.6 * sy, 2.2 * sx, -22 * sy, mat='glass', dome=True)
        p.flat('ellipse', 0, -23.6 * sy, 1 * sx, -22.6 * sy, color=(190, 230, 255, 255))
    return p

def head(lit):
    s = 1.2
    q = lambda pts: [(x * s, y * s) for x, y in pts]
    p = Part((-7, -21, 13, 4), (0, 0))
    # Amber horn sweeping forward and up.
    p.shape('poly', q([(0, -8.6), (9, -17), (10.6, -16.4), (3, -7.2)]), mat='amber', bevel=.8)
    p.shape('poly', q([(-5, 2), (-5.6, -6), (-1, -10), (6, -8), (7.6, -3), (5, 2)]), mat='blue', bevel=2.2)
    p.shape('poly', q([(-4.6, -5.6), (-.6, -9), (1.4, -8.4), (-3.2, -4.6)]), mat='white', bevel=.7, z=1.5)
    p.shape('poly', q([(.6, 1.6), (6.6, -1.8), (7.2, .4), (4.6, 2.6)]), mat='white', bevel=.9, z=.8)
    p.shape('rect', .2 * s, -5.8 * s, 7 * s, -3.2 * s, mat='glass', bevel=.8, z=1.4, r=.6)
    c = (157, 255, 90, 255) if lit else (40, 72, 56, 255)
    p.flat('rect', 1.2 * s, -5.2 * s, 3.2 * s, -3.8 * s, color=c)
    p.flat('rect', 4 * s, -5.2 * s, 6.2 * s, -3.8 * s, color=c)
    if lit:
        p.flat('rect', 1.4 * s, -5.1 * s, 2 * s, -4.6 * s, color=(230, 255, 210, 255))
    p.groove([(-4 * s, -1 * s), (3 * s, -1 * s)], .4)
    for k in range(3):
        p.flat('rect', (-3.6 + k * 1.4) * s, .2 * s, (-2.9 + k * 1.4) * s, 1.4 * s, color=(8, 24, 60, 255))
    return p

def gun():
    p = Part((-6, -5, 19.5, 7), (0, 0))
    p.shape('rect', 6, -3, 17.4, -.4, mat='chrome', dome=True, r=1)
    p.shape('rect', 6, .4, 17.4, 3, mat='chrome', dome=True, r=1)
    p.shape('rect', 7, -3.6, 15.6, 3.6, mat='steel', bevel=.9, r=.8, z=.4)
    for k in (8.4, 11, 13.6):
        p.flat('rect', k, -3.2, k + 1, 3.2, color=(10, 12, 22, 255))
    p.shape('rect', 15.8, -3.8, 18.6, 3.8, mat='dark', bevel=.8, r=.6)
    p.flat('ellipse', 17, -2.4, 18.4, -1, color=(4, 6, 10, 255))
    p.flat('ellipse', 17, 1, 18.4, 2.4, color=(4, 6, 10, 255))
    p.shape('rect', -4, -4, 7.4, 4, mat='steel', bevel=1.6, r=1.6)
    p.shape('rect', -3, -5, 6, -3.4, mat='chrome', bevel=.6, r=.5, z=1)
    p.shape('ellipse', -5.2, .6, .2, 6.2, mat='orange', dome=True)
    p.groove([(-3.6, 0), (6.4, 0)], .4)
    p.rivet(4.6, 2.4)
    return p

def armseg(length=9, width=3):
    p = Part((-width, -width, width, length + width), (0, 0))
    p.shape('line', [(0, 0), (0, length)], width, mat='steel', dome=True)
    p.shape('ellipse', -1.6, -1.6, 1.6, 1.6, mat='dark', dome=True)
    return p

def hand():
    p = Part((-3, -3, 3, 3), (0, 0))
    p.shape('rect', -2.2, -2, 2.2, 2, mat='dark', bevel=1, r=1)
    p.flat('rect', -2, 1.2, -1, 2.2, color=(255, 138, 31, 255))
    return p

add('thigh', thigh(), far=True)
add('shin', shin(), far=True)
add('foot', foot(), far=True)
add('pylon', pylon(), far=True)
add('pylon_flush', pylon(True), far=True)
add('head_lit', head(True))
add('head_off', head(False))
add('gun', gun())
add('arm', armseg())
add('arm_far', armseg(), far=False)
add('hand', hand())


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
