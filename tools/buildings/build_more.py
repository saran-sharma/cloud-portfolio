"""Builds the other six scenes of the pop-up book (src/assets/book/buildings-more.glb). See README.md in this folder.

Run with Blender's Python: python build_more.py <texture folder> <output.glb>
"""
import math
import random

from parts import *  # noqa: F403

ROAD = .95  # middle of the road that runs in front of most scenes
groups = []


def scene_of(seed):
    """Starts a new scene; everything built from here on belongs to it."""
    random.seed(seed); known = {o.name for o in scene.objects}
    groups.append(lambda: [o for o in scene.objects if o.name not in known])


def ground(name, grass=(), road=True, base="concrete"):
    p = Part(name); p.box(-4.3, 4.3, 0, .012, -2.75, 1.36, base)
    if road:
        p.quad([(-4.3, .014, ROAD + .24), (4.3, .014, ROAD + .24), (4.3, .014, ROAD - .24), (-4.3, .014, ROAD - .24)], "asphalt")
        for k in range(35): x = -4.2 + k * .24; p.quad([(x, .0155, ROAD + .006), (x + .11, .0155, ROAD + .006), (x + .11, .0155, ROAD - .006), (x, .0155, ROAD - .006)], "white")
    for x0, x1, z0, z1 in grass: p.box(x0, x1, .012, .026, z0, z1, "grass")
    return p


def trees(name, spots):
    p = Part(name)
    for x, z in spots: tree(p, x, z, random.uniform(.28, .4))
    p.build(smooth=("leaf", "leaf2"))


def rod(p, x0, x1, y, z, r, m, n=20):
    """A cylinder lying along x."""
    P = lambda x, i: (x, y + r * math.sin(i / n * math.tau), z + r * math.cos(i / n * math.tau))
    for i in range(n): p.quad([P(x0, i), P(x1, i), P(x1, i + 1), P(x0, i + 1)], m)
    p.quad([P(x1, -i) for i in range(n)], m); p.quad([P(x0, i) for i in range(n)], m)


def ball(p, x, y, z, r, m, n=12, k=8):
    P = lambda i, j: (x + r * math.sin(j / k * math.pi) * math.cos(i / n * math.tau), y + r * math.cos(j / k * math.pi), z - r * math.sin(j / k * math.pi) * math.sin(i / n * math.tau))
    for j in range(k):
        for i in range(n):
            q = [P(i, j + 1), P(i + 1, j + 1), P(i + 1, j), P(i, j)]
            p.quad(q[:3] if j == 0 else q if j < k - 1 else [q[0], q[2], q[3]], m)


def arc(p, x, y, z, r0, r1, a0, a1, m, n=14):
    """A flat piece of a ring that faces the reader. Angles are in degrees, counted from the right."""
    P = lambda r, i: (x + r * math.cos(math.radians(a0 + (a1 - a0) * i / n)), y + r * math.sin(math.radians(a0 + (a1 - a0) * i / n)), z)
    for i in range(n): p.quad([P(r0, i), P(r1, i), P(r1, i + 1), P(r0, i + 1)], m)


def board(p, x, y, z, half, tall, m, legs=True):
    """A sign board. The page adds the lettering just in front of it."""
    p.box(x - half, x + half, y, y + tall, z - .02, z, m, bottom=True); p.box(x - half - .012, x + half + .012, y + tall, y + tall + .012, z - .026, z + .008, "frame")
    if legs:
        for s in (-half * .7, half * .7): p.box(x + s - .012, x + s + .012, 0, y, z - .02, z - .004, "frame")


def oval(p, cx, cz, rx, rz, w, y0, y1, m, n=48):
    """A low wall around an oval."""
    P = lambda i, k, y: (cx + (rx + k) * math.cos(i / n * math.tau), y, cz - (rz + k) * math.sin(i / n * math.tau))
    for i in range(n):
        p.quad([P(i, w, y0), P(i + 1, w, y0), P(i + 1, w, y1), P(i, w, y1)], m); p.quad([P(i + 1, 0, y0), P(i, 0, y0), P(i, 0, y1), P(i + 1, 0, y1)], m)
        p.quad([P(i, 0, y1), P(i, w, y1), P(i + 1, w, y1), P(i + 1, 0, y1)], m)


def fill_oval(p, cx, cz, rx, rz, y, m, n=48):
    p.quad([(cx + rx * math.cos(i / n * math.tau), y, cz - rz * math.sin(i / n * math.tau)) for i in range(n)], m)


def canopy(p, x0, x1, z0, z1, y0, y1, m):
    """Four posts and a roof on top of a building."""
    for x in (x0 + .03, x1 - .03):
        for z in (z0 + .03, z1 - .03): p.box(x - .018, x + .018, y0, y1, z - .018, z + .018, "steel")
    p.box(x0 - .06, x1 + .06, y1, y1 + .05, z0 - .06, z1 + .06, m, bottom=True); p.box(x0 - .03, x1 + .03, y1 + .05, y1 + .08, z0 - .03, z1 + .03, "steel")


# ---- Operational health and cost: a power station with a dial and measuring tanks ----
scene_of(21)
ground("h_ground", ((-4.15, -.5, .1, .6), (.0, 4.1, .1, .6))).build()
tower("h_t0", -3.6, .8, 10, -2.6, -1.85, "glass", spandrel="steel"); tower("h_t1", 2.7, .9, 11, -2.6, -1.8)
block("h_b0", 1.3, .95, 6, "brick", z0=-2.4, z1=-1.55, bands=(1, 5), tank=True); block("h_b1", 3.8, .8, 5, "stone", z0=-2.2, z1=-1.35, bands=(1,), win=(.08, .19))
p = Part("h_cool")
for cx, cz in ((-2.35, -1.95), (-1.1, -2.05)):
    R = lambda t: .4 + .22 * (abs(t - .72) / .72) ** 1.7
    for i in range(12): p.cyl(cx, cz, i * .18, (i + 1) * .18, R(i / 12), R((i + 1) / 12), "concrete", 30, False)
    p.cyl(cx, cz, 2.1, 2.1, .4, .02, "roof", 30, False)
for i in range(8): p.cyl(.15, -2.1, i * .34, (i + 1) * .34, .13 - .006 * i, .124 - .006 * i, "red" if i % 2 else "white", 20, i == 7)
p.build(smooth=("concrete", "red", "white"))
p = Part("h_station")
for x0, x1 in ((-3.5, -2.75), (-1.25, -.5)):
    for W, L in walls(p, x0, x1, -1.2, -.3):
        n = max(2, round(L / .25)); s = L / n
        for f in range(2):
            for i in range(n): W.window(i * s, (i + 1) * s, f * .55, f * .55 + .55, "brick", .13, .36, lit=.35, panes=3)
        W.slab(-.02, L + .02, 1.08, 1.13, 0, .04, "trim"); W.slab(-.01, L + .01, 0, .06, 0, .02, "stone")
    roof(p, x0, x1, -1.2, -.3, 1.15, "brick", units=2)
p.box(-2.78, -1.22, 0, 1.92, -1.25, -.2, "stone"); p.box(-2.83, -1.17, 1.92, 1.98, -1.3, -.14, "trim", bottom=True); p.box(-2.6, -1.4, 1.98, 2.06, -1.1, -.35, "trim")
p.box(-2.82, -1.18, 0, .07, -1.25, -.16, "concrete")
hx, hy, hz = -2, 1.13, -.2
disc(p, hx, hy, hz, hz + .05, .7, "steel", 48, .63); disc(p, hx, hy, hz, hz + .02, .64, "white", 48)
for a0, a1, m in ((210, 150, "red"), (150, 90, "yellow"), (90, -30, "green")): arc(p, hx, hy, hz + .024, .56, .5, a0, a1, m)
for k in range(13): a = math.radians(210 - k * 20); p.beam((hx + .46 * math.cos(a), hy + .46 * math.sin(a), hz + .026), (hx + .4 * math.cos(a), hy + .4 * math.sin(a), hz + .026), .014, "frame")
disc(p, hx, hy, hz + .05, hz + .075, .06, "frame", 20); p.build()
p = Part("h_needle"); p.quad([(-.03, -.12, 0), (.03, -.12, 0), (.008, .5, 0), (-.008, .5, 0)], "red"); p.build()
p = Part("h_tanks")
for i in range(5):
    x, z = .35 + i * .8, -.5; p.cyl(x, z, 0, .1, .3, .29, "concrete", 24); p.cyl(x, z, .1, .14, .27, .27, "steel", 24)
    for k in range(6): a = k / 6 * math.tau + .5; p.box(x + .25 * math.cos(a) - .011, x + .25 * math.cos(a) + .011, .14, 1.42, z + .25 * math.sin(a) - .011, z + .25 * math.sin(a) + .011, "steel")
    for y in (.45, .78, 1.1): 
        for k in range(24):
            a, b = k / 24 * math.tau, (k + 1) / 24 * math.tau; p.beam((x + .25 * math.cos(a), y, z + .25 * math.sin(a)), (x + .25 * math.cos(b), y, z + .25 * math.sin(b)), .02, "steel")
    p.cyl(x, z, 1.42, 1.46, .28, .28, "steel", 24); p.cyl(x, z, 1.46, 1.58, .27, .04, "shedroof", 24)
    if i < 4: p.beam((x + .28, .2, z), (x + .52, .2, z), .05, "steel")
board(p, 1.95, .16, .12, .52, .2, "blue"); p.build()
p = Part("h_fill"); p.cyl(0, 0, 0, 1, .215, .215, "paint", 24); p.build(smooth=("paint",))
p = Part("h_posts")
for i in range(5): x = .35 + i * .8; p.box(x - .04, x + .04, 0, .05, .58, .66, "concrete"); p.box(x - .012, x + .012, .05, .36, .608, .632, "frame"); p.cyl(x, .62, .36, .375, .04, .05, "frame", 12)
p.build()
p = Part("h_lamp"); ball(p, 0, 0, 0, .062, "paint"); p.build(smooth=("paint",))
trees("h_trees", ((-3.9, .35), (-3.2, .3), (-.85, .35), (-.2, .3), (4.05, .25)))

# ---- Incident intelligence: a control tower, a searching drone and an engineer ----
scene_of(22)
ground("i_ground", ((-1.6, .5, .1, .55), (1.5, 4.1, .1, .55))).build()
block("i_b0", -1.15, .9, 4, "stone", z0=-1.05, z1=-.15, bands=(1,), win=(.08, .19), awning="green"); block("i_b1", -.12, .95, 5, "brick", z0=-1.05, z1=-.15, bands=(1, 4))
block("i_b2", 1.05, 1.1, 6, "concrete", z0=-1.05, z1=-.15, bay=.2, win=(.14, .18), cornice=.03, panes=3, trim="white")
block("i_b3", 2.2, .9, 4, "plaster", z0=-1.05, z1=-.15, trim="white", awning="blue", balcony=True); block("i_b4", 3.4, 1.15, 5, "darkbrick", z0=-1.05, z1=-.15, bands=(1, 4), tank=True)
tower("i_t0", -1.5, .85, 10, -2.55, -1.75, "glass", spandrel="steel"); tower("i_t1", .25, .8, 12, -2.6, -1.85); tower("i_t2", 2.0, .9, 10, -2.55, -1.75, "glass", spandrel="concrete"); block("i_b5", 3.45, .95, 8, "stone", z0=-2.45, z1=-1.6, bands=(1, 7), win=(.08, .19))
p = Part("i_ops"); ox, oz = -3.2, -1.45
p.box(ox - .75, ox + .75, 0, .62, oz - .45, oz + .4, "concrete"); roof(p, ox - .75, ox + .75, oz - .45, oz + .4, .66, "white", units=3)
for i in range(5): x = ox - .62 + i * .27; p.quad([(x, .2, oz + .404), (x + .18, .2, oz + .404), (x + .18, .45, oz + .404), (x, .45, oz + .404)], "lit" if i == 1 else "glass")
p.cyl(ox, oz, .6, 1.75, .24, .19, "white", 24, False); p.cyl(ox, oz, 1.75, 1.85, .2, .46, "white", 24, False); p.cyl(ox, oz, 1.85, 2.13, .46, .54, "curtain", 16, False)
for k in range(16): a = k / 16 * math.tau; p.beam((ox + .465 * math.cos(a), 1.85, oz + .465 * math.sin(a)), (ox + .545 * math.cos(a), 2.13, oz + .545 * math.sin(a)), .016, "frame")
p.cyl(ox, oz, 2.13, 2.2, .6, .6, "white", 28); p.cyl(ox, oz, 2.2, 2.206, .42, .42, "roof", 28); p.cyl(ox, oz, 2.206, 2.21, .3, .3, "yellow", 28); p.cyl(ox, oz, 2.21, 2.214, .25, .25, "roof", 28)
p.build(smooth=("white",))
shed("i_garage", -3.2, 1.5, -.7, .3, .62, "shedred", 2)
p = Part("i_mast"); p.box(1.03, 1.07, 2.0, 2.3, -.62, -.58, "frame"); p.cyl(1.05, -.6, 2.3, 2.32, .07, .07, "frame", 14); p.build()
p = Part("i_board"); board(p, 1.05, .2, .3, .5, .2, "frame"); p.build()
p = Part("i_drone"); p.box(-.09, .09, -.03, .03, -.12, .12, "white", bottom=True); p.box(-.05, .05, -.07, -.03, .02, .1, "frame", bottom=True); disc(p, 0, -.05, .1, .115, .022, "lit", 12)
for x in (-.2, .2):
    for z in (-.2, .2): p.beam((x * .3, .01, z * .4), (x, .02, z), .022, "frame"); p.cyl(x, z, .0, .05, .025, .025, "frame", 10); p.cyl(x, z, .05, .056, .125, .125, "steel", 20)
p.build()
p = Part("i_van"); p.box(-.2, .1, .03, .2, -.075, .075, "white"); p.box(.1, .2, .03, .11, -.075, .075, "white"); p.quad([(.2, .11, .07), (.2, .11, -.07), (.1, .19, -.07), (.1, .19, .07)], "glass"); p.quad([(.1, .11, .0755), (.19, .11, .0755), (.1, .185, .0755)], "glass")
p.box(-.2, .2, .085, .105, -.077, .077, "blue", bottom=True); p.box(-.04, .02, .2, .222, -.05, .05, "orange")
for x in (-.12, .12): disc(p, x, .034, .072, .08, .034, "frame", 14)
p.build()
trees("i_trees", ((-1.4, .35), (-.7, .3), (.15, .35), (1.85, .35), (2.6, .3), (3.4, .35), (4.0, .3)))

# ---- Storage modernization: from an old brick warehouse to tiered storage ----
scene_of(23)
ground("m_ground", ((-4.15, -1.2, .95, 1.25), (-.4, 4.1, .95, 1.25)), road=False).build()
p = Part("m_old"); x0, x1, z0, z1, H = -4.1, -2.0, -1.5, .75, .95
for W, L in walls(p, x0, x1, z0, z1):
    n = max(3, round(L / .34)); s = L / n
    for i in range(n): W.window(i * s, (i + 1) * s, 0, H, "darkbrick", .17, .42, sill=.45, lit=.25, panes=3)
    W.slab(-.01, L + .01, 0, .07, 0, .02, "stone"); W.slab(-.02, L + .02, H - .03, H + .02, 0, .03, "trim")
    for i in range(n + 1): W.slab(i * s - .025, i * s + .025, .07, H - .03, 0, .02, "darkbrick")
p.quad([(x1, 0, z0), (x0, 0, z0), (x0, H, z0), (x1, H, z0)], "darkbrick")
for i in range(3): # a saw-tooth roof with glass towards the left
    a, b = x0 + (x1 - x0) * i / 3, x0 + (x1 - x0) * (i + 1) / 3; t = H + .36
    p.quad([(a, H, z0), (a, H, z1), (a, t, z1), (a, t, z0)], "glass"); p.quad([(a, t, z1), (b, H, z1), (b, H, z0), (a, t, z0)], "shedroof"); p.quad([(a, H, z1), (b, H, z1), (a, t, z1)], "darkbrick"); p.quad([(b, H, z0), (a, H, z0), (a, t, z0)], "darkbrick")
    p.beam((a, t, z1 + .01), (b, H, z1 + .01), .03, "trim"); p.beam((a, t, z0), (a, t, z1 + .02), .03, "trim")
    for k in range(9): z = z0 + (z1 - z0) * k / 8; p.beam((a, t + .005, z), (b, H + .005, z), .016, "shedroof")
p.cyl(-3.75, -1.2, 0, 1.9, .13, .1, "brick", 18); p.cyl(-3.75, -1.2, 1.9, 1.96, .125, .125, "trim", 18)
p.box(-1.995, -1.985, 0, .62, .22, .68, "frame"); p.box(-2.0, -1.96, .62, .66, .18, .72, "trim", bottom=True)
board(p, -3.05, .7, .82, .4, .2, "shedred", legs=False); p.build()
p = Part("m_belt")
for z in (.27, .61): p.box(-2.0, 1.45, .14, .19, z - .012, z + .012, "yellow", bottom=True)
for k in range(43): rx = -1.98 + k * .08; p.box(rx - .022, rx + .022, .165, .185, .28, .6, "steel", bottom=True)
for k in range(8):
    for z in (.27, .61): p.box(-1.9 + k * .47 - .014, -1.9 + k * .47 + .014, 0, .14, z - .014, z + .014, "frame")
p.build()
portal("m_gate", -.55, .12, .78, .86, "teal", .36, .2)
p = Part("m_rack"); X0, X1, Z0, Z1 = 1.62, 4.12, -.62, -.14
for k in range(6):
    x = X0 + (X1 - X0) * k / 5
    for z in (Z0, Z1): p.box(x - .016, x + .016, 0, 1.62, z - .016, z + .016, "blue")
    for y in (.1, .62, 1.14): p.beam((x, y, Z0), (x, y + .4, Z1), .01, "blue")
for y in (.08, .6, 1.12, 1.58):
    for z in (Z0, Z1): p.box(X0, X1, y - .025, y + .02, z - .012, z + .012, "orange", bottom=True)
    if y < 1.5: p.box(X0, X1, y + .015, y + .025, Z0, Z1, "steel", bottom=True)
p.build()
p = Part("m_drum"); p.cyl(0, 0, 0, .3, .12, .12, "paint", 22); p.cyl(0, 0, .3, .302, .1, .1, "frame", 22)
for y in (.0, .095, .19, .285): p.cyl(0, 0, y, y + .016, .127, .127, "steel", 22)
p.build(smooth=("paint",))
p = Part("m_mast"); p.box(-.17, -.13, .03, 1.75, .06, .1, "yellow"); p.box(.13, .17, .03, 1.75, .06, .1, "yellow"); p.box(-.18, .18, 1.75, 1.8, .05, .11, "yellow", bottom=True); p.box(-.2, .2, 0, .06, .0, .2, "frame")
for k in range(7): p.beam((-.15, .1 + k * .23, .08), (.15, .33 + k * .23, .08), .01, "yellow")
p.build()
p = Part("m_fork"); p.box(-.16, .16, -.03, .0, -.06, .14, "frame", bottom=True); p.build()
p = Part("m_hall"); x0, x1 = 1.45, 4.25
for W, L in walls(p, x0, x1, -1.75, -.72):
    W.rect(0, L, 0, 1.95, "shedroof")
    for k in range(int(L / .06) + 1): u = min(L - .014, k * .06); W.slab(u, u + .014, .1, 1.75, 0, .01, "shedroof")
    W.slab(-.01, L + .01, 1.75, 2.0, 0, .03, "blue"); W.slab(0, L, 0, .1, 0, .012, "concrete")
p.quad([(x1, 0, -1.75), (x0, 0, -1.75), (x0, 1.95, -1.75), (x1, 1.95, -1.75)], "steel"); roof(p, x0, x1, -1.75, -.72, 2.02, "white", units=6); board(p, 2.85, 2.02, -.7, .45, .24, "blue", legs=False); p.build()
block("m_b0", -.95, .95, 5, "brick", z0=-1.75, z1=-.85, bands=(1, 4)); block("m_b1", .2, .95, 6, "stone", z0=-1.75, z1=-.85, bands=(1, 5), win=(.08, .19), awning="blue")
tower("m_t0", -2.6, .85, 10, -2.65, -1.85, "glass", spandrel="steel"); tower("m_t1", -.6, .85, 12, -2.65, -1.95); tower("m_t2", 1.9, .85, 11, -2.7, -2.0, "glass", spandrel="concrete")
trees("m_trees", ((-3.8, 1.1), (-2.9, 1.1), (-1.8, 1.1), (.3, 1.1), (1.3, 1.1), (3.0, 1.1), (3.9, 1.1), (-1.6, -.3), (1.0, -.3)))

# ---- Azure data platform: springs, a lake, a mill and a report tower ----
scene_of(24)
LX, LZ, RX, RZ = -.6, .1, 1.75, .92
p = ground("l_ground", road=False, base="grass")
p.box(1.5, 4.2, .012, .024, -1.2, 1.2, "concrete"); p.build()
p = Part("l_hills") # one rolling ridge that falls to the ground at its edges
NX, NZ = 60, 12; hx = lambda i: -4.28 + 8.56 * i / NX; hz = lambda j: -2.72 + 1.3 * j / NZ
def ridge(i, j):
    x, t = hx(i), j / NZ
    return .02 + max(0, (.62 + .26 * math.sin(x * 1.5 + 1) + .2 * math.sin(x * 3.1)) * math.sin(math.pi * min(1, .28 + t * .72)) * min(1, (4.28 - abs(x)) * 1.6) + .02 * math.sin(i * 2.3 + j * 1.7))
for j in range(NZ):
    for i in range(NX): p.quad([(hx(i), ridge(i, j + 1), hz(j + 1)), (hx(i + 1), ridge(i + 1, j + 1), hz(j + 1)), (hx(i + 1), ridge(i + 1, j), hz(j)), (hx(i), ridge(i, j), hz(j))], "grass")
p.quad([(hx(i), ridge(i, 0), hz(0)) for i in range(NX, -1, -1)] + [(hx(0), 0, hz(0)), (hx(NX), 0, hz(0))], "grass")
p.build(smooth=("grass",))
p = Part("l_wood")
for k in range(26):
    i, j = random.randint(4, 56), random.randint(2, 9); start = len(p.v); tree(p, hx(i), hz(j), random.uniform(.26, .4)); h = ridge(i, j) - .03
    p.v[start:] = [(x, y, z + h) for x, y, z in p.v[start:]]
p.build(smooth=("leaf", "leaf2"))
p = Part("l_basin"); oval(p, LX, LZ, RX, RZ, .12, 0, .17, "stone"); oval(p, LX, LZ, RX - .02, RZ - .02, .16, .17, .2, "trim"); fill_oval(p, LX, LZ, RX, RZ, .03, "ballast"); p.build()
p = Part("l_water"); n, rings = 56, 9; H = [[random.uniform(-.008, .008) if 0 < j < rings else 0 for _ in range(n)] for j in range(rings + 1)]
Q = lambda i, j: (LX + (RX - .005) * j / rings * math.cos(i / n * math.tau), H[j][i % n] if j else 0, LZ - (RZ - .005) * j / rings * math.sin(i / n * math.tau))
for j in range(rings):
    for i in range(n): p.quad([Q(i, j), Q(i, j + 1), Q(i + 1, j + 1), Q(i + 1, j)] if j else [Q(i, 0), Q(i, 1), Q(i + 1, 1)], "water")
p.build(smooth=("water",))
for i, (z, m) in enumerate(((-.85, "brick"), (.1, "plaster"), (.95, "stone"))): # three springs: pump houses with a pipe to the lake
    p = Part(f"l_src{i}"); x0, x1 = -4.1, -3.35
    for W, L in walls(p, x0, x1, z - .3, z + .28):
        k = 2; s = L / k
        for u in range(k): W.window(u * s, (u + 1) * s, 0, .5, m, .13, .24, lit=.4)
        W.slab(-.02, L + .02, .47, .52, 0, .03, "trim"); W.slab(-.01, L + .01, 0, .05, 0, .015, "stone")
    mid = z - .01
    for a, f in ((z + .33, 0), (z - .35, 1)):
        q = [(x0 - .05, .5, a), (x1 + .05, .5, a), (x1 + .05, .76, mid), (x0 - .05, .76, mid)]; p.quad(q[::-1] if f else q, "roof")
    for x, f in ((x0, 0), (x1, 1)): q = [(x, .5, z - .3), (x, .5, z + .28), (x, .74, mid)]; p.quad(q[::-1] if f else q, m)
    end = LX - RX * math.sqrt(max(.05, 1 - ((z * .8 + .02 - LZ) / RZ) ** 2)) + .12; pz = z * .8 + .02
    p.beam((x1, .3, z), (x1 + .16, .3, z), .1, "steel"); p.beam((x1 + .12, .3, z), (x1 + .3, .3, pz), .09, "steel"); rod(p, x1 + .27, end, .3, pz, .055, "steel", 16)
    for x in (x1 + .4, end - .16): p.box(x - .02, x + .02, 0, .27, pz - .04, pz + .04, "concrete"); 
    rod(p, end - .05, end + .01, .3, pz, .07, "frame", 16)
    p.build(smooth=())
p = Part("l_flow"); p.box(-.0, .035, 0, 1, -.035, .035, "paint", bottom=True); p.build()
p = Part("l_mill"); x0, x1, z0, z1 = 1.75, 2.85, -1.0, -.1
for W, L in walls(p, x0, x1, z0, z1):
    n = round(L / .27); s = L / n
    for f in range(3):
        for i in range(n): W.window(i * s, (i + 1) * s, f * .36, f * .36 + .36, "brick" if f else "stone", .1, .2, lit=.3)
    W.slab(-.02, L + .02, .35, .38, 0, .02, "trim"); W.slab(-.03, L + .03, 1.05, 1.1, 0, .05, "trim")
c = (x0 + x1) / 2
for z, f in ((z1, 0), (z0, 1)): q = [(x0, 1.08, z), (x1, 1.08, z), (c, 1.5, z)]; p.quad(q[::-1] if f else q, "brick")
for a, f in ((x0 - .07, 0), (x1 + .07, 1)): q = [(a, 1.05, z1 + .07), (c, 1.53, z1 + .07), (c, 1.53, z0 - .07), (a, 1.05, z0 - .07)]; p.quad(q[::-1] if f else q, "shedred"); p.beam((a, 1.05, z1 + .06), (c, 1.52, z1 + .06), .035, "trim")
p.box(c - .62, c + .62, 0, .1, .02, .34, "stone"); 
for z in (.0, .3): p.box(c - .05, c + .05, .1, .56, z - .02, z + .02, "bark")
p.build()
p = Part("l_wheel"); r = .46
for z in (-.09, .09): arc(p, 0, 0, z, r - .05, r, 0, 360, "bark", 32); disc(p, 0, 0, z - .012, z, r, "bark", 32, r - .05)
for k in range(8): a = k / 8 * math.tau; p.beam((0, 0, .09), (r * math.cos(a), r * math.sin(a), .09), .03, "bark"); p.beam((0, 0, -.09), (r * math.cos(a), r * math.sin(a), -.09), .03, "bark")
for k in range(16): a = k / 16 * math.tau; q = [((r - .06) * math.cos(a), (r - .06) * math.sin(a)), ((r + .07) * math.cos(a), (r + .07) * math.sin(a))]; o = [(q[0][0], q[0][1], .1), (q[1][0], q[1][1], .1), (q[1][0], q[1][1], -.1), (q[0][0], q[0][1], -.1)]; p.quad(o, "orange"); p.quad(o[::-1], "orange")
disc(p, 0, 0, -.12, .13, .06, "steel", 16); p.build()
tower("l_report", 3.65, .95, 8, -1.05, -.2)
p = Part("l_screen"); p.box(3.2, 4.1, .5, 1.5, -.18, -.1, "white", bottom=True)
for a in ((3.18, 4.12, 1.5, 1.53), (3.18, 4.12, .47, .5)): p.box(a[0], a[1], a[2], a[3], -.19, -.08, "frame", bottom=True)
p.box(3.28, 4.02, .58, .592, -.1, -.094, "frame"); p.build()
p = Part("l_bar"); p.box(-.09, .09, 0, 1, 0, .02, "paint"); p.build()
p = Part("l_dock"); p.box(.75, 1.72, .2, .235, .0, .3, "bark", bottom=True)
for x in (.85, 1.2, 1.6):
    for z in (.02, .28): p.box(x - .02, x + .02, 0, .27, z - .02, z + .02, "bark")
p.build()
p = Part("l_boat"); O = [(-.17, .06), (.08, .06), (.2, 0), (.08, -.06), (-.17, -.06)]; I = [(x * .8, z * .7) for x, z in O]
for i in range(5): j = (i + 1) % 5; p.quad([(I[i][0], 0, I[i][1]), (I[j][0], 0, I[j][1]), (O[j][0], .07, O[j][1]), (O[i][0], .07, O[i][1])], "white")
p.quad([(x, .06, z) for x, z in O], "bark"); p.box(-.12, .06, .06, .15, -.045, .045, "paint"); p.build()
p = Part("l_boards"); board(p, -3.72, .16, 1.33, .36, .18, "steel"); board(p, -.6, .16, 1.24, .3, .18, "blue"); board(p, 2.3, .16, .62, .3, .18, "orange"); board(p, 3.65, 1.58, -.1, .36, .18, "teal", legs=False); p.build()
trees("l_trees", ((-3.0, -1.55), (-2.0, -1.35), (-1.0, -1.35), (.2, -1.3), (1.2, -1.35), (1.35, .85), (-2.7, 1.2), (-1.7, 1.2), (.5, 1.2), (4.05, .5), (3.3, .5)))

# ---- Copilot Studio and MCP: a cable car through a guarded station ----
scene_of(25)
ground("c_ground", ((-2.5, -.95, -1.4, .55), (.55, 1.8, -1.4, .5), (-4.15, 4.1, 1.24, 1.33))).build()
CABLE = .62 # how far the cable hangs above the roof of each station
STOPS = (("c_s0", -3.35, .95, 4, "plaster", -.75, .1), ("c_s1", -.2, 1.1, 4, "stone", -.75, .1), ("c_s2", 2.45, .9, 2, "brick", -.1, .55), ("c_s3", 3.6, .95, 4, "concrete", -1.15, -.4), ("c_s4", 2.35, .9, 6, "darkbrick", -2.0, -1.25))
random.seed(6)
for name, x, w, f, m, z0, z1 in STOPS:
    H = .32 + f * .285; block(name, x, w, f, m, z0=z0, z1=z1, bands=(1,), trim="white" if m == "plaster" else "trim", cornice=.03)
    p = Part(name + "_top"); canopy(p, x - w / 2, x + w / 2, z0, z1, H, H + .74, "blue" if name == "c_s0" else "green" if name == "c_s1" else "teal"); board(p, x, H + .79, z1 + .06, w * .46, .19, "frame", legs=False)
    p.cyl(x, (z0 + z1) / 2, H + CABLE, H + CABLE + .1, .1, .1, "steel", 16); p.build()
p = Part("c_cables"); hub = lambda s: (s[1], .32 + s[3] * .285 + CABLE, (s[5] + s[6]) / 2)
for a, b in ((0, 1), (1, 2), (1, 3), (1, 4)): A, B = hub(STOPS[a]), hub(STOPS[b]); p.beam(A, B, .016, "frame")
p.build()
p = Part("c_cabin"); p.box(-.12, .12, -.42, -.2, -.085, .085, "paint", bottom=True); p.box(-.125, .125, -.35, -.25, -.09, .09, "glass"); p.box(-.13, .13, -.2, -.18, -.095, .095, "white", bottom=True); p.beam((0, -.18, 0), (0, .02, 0), .018, "frame"); p.box(-.06, .06, -.005, .03, -.02, .02, "frame", bottom=True); p.build()
p = Part("c_lamps") # the signal at the guarded station
p.box(.42, .46, 1.46, 1.98, .14, .18, "frame"); p.box(.385, .495, 1.74, 1.98, .12, .18, "frame"); p.build()
tower("c_t0", -3.0, .9, 11, -2.6, -1.8); tower("c_t1", -1.4, .85, 9, -2.55, -1.75, "glass", spandrel="steel"); tower("c_t2", .3, .85, 12, -2.65, -1.9, "glass", spandrel="concrete"); tower("c_t3", 3.7, .8, 11, -2.65, -1.95)
trees("c_trees", ((-2.2, .3), (-1.4, .2), (-1.9, -.7), (-1.2, -1.1), (.8, .2), (1.35, -.3), (1.1, -1.0), (3.6, .3)))

# ---- GymFlow: a gym with a running track, a phone and an API ----
scene_of(26)
TX, TZ, TRX, TRZ = -2.25, .28, 1.45, .6
p = ground("y_ground", road=False); fill_oval(p, TX, TZ, TRX + .34, TRZ + .34, .016, "red"); fill_oval(p, TX, TZ, TRX, TRZ, .02, "grass")
for r in (.11, .23): oval(p, TX, TZ, TRX + r, TRZ + r, .012, .016, .019, "white")
p.box(.7, 4.15, .012, .024, .55, 1.25, "grass"); p.build()
p = Part("y_gym"); x0, x1, z0, z1, H = -4.0, -.6, -2.1, -1.0, 1.15
for W, L in walls(p, x0, x1, z0, z1):
    n = round(L / .28); s = L / n
    for i in range(n): W.rect(i * s, (i + 1) * s, .08, H - .12, "lit" if random.random() < .16 else "curtain")
    for i in range(n + 1): W.slab(i * s - .012, i * s + .012, .08, H - .12, 0, .025, "white")
    W.slab(0, L, .58, .61, 0, .02, "white"); W.slab(-.02, L + .02, 0, .08, 0, .03, "concrete"); W.slab(-.04, L + .04, H - .12, H + .06, 0, .06, "white")
p.quad([(x1, 0, z0), (x0, 0, z0), (x0, H, z0), (x1, H, z0)], "concrete"); roof(p, x0, x1, z0, z1, H + .05, "white", units=5)
p.box(-2.65, -1.95, 0, .52, -1.0, -.86, "blue"); p.quad([(-2.55, .02, -.858), (-2.05, .02, -.858), (-2.05, .44, -.858), (-2.55, .44, -.858)], "glass"); board(p, -2.3, H + .02, -.9, .75, .26, "blue", legs=False); p.build()
def dumbbell(p, x, y, z, half, k):
    rod(p, x - half, x + half, y, z, .055 * k, "rail")
    for s in (-1, 1):
        for d, r, m in ((0, .3, "frame"), (.13, .36, "frame"), (.26, .27, "frame")): a = x + s * (half - .1 * k + d * k); rod(p, a - .055 * k, a + .055 * k, y, z, r * k, m, 28); rod(p, a + s * .055 * k, a + s * .06 * k, y, z, r * k * .55, "steel", 24)
p = Part("y_bell"); 
for x in (-2.6, -2.0): p.box(x - .05, x + .05, 1.18, 1.6, -1.68, -1.42, "steel")
dumbbell(p, -2.3, 1.68, -1.55, .8, 1.15); p.build()
p = Part("y_rig")
for x in (TX - .32, TX + .32):
    p.box(x - .018, x + .018, .02, .72, TZ - .2, TZ - .164, "yellow"); p.box(x - .018, x + .018, .02, .05, TZ - .24, TZ + .16, "yellow"); p.box(x - .018, x + .018, .34, .36, TZ - .17, TZ + .02, "yellow", bottom=True)
p.box(TX - .34, TX + .34, .7, .735, TZ - .2, TZ - .164, "yellow", bottom=True); p.build()
p = Part("y_bar"); rod(p, -.56, .56, 0, 0, .014, "rail", 12)
for s in (-1, 1):
    for d, r, m in ((.42, .14, "red"), (.47, .14, "blue"), (.515, .1, "yellow")): rod(p, s * d - .02, s * d + .02, 0, 0, r, m, 24)
p.build()
p = Part("y_runner"); p.cyl(0, 0, .0, .13, .035, .05, "paint", 14); ball(p, 0, .185, 0, .045, "card"); p.build(smooth=("paint", "card"))
p = Part("y_phone"); px, pz = 1.75, .1; x0, x1, y0, y1 = px - .6, px + .6, .1, 2.35
p.box(px - .75, px + .75, 0, .1, pz - .35, pz + .3, "concrete"); p.box(x0, x1, y0, y1, pz - .07, pz + .06, "frame"); p.box(x0 + .05, x1 - .05, y0 + .05, y1 - .05, pz + .06, pz + .064, "white"); p.box(px - .16, px + .16, y1 - .125, y1 - .085, pz + .064, pz + .067, "frame"); p.box(px - .2, px + .2, y0 + .085, y0 + .1, pz + .064, pz + .067, "steel")
for i in range(4):
    y = 1.52 - i * .36; b = .17
    p.box(x0 + .13, x0 + .13 + b, y, y + b, pz + .064, pz + .072, "steel"); p.box(x0 + .145, x0 + .115 + b, y + .015, y + b - .015, pz + .072, pz + .073, "white")
    p.box(x0 + .4, x1 - .14, y + .1, y + .135, pz + .064, pz + .07, "frame"); p.box(x0 + .4, x1 - .36, y + .03, y + .06, pz + .064, pz + .07, "silver")
p.build()
p = Part("y_tick"); p.beam((-.055, .0, 0), (-.015, -.045, 0), .034, "green"); p.beam((-.025, -.045, 0), (.065, .06, 0), .034, "green"); p.build()
block("y_api", 3.5, .95, 4, "brick", z0=-.8, z1=.05, bands=(1,), awning=None); p = Part("y_sign"); board(p, 3.5, 1.5, .02, .34, .2, "teal", legs=False); p.box(3.48, 3.52, 1.5, 2.15, -.4, -.36, "steel"); p.cyl(3.5, -.38, 2.0, 2.02, .16, .16, "white", 18); p.build()
p = Part("y_pulse"); ball(p, 0, 0, 0, .05, "paint"); p.build(smooth=("paint",))
block("y_b0", .35, .95, 6, "stone", z0=-2.1, z1=-1.25, bands=(1, 5), win=(.08, .19), awning="green"); block("y_b1", 1.5, .95, 5, "darkbrick", z0=-2.1, z1=-1.25, bands=(1, 4), tank=True); tower("y_t0", 2.7, .9, 10, -2.45, -1.6, "glass", spandrel="steel"); tower("y_t1", 3.85, .8, 8, -2.4, -1.6)
trees("y_trees", ((.35, -.5), (.4, .3), (2.75, .35), (1.0, .95), (2.0, 1.0), (2.9, .95), (3.6, .9), (4.05, .4), (-4.05, -.6)))

movable = ["h_needle", "h_fill", "h_lamp", "i_drone", "i_van", "m_drum", "m_mast", "m_fork", "l_water", "l_flow", "l_wheel", "l_bar", "l_boat", "c_cabin", "y_bar", "y_runner", "y_tick", "y_pulse"]
listed = [group() for group in groups] # each holds its own scene and all later ones
finish([[o for o in mine if o.name not in movable and o not in later] for mine, later in zip(listed, [set(g) for g in listed[1:]] + [set()])], movable)
