"""Draws the Limmat level's props as pixel art into assets/limmat.png:
jet-skis, rösti, the flying mainframe and its cloud, Credit Suisse desks
and chairs, gold bars, a briefcase and the Toi-Toi pontoon. The bankers
come from the hand-drawn sheets instead (tools/make-banker-cast.py).

Run from the game folder:  python3 tools/make-limmat-art.py
It prints the atlas table that limmatart.js keeps (name: x, y, w, h, pivot).
Every part is laid out in game units, facing right, and painted at 6
pixels per unit with smooth shading, a dark outline and the purple night
rim light of the hand-drawn sprites. Pivots are where the game anchors
the part: the deck line for hulls, the centre for things that spin.
"""
import json, math, sys, os
sys.path.insert(0, os.path.dirname(__file__))
import pixelkit
from pixelkit import Part, Atlas, hexc

# Extra colour ramps for people, food, clouds and office furniture.
EXTRA = {
    'skin':    ['#4a2416', '#7c4228', '#b0683e', '#d8925e', '#f0b888', '#ffdcc0', '#fff4ea'],
    'skin2':   ['#2e160c', '#52281a', '#7c4228', '#a35e38', '#c98454', '#e8b48a', '#fff0e0'],
    'suit':    ['#07080e', '#11131e', '#1d2130', '#2c3246', '#424a64', '#6e7896', '#c8d0e8'],
    'suit2':   ['#060a1a', '#0c1430', '#16224c', '#22346e', '#334c96', '#5e7cc8', '#d0dcff'],
    'shirt':   ['#5a6478', '#8e98ac', '#b8c2d4', '#dde4ee', '#f4f7fb', '#ffffff', '#ffffff'],
    'hairdk':  ['#050406', '#0e0a0c', '#1a1216', '#2a1e22', '#3e2e30', '#6a5250', '#b09890'],
    'blond':   ['#3a2408', '#6a4612', '#a0701e', '#cc9a36', '#ecc464', '#fbe6a8', '#fffbe8'],
    'rosti':   ['#3a1a04', '#6a3208', '#a2560e', '#d08420', '#eeb03e', '#ffd878', '#fff4c8'],
    'butter':  ['#7a6420', '#b0943a', '#dcc25e', '#f4de86', '#fff0b4', '#fffae0', '#ffffff'],
    'cloud':   ['#0c0a18', '#18142a', '#262040', '#363058', '#4c4674', '#7a74a6', '#c8c4ea'],
    'leather': ['#1e0c04', '#3a1a0a', '#5c2c12', '#80421c', '#a65e2c', '#cc8a52', '#f4c89a'],
    'fabric':  ['#060a18', '#0c1430', '#142050', '#1e3070', '#2c4492', '#4c6cbc', '#9cb4ee'],
    'cable':   ['#040406', '#0a0a10', '#14141c', '#20202c', '#30303e', '#50506a', '#9898b0'],
    'crt':     ['#02060a', '#04100c', '#082014', '#0c3020', '#12482c', '#2a7a4a', '#a0ffc0'],
    'plank':   ['#24140a', '#3e2412', '#5a361a', '#7a4c26', '#9a6636', '#c08a52', '#f0c890'],
}
pixelkit.RAMPS.update({k: [hexc(c) for c in v] for k, v in EXTRA.items()})
pixelkit.P = 6
LOOK = dict(outline=3, smooth=True, rim=(178, 96, 255), rim_w=4, ink=(16, 9, 28, 255))

def glass_shine(p, x0, y0, x1, y1):
    """Two diagonal neon reflections across a pane, cyan then magenta."""
    w, h = x1 - x0, y1 - y0
    for col, f, width in (((90, 230, 255, 120), .18, .16), ((255, 80, 210, 90), .52, .1)):
        a = x0 + w * f
        p.flat('poly', [(a, y1), (a + w * width, y1), (min(x1, a + w * width + h * .7), y0), (min(x1, a + h * .7), y0)], color=col)

def gloss(p, pts, width=.7):
    """A hard white highlight line along a lit edge."""
    p.flat('line', pts, width, color=(255, 255, 255, 170))

atlas = Atlas()
def add(name, part, **kw):
    img = part.render(**{**LOOK, **kw})
    atlas.add(name, img, part.pivot_px())
    return img

# ------------------------------------------------------------ JET-SKIS
def hull(mat_top, mat_side, mat_keel, decal, m=1):
    """A stand-up jet-ski, deck at y=0, bow to the right, with the steering
    pole hinged at the bow and the handlebar at the rider's waist.
    m=-1 builds the left-facing twin (bow to the left) so its lettering
    still reads the right way round and the light still falls from the left."""
    X = lambda x: m * x
    pts = lambda q: [(m * x, y) for x, y in q]
    box = lambda x0, y0, x1, y1: (min(X(x0), X(x1)), y0, max(X(x0), X(x1)), y1)
    p = Part((-23, -27, 24, 11) if m > 0 else (-24, -27, 23, 11), (0, 0))
    # Steering pole and handlebar first, so the hood overlaps its hinge.
    p.shape('line', pts([(15, -3), (8.5, -22)]), 2.2, mat='steel', dome=True)
    p.shape('rect', *box(6.2, -24.6, 11.6, -21.6), mat='dark', bevel=.8, r=1)
    p.shape('rect', *box(5.4, -24, 7.2, -22.2), mat='red', bevel=.4, r=.5)
    side = [(-21, 1), (-20, -1.2), (11, -1.2), (16, -4.6), (22.4, -4.2), (21, 1.4),
            (15, 7.6), (6, 9.6), (-17.6, 9.2), (-21.4, 5.6)]
    p.shape('poly', pts(side), mat=mat_side, bevel=2.2, shine=1.3)
    # The hood over the engine, then the deck mat and the rubbing strake.
    p.shape('poly', pts([(5, -1.2), (11, -1.2), (16, -4.6), (21.6, -4.4), (19.6, -.6), (14, 1.4), (6, 1.4)]),
            mat=mat_top, bevel=1.4, z=.8, shine=1.5)
    p.shape('rect', *box(-19.4, -1.6, 9, .4), mat='dark', bevel=.5, z=.6, r=.6)
    p.shape('poly', pts([(-21.2, 4.2), (18.4, 3.6), (17.4, 5.4), (-20.8, 6)]), mat=mat_keel, bevel=.8, z=.4)
    # Jet nozzle at the stern.
    p.shape('rect', *box(-23, 4.6, -19.6, 7.6), mat='steel', bevel=.6, z=.6, r=.6)
    for x in (-14, -9, -4):
        p.groove(pts([(x, 1.4), (x + 2.4, 1.4)]), .4)
    gloss(p, pts([(-19.6, -.4), (10.6, -.4)]), .45)
    gloss(p, pts([(11.6, -1.6), (15.8, -4), (21, -3.8)]), .55)
    p.flat('line', pts([(-20.6, 3.2), (17.8, 2.8)]), .5, color=(200, 214, 236, 200))
    decal(p, m)
    return p

def zurich_decal(p, m):
    # The Zürich shield: white over blue, split on the diagonal, never mirrored.
    x0 = 0 if m > 0 else -5.4
    p.flat('rect', x0, 1.8, x0 + 5.4, 7.2, color=(246, 248, 252, 255), r=.6)
    p.flat('poly', [(x0, 7.2), (x0 + 5.4, 1.8), (x0 + 5.4, 7.2)], color=(22, 104, 214, 255))
    p.text('ZH', -8.4 * m, 4.2, 3.6, (246, 248, 252, 255))

def ubs_decal(p, m):
    x0 = -10 if m > 0 else -2
    p.flat('rect', x0, 1.4, x0 + 12, 6.6, color=(226, 0, 26, 255), r=.6)
    p.text('UBS', -4 * m, 4.2, 4.4, (255, 255, 255, 255))

add('jetski', hull('white', 'blue', 'white', zurich_decal))
add('jetski_l', hull('white', 'blue', 'white', zurich_decal, -1))
add('jetski_ubs', hull('red', 'dark', 'red', ubs_decal))
add('jetski_ubs_l', hull('red', 'dark', 'red', ubs_decal, -1))

# ------------------------------------------------------------ THROWN BY BANKERS
def briefcase():
    p = Part((-8, -7, 8, 6), (0, 0))
    p.shape('rect', -4, -6.4, 4, -3.8, mat='dark', bevel=.5, r=1)
    p.shape('rect', -7.4, -4.4, 7.4, 5.4, mat='leather', bevel=1.4, r=1.2, shine=1.4)
    p.shape('rect', -7.4, -1, 7.4, .2, mat='leather', bevel=.4, z=.4)
    for x in (-4.4, 3.2):
        p.shape('rect', x, -1.8, x + 1.6, 1, mat='gold', bevel=.4, z=.8, shine=2)
    return p
add('briefcase', briefcase())

def gold_bar():
    """A 1 kg bar of fine gold, stamped. Pivot: centre, so it can spin."""
    p = Part((-7, -4, 7, 4), (0, 0))
    p.shape('poly', [(-6.4, 3), (6.4, 3), (5, -3), (-5, -3)], mat='gold', bevel=1.6, shine=2)
    p.shape('rect', -3.8, -2, 3.8, 1.6, mat='gold2', bevel=.4, z=1.2, r=.4, shine=1.5)
    p.text('999.9', 0, -.2, 1.7, (110, 64, 10, 255))
    return p
add('goldbar', gold_bar())

# ------------------------------------------------------------ RÖSTI
def rosti():
    """A golden, crispy rösti with a pat of melting butter."""
    p = Part((-7, -7, 7, 7), (0, 0))
    p.shape('ellipse', -6.4, -6.4, 6.4, 6.4, mat='rosti', dome=True, shine=1.2)
    # Crispy strands: short grooves around the rim.
    for k in range(14):
        a = k * math.pi * 2 / 14
        r0, r1 = 3.2 + (k % 3) * .5, 5.6
        p.groove([(r0 * math.cos(a), r0 * math.sin(a)), (r1 * math.cos(a + .25), r1 * math.sin(a + .25))], .35)
    p.shape('rect', -2.2, -3.4, 2, .2, mat='butter', bevel=.8, z=2.2, r=.6, shine=1.6)
    p.flat('rect', 1, -.4, 1.8, 1.6, color=(255, 238, 160, 230))
    return p
add('rosti', rosti())

def rosti_pan():
    """The big one: a rösti in its pan. Worth a heart."""
    p = Part((-16, -9, 12, 6), (0, 0))
    p.shape('rect', -15.6, -2, -8, .6, mat='dark', bevel=.6, r=1)
    p.shape('ellipse', -9.6, -4.4, 11.2, 5, mat='steel', dome=True, shine=1.4)
    p.shape('ellipse', -8.4, -6.4, 10, 1.4, mat='rosti', dome=True, z=.6, shine=1.2)
    for k in range(10):
        x = -6 + k * 1.6
        p.groove([(x, -4.4 + (k % 2)), (x + 1, -2.4 + (k % 2))], .35)
    p.shape('rect', -1.6, -7.8, 3, -4.6, mat='butter', bevel=.8, z=1.6, r=.6, shine=1.6)
    p.flat('poly', [(4.4, -6.6), (6.4, -8.4), (7, -6.2)], color=(70, 170, 60, 255))
    return p
add('rosti_pan', rosti_pan())

# ------------------------------------------------------------ MAINFRAME
def mainframe():
    """The flying mainframe: a tall graphite cabinet in big-iron blue, a
    junction box on the roof for the cloud cables, a CRT face, two tape
    windows, a launcher slot and thruster pods. Pivot: bottom centre."""
    p = Part((-44, -86, 44, 6), (0, 0))
    # Thruster pods on both sides, behind the cabinet.
    for sx in (-1, 1):
        x0 = sx * 35
        p.shape('rect', x0 - 7, -34, x0 + 7, -6, mat='steel', bevel=2.4, r=3, shine=1.5)
        p.shape('poly', [(x0 - 6, -6), (x0 + 6, -6), (x0 + 4.4, 2), (x0 - 4.4, 2)], mat='dark', bevel=1.2)
        p.shape('rect', x0 - 7.6, -25, x0 + 7.6, -21, mat='blue2', bevel=.8, z=.8, r=1)
        for y in (-31, -17, -12):
            p.rivet(x0 - 4, y); p.rivet(x0 + 4, y)
    # Roof junction box with three cable ports.
    p.shape('rect', -20, -86, 20, -76, mat='steel', bevel=1.6, r=2, shine=1.4)
    for x in (-13, 0, 13):
        p.shape('rect', x - 3, -85, x + 3, -80, mat='dark', bevel=.6, z=.8, r=.8)
    # The cabinet.
    p.shape('rect', -30, -78, 30, 0, mat='steel', bevel=3.2, r=4, shine=1.6)
    p.recolor('rect', -30, -78, 30, -71, mat='blue2')
    p.recolor('rect', -30, -8, 30, 0, mat='blue2')
    # CRT bezel (the screen itself is a separate part).
    p.shape('rect', -20, -69, 20, -44, mat='ivory', bevel=2, z=.6, r=3, shine=1.2)
    p.shape('rect', -17.4, -66.6, 17.4, -46.4, mat='glass', bevel=1.2, z=.4, r=2)
    # Tape windows (reels are separate) and the LED strip.
    for x in (-12, 12):
        p.shape('rect', x - 8, -40, x + 8, -24, mat='chrome', bevel=1.4, z=.6, r=2)
        p.shape('rect', x - 6.6, -38.6, x + 6.6, -25.4, mat='glass', bevel=.6, z=.8, r=1.4)
        glass_shine(p, x - 6.6, -38.6, x + 6.6, -25.4)
    p.shape('rect', -24, -21.6, 24, -17.4, mat='steel', bevel=.6, z=.4, r=.8)
    # The launcher slot the desks and chairs come out of.
    p.shape('rect', -18, -15.4, 18, -8.6, mat='steel', bevel=1, z=.6, r=1.2)
    p.shape('rect', -16, -14, 16, -10, mat='dark', bevel=.4, z=.4, r=.6)
    # Vents, seams and the name plate.
    for y in range(-75, -71, 2):
        p.groove([(-26, y), (-21, y)], .4); p.groove([(21, y), (26, y)], .4)
    p.groove([(-30, -42.5), (30, -42.5)], .5)
    for x in (-27, 27):
        for y in (-74, -50, -30, -4):
            p.rivet(x, y)
    gloss(p, [(-27, -76.6), (27, -76.6)])
    gloss(p, [(-28.6, -74), (-28.6, -10)], .5)
    p.flat('rect', -11, -5.8, 11, -2.2, color=(220, 226, 238, 255), r=.4)
    p.text('LEGACY CS', 0, -4, 2.8, (20, 30, 70, 255))
    return p
add('mf_body', mainframe())

def screen(mood):
    """The CRT face: green terminal when calm, red when angry, a blue screen
    of death when it reboots."""
    p = Part((-17, -10, 17, 10), (0, 0))
    bg = {'calm': (4, 22, 12), 'angry': (40, 4, 6), 'bsod': (10, 50, 170)}[mood]
    fg = {'calm': (110, 255, 150), 'angry': (255, 70, 60), 'bsod': (240, 246, 255)}[mood]
    p.shape('rect', -17, -10, 17, 10, mat='glass', bevel=1.4, r=2, shine=1.6)
    p.flat('rect', -16.4, -9.4, 16.4, 9.4, color=(*bg, 255), r=2)
    for y in range(-9, 10, 2):
        p.flat('rect', -16.4, y, 16.4, y + .5, color=(0, 0, 0, 70))
    if mood == 'calm':
        p.flat('rect', -10, -4, -5, 1, color=(*fg, 255)); p.flat('rect', 5, -4, 10, 1, color=(*fg, 255))
        p.flat('rect', -6, 4.4, 6, 5.6, color=(*fg, 255))
        p.text('>_', -11.6, -6.8, 3, (*fg, 255))
    elif mood == 'angry':
        p.flat('poly', [(-12, -6), (-4, -2), (-4, 1.6), (-12, 1.6)], color=(*fg, 255))
        p.flat('poly', [(12, -6), (4, -2), (4, 1.6), (12, 1.6)], color=(*fg, 255))
        p.flat('poly', [(-7, 6.6), (0, 3.6), (7, 6.6), (7, 7.8), (0, 5), (-7, 7.8)], color=(*fg, 255))
        p.text('ERROR', 0, -7.4, 2.4, (*fg, 255))
    else:
        p.text(':(', -9, -2, 8, (*fg, 255), anchor='lm')
        for k, w in enumerate((22, 18, 24, 12)):
            p.flat('rect', -12, 3 + k * 1.6, -12 + w, 3.6 + k * 1.6, color=(*fg, 220))
    glass_shine(p, -16.4, -9.4, 16.4, 9.4)
    return p
for mood in ('calm', 'angry', 'bsod'):
    add('mf_' + mood, screen(mood), outline=0, glints=False, rim=None)

def reel():
    p = Part((-6.4, -6.4, 6.4, 6.4), (0, 0))
    p.shape('ellipse', -6, -6, 6, 6, mat='chrome', dome=True, shine=1.4)
    p.shape('ellipse', -3.6, -3.6, 3.6, 3.6, mat='dark', dome=True, z=.4)
    for k in range(3):
        a = k * math.pi * 2 / 3
        p.flat('ellipse', 4.2 * math.cos(a) - 1.2, 4.2 * math.sin(a) - 1.2, 4.2 * math.cos(a) + 1.2, 4.2 * math.sin(a) + 1.2,
               color=(20, 24, 40, 255))
    p.shape('ellipse', -1.2, -1.2, 1.2, 1.2, mat='steel', dome=True, z=1)
    return p
add('mf_reel', reel(), outline=2)

def hatch():
    p = Part((-17, -3.6, 17, 3.6), (0, 0))
    p.shape('rect', -16, -3, 16, 3, mat='steel', bevel=1, r=1, shine=1.4)
    for x in range(-12, 14, 6):
        p.groove([(x, -2), (x, 2)], .4)
    p.flat('poly', [(-16, 2), (-12, -3), (-9, -3), (-13, 2)], color=(255, 207, 58, 255))
    p.flat('poly', [(-6, 2), (-2, -3), (1, -3), (-3, 2)], color=(255, 207, 58, 255))
    p.flat('poly', [(4, 2), (8, -3), (11, -3), (7, 2)], color=(255, 207, 58, 255))
    return p
add('mf_hatch', hatch())

def cloud():
    """THE CLOUD: a heavy storm cloud, moonlit on top, with a glowing
    sync port underneath where the cables go in."""
    p = Part((-82, -34, 82, 22), (0, 12))
    puffs = [(-62, -2, 22), (-40, -12, 26), (-14, -20, 30), (16, -16, 28), (42, -8, 26), (64, 0, 20),
             (-50, 8, 18), (-22, 6, 24), (8, 6, 26), (36, 8, 22), (56, 10, 14), (-70, 10, 12)]
    for x, y, r in puffs:
        p.shape('ellipse', x - r, y - r * .8, x + r, y + r * .8, mat='cloud', dome=True, shine=.6)
    p.shape('rect', -78, 4, 78, 18, mat='cloud', bevel=3, r=7, shine=.4)
    p.shape('rect', -18, 13, 18, 20, mat='steel', bevel=1, z=2, r=2, shine=1.4)
    for x in (-13, 0, 13):
        p.flat('rect', x - 2.4, 15.4, x + 2.4, 18.4, color=(110, 230, 255, 255), r=.6)
    p.text('CLOUD', 0, 10, 4.2, (150, 220, 255, 200))
    return p
add('cloud', cloud())

def cable():
    p = Part((-2.2, 0, 2.2, 20), (0, 0))
    p.shape('line', [(0, 0), (0, 20)], 3, mat='cable', dome=True, shine=1.4)
    return p
add('cable', cable(), outline=2, rim=None)

def plug():
    p = Part((-4, -5, 4, 4), (0, -4))
    p.shape('rect', -3.4, -4.4, 3.4, 2, mat='steel', bevel=1, r=1, shine=1.6)
    p.shape('rect', -2, 2, 2, 3.6, mat='gold', bevel=.4, z=.4, shine=2)
    return p
add('plug', plug(), outline=2)

# ------------------------------------------------------------ OFFICE FURNITURE
def desk():
    """A Credit Suisse desk: wood top, a drawer block with the CS sticker,
    a beige CRT and a coffee mug. Pivot: centre, so it can tumble."""
    p = Part((-21, -20, 21, 13), (0, 0))
    p.shape('rect', -18, 1, -15, 12, mat='steel', bevel=.8, r=.6)
    p.shape('rect', -8, 1, -5, 12, mat='steel', bevel=.8, r=.6)
    p.shape('rect', 3, 1, 18, 12, mat='white', bevel=1.4, r=1, shine=1.2)
    for y in (4.4, 8.4):
        p.groove([(3.6, y), (17.4, y)], .45)
        p.shape('rect', 8.6, y - 2.2, 12.6, y - 1.2, mat='chrome', bevel=.4, z=.6, r=.4)
    p.flat('rect', 5, 9.4, 9.6, 11.4, color=(0, 56, 150, 255), r=.3)
    p.text('CS', 7.3, 10.4, 2.2, (255, 255, 255, 255))
    p.shape('rect', -20, -2, 20, 1.6, mat='wood', bevel=1.2, r=1, shine=1.3)
    # The monitor and its glowing screen, the mug.
    p.shape('rect', -12, -19, 4, -6, mat='ivory', bevel=1.6, r=2, shine=1.2)
    p.shape('rect', -10, -17, 2, -8, mat='glass', bevel=.6, z=.6, r=1)
    p.flat('rect', -9.4, -16.4, 1.4, -8.6, color=(40, 90, 200, 255), r=.6)
    glass_shine(p, -9.4, -16.4, 1.4, -8.6)
    p.flat('rect', -8, -14.6, -1, -13.8, color=(220, 236, 255, 230))
    p.flat('rect', -8, -12.6, -3, -11.8, color=(220, 236, 255, 230))
    p.shape('rect', -6, -6, -2, -2, mat='ivory', bevel=.6, r=.6)
    p.shape('rect', 9, -6, 13, -2, mat='red', bevel=.8, r=.8, shine=1.4)
    p.shape('line', [(13, -5), (14.4, -4), (13, -3)], .8, mat='red')
    return p
add('cs_desk', desk())

def chair():
    """A swivel office chair in navy fabric. Pivot: the seat."""
    p = Part((-11, -18, 11, 15), (0, 0))
    p.shape('line', [(0, 2), (0, 9)], 2.2, mat='chrome', dome=True)
    p.shape('poly', [(-9, 11), (9, 11), (8, 12.6), (-8, 12.6)], mat='dark', bevel=.6)
    for x in (-8.6, -2.8, 3, 8.6):
        p.shape('ellipse', x - 1.6, 12, x + 1.6, 14.8, mat='dark', dome=True, z=.4)
    p.shape('rect', -9, -2.4, 7, 2, mat='fabric', bevel=1.4, r=1.6, shine=1.1)
    p.shape('line', [(-7, -1), (-8.4, -6)], 1.6, mat='dark', dome=True)
    p.shape('rect', -10.4, -17.4, -4.6, -3.4, mat='fabric', bevel=1.6, r=2, shine=1.1)
    p.shape('rect', 3, -7, 8, -5.4, mat='dark', bevel=.4, r=.6)
    p.shape('line', [(5, -5.4), (4, -1.4)], 1, mat='dark')
    return p
add('cs_chair', chair())

# ------------------------------------------------------------ PONTOON
def pontoon():
    """A floating pontoon for the Toi-Toi: planks on two blue barrels.
    Pivot: middle of the deck."""
    p = Part((-23, -2, 23, 9), (0, 0))
    for x in (-13, 13):
        p.shape('rect', x - 9, 1, x + 9, 8.6, mat='blue', bevel=2, r=3.6, shine=1.4)
        p.groove([(x - 9, 4.8), (x + 9, 4.8)], .4)
    p.shape('rect', -22, -1.6, 22, 1.8, mat='plank', bevel=.8, r=.6, shine=1.2)
    for x in range(-18, 22, 6):
        p.groove([(x, -1.4), (x, 1.6)], .35)
    return p
add('pontoon', pontoon())

if __name__ == '__main__':
    sheet, meta = atlas.pack(2048)
    sheet.save(sys.argv[1] if len(sys.argv) > 1 else 'assets/limmat.png')
    print(json.dumps(meta, separators=(',', ':')))
