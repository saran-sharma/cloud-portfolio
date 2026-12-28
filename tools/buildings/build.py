"""Builds the first three scenes of the pop-up book (src/assets/book/buildings.glb). See README.md in this folder.

Run with Blender's Python: python build.py <texture folder> <output.glb>
"""
import math
import random

from parts import *  # noqa: F403

# Front row, left to right
block("b0", -3.5, .8, 4, "plaster", awning="green", bands=(1,), trim="white", balcony=True)
block("b1", -2.6, .78, 6, "brick", awning=None, bands=(1, 5), tank=True)
block("b2", -1.72, .78, 5, "stone", awning="red", bands=(1,), win=(.08, .19), cornice=.06)
block("b3", -.68, .98, 7, "darkbrick", bands=(1, 6), top=(.12, 2), win=(.09, .175), cornice=.045)
block("b4", .5, .86, 5, "concrete", balcony=True, awning=None, bay=.21, win=(.15, .19), cornice=.03, panes=3, trim="white")
tower("b5", 1.46, .8, 10, -1.0, -.2)
block("b6", 2.42, .84, 4, "stone", awning="blue", win=(.08, .19), cornice=.065, bands=(1, 3))
block("b7", 3.4, .82, 6, "brick", awning="green", bands=(1,), tank=True, win=(.095, .17))
# Skyline behind
tower("t0", -3.05, .95, 10, -2.45, -1.5, "glass", spandrel="steel"); tower("t1", -1.25, .8, 12, -2.5, -1.7)
tower("t2", .95, .9, 12, -2.55, -1.65, "glass", spandrel="concrete"); tower("t3", 2.95, .85, 11, -2.45, -1.6)

# Ground: pavement, a street in front of the viaduct, kerbs and markings
for side, a, b in (("groundL", -4.3, 0), ("groundR", 0, 4.3)):
    p = Part(side); p.box(a, b, 0, .012, -2.75, 1.36, "asphalt")
    p.box(a, b, .012, .024, -1.42, .9, "concrete"); p.box(a, b, .012, .024, 1.27, 1.36, "concrete")
    for k in range(18):
        x = a + .06 + k * .24
        if x + .11 < b: p.quad([(x, .0135, 1.09), (x + .11, .0135, 1.09), (x + .11, .0135, 1.077), (x, .0135, 1.077)], "white")
    p.build()

# Viaduct in four spans. Deck top is at y = .92, as in the paper version.
DZ0, DZ1, TOP = .3, .92, .86
for s, (x0, x1) in enumerate(((-4.28, -2.15), (-2.15, 0), (0, 2.15), (2.15, 4.28))):
    p = Part(f"v{s}"); c, r, sp = (x0 + x1) / 2, .78, .0; N = 28; ry = .7
    A = [(c - r * math.cos(i / N * math.pi), sp + ry * math.sin(i / N * math.pi)) for i in range(N + 1)]
    R = [(c - (r + .07) * math.cos(i / N * math.pi), sp + (ry + .07) * math.sin(i / N * math.pi)) for i in range(N + 1)]
    for z, flip in ((DZ1, False), (DZ0, True)):
        o = (lambda q: q[::-1]) if flip else (lambda q: q)
        p.quad(o([(x0, 0, z), (A[0][0], 0, z), (A[0][0], TOP, z), (x0, TOP, z)]), "stone"); p.quad(o([(A[-1][0], 0, z), (x1, 0, z), (x1, TOP, z), (A[-1][0], TOP, z)]), "stone")
        for i in range(N): p.quad(o([(A[i][0], A[i][1], z), (A[i + 1][0], A[i + 1][1], z), (A[i + 1][0], TOP, z), (A[i][0], TOP, z)]), "stone")
    for i in range(N):
        p.quad([(A[i][0], A[i][1], DZ1), (A[i][0], A[i][1], DZ0), (A[i + 1][0], A[i + 1][1], DZ0), (A[i + 1][0], A[i + 1][1], DZ1)], "brick")
        z = DZ1 + .012; g = .0
        p.quad([(A[i][0], A[i][1], z), (A[i + 1][0], A[i + 1][1], z), (R[i + 1][0], R[i + 1][1], z), (R[i][0], R[i][1], z)], "brick")
        p.quad([(R[i][0], R[i][1], z), (R[i + 1][0], R[i + 1][1], z), (R[i + 1][0], R[i + 1][1], DZ1), (R[i][0], R[i][1], DZ1)], "brick")
    for x in (x0, x1):
        w = .1; a, b = (x, x + w) if x == x0 else (x - w, x); p.box(a, b, 0, TOP, DZ1, DZ1 + .035, "stone"); p.box(a - .01, b + .01, 0, .09, DZ1, DZ1 + .055, "concrete")
    p.box(x0, x1, TOP - .045, TOP, DZ1, DZ1 + .055, "trim"); p.box(x0, x1, TOP - .075, TOP - .045, DZ1, DZ1 + .03, "trim")
    p.quad([(x0, TOP, DZ1), (x1, TOP, DZ1), (x1, TOP, DZ0), (x0, TOP, DZ0)], "concrete")
    p.box(x0, x1, TOP, TOP + .022, .43, .81, "ballast")
    for k in range(int((x1 - x0) / .075)): p.box(x0 + .02 + k * .075, x0 + .052 + k * .075, TOP + .02, TOP + .032, .47, .77, "bark")
    for z in (.535, .705): p.box(x0, x1, TOP + .03, TOP + .05, z - .007, z + .007, "rail")
    for z in (DZ1 + .035, DZ0 + .02):
        for k in range(int((x1 - x0) / .107) + 1): p.box(x0 + k * .107, x0 + k * .107 + .007, TOP, TOP + .1, z, z + .007, "frame")
        for y in (.05, .095): p.box(x0, x1, TOP + y, TOP + y + .006, z, z + .007, "frame", bottom=True)
    p.build()

# Signal gantries: Bronze, Silver, Gold
for i, (x, m) in enumerate(((-2.95, "bronze"), (-.85, "silver"), (2.15, "gold"))):
    p = Part(f"g{i}"); y0, y1 = TOP, 1.62
    for z in (.34, .9):
        for sx in (-.06, .06): p.box(x + sx - .012, x + sx + .012, y0, y1, z - .012, z + .012, m)
        for k in range(6): h = (y1 - y0) / 6; p.beam((x - .06, y0 + k * h, z), (x + .06, y0 + (k + 1) * h, z), .01, m)
    for y in (y1, y1 + .14):
        for sx in (-.06, .06): p.box(x + sx - .012, x + sx + .012, y - .012, y + .012, .3, .94, m, bottom=True)
    p.box(x - .4, x + .4, y1 + .0, y1 + .25, .955, .985, m, bottom=True); p.box(x - .42, x + .42, y1 - .015, y1, .945, .995, "frame", bottom=True); p.box(x - .42, x + .42, y1 + .25, y1 + .265, .945, .995, "frame")
    for sx in (-.2, .2): p.beam((x + sx, y1 + .26, .97), (x + sx, y1 + .3, 1.06), .008, "frame"); p.box(x + sx - .03, x + sx + .03, y1 + .29, y1 + .303, 1.04, 1.08, "frame", bottom=True)
    p.build()

# Crane that lifts the rejected container off the line, and the fenced yard it lands in
p = Part("crane"); cx = .78
for z in (1.18, 2.5):
    for sx in (-.42, .42): p.beam((cx + sx, 0, z), (cx + sx * .8, 1.92, z), .035, "yellow"); p.box(cx + sx - .05, cx + sx + .05, 0, .03, z - .05, z + .05, "concrete")
    p.beam((cx - .34, 1.92, z), (cx + .34, 1.92, z), .035, "yellow"); p.beam((cx - .4, .5, z), (cx + .37, 1.2, z), .014, "yellow"); p.beam((cx + .4, .5, z), (cx - .37, 1.2, z), .014, "yellow")
for sx in (-.1, .1):
    for y in (1.92, 2.06): p.beam((cx + sx, y, .45), (cx + sx, y, 2.6), .022, "yellow")
    for k in range(14): z = .5 + k * .15; p.beam((cx + sx, 1.92 if k % 2 else 2.06, z), (cx + sx, 2.06 if k % 2 else 1.92, z + .15), .01, "yellow")
p.build()
p = Part("yard"); X0, X1, Z0, Z1 = .34, 1.22, 1.66, 2.4
p.box(X0, X1, 0, .014, Z0, Z1, "concrete")
for a, b in (((X0, Z1), (X1, Z1)), ((X0, Z0), (X0, Z1)), ((X1, Z0), (X1, Z1))):
    n = round((abs(b[0] - a[0]) + abs(b[1] - a[1])) / .11)
    for k in range(n + 1): x, z = a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n; p.box(x - .005, x + .005, 0, .17, z - .005, z + .005, "steel")
    for y in (.06, .11, .165): p.beam((a[0], y, a[1]), (b[0], y, b[1]), .007, "steel")
p.build()

# Containers and their flat wagon, modelled at the origin and placed by the page
p = Part("container"); container(p, 0, 0, 0, "paint"); p.build()
p = Part("wagon"); p.box(-.24, .24, .032, .05, -.085, .085, "frame", bottom=True)
for x in (-.17, -.11, .11, .17):
    for z in (-.085, .075):
        for i in range(10):
            a, b = i / 10 * math.tau, (i + 1) / 10 * math.tau; q = .021
            p.quad([(x, q, z + .01), (x + q * math.cos(a), q + q * math.sin(a), z + .01), (x + q * math.cos(b), q + q * math.sin(b), z + .01)], "steel")
            p.quad([(x + q * math.cos(a), q + q * math.sin(a), z + .01), (x + q * math.cos(a), q + q * math.sin(a), z), (x + q * math.cos(b), q + q * math.sin(b), z), (x + q * math.cos(b), q + q * math.sin(b), z + .01)], "steel")
p.build()

# Street life
for side, xs in (("propsL", (-4.0, -3.1, -2.15, -1.2, -.35)), ("propsR", (.2, 1.6, 2.5, 3.3, 4.05))):
    p = Part(side)
    for x in xs: tree(p, x + .1, 1.31, random.uniform(.3, .42))
    for x in xs:
        X = x - .28
        if abs(X) > 4.25 or abs(X) < .06: continue
        p.beam((X, .02, 1.3), (X, .5, 1.3), .012, "frame"); p.beam((X, .5, 1.3), (X, .52, 1.18), .009, "frame"); p.box(X - .014, X + .014, .51, .525, 1.13, 1.19, "frame", bottom=True)
    cars = ((-3.7, 1.17, "red", 0), (-2.5, 1.0, "white", 1), (-1.5, 1.17, "blue", 0), (-.6, 1.0, "yellow", 1)) if side == "propsL" else ((1.75, 1.17, "white", 0), (2.75, 1.0, "red", 1), (3.6, 1.17, "green", 0))
    for x, z, m, l in cars: car(p, x, z, m, l)
    p.build(smooth=("leaf", "leaf2"))

# ---- Port: dataset onboarding and backfills ----
first = set(o.name for o in scene.objects)
p = Part("p_ground"); p.box(-4.3, 4.3, 0, .012, -2.75, .3, "concrete"); p.box(.2, 4.3, 0, .012, .3, 1.36, "concrete")
p.box(-4.3, .2, .012, .05, .24, .3, "stone"); p.box(.14, .2, .012, .05, .3, 1.36, "stone")
p.quad([(-4.3, .014, .14), (4.3, .014, .14), (4.3, .014, -.44), (-4.3, .014, -.44)], "asphalt")
for k in range(36):
    x = -4.2 + k * .24
    if x < 4.18: p.quad([(x, .0155, -.144), (x + .11, .0155, -.144), (x + .11, .0155, -.157), (x, .0155, -.157)], "white")
for k in range(9): p.cyl(-4 + k * .5, .27, .05, .085, .018, .024, "frame", 8)
random.seed(3); NX, NZ = 64, 15; H = [[.006 + random.uniform(0, .022) for _ in range(NX + 1)] for _ in range(NZ + 1)]
X = lambda i: -4.3 + 4.5 * i / NX
Z = lambda j: .3 + 1.06 * j / NZ
for j in range(NZ):
    for i in range(NX): p.quad([(X(i), H[j + 1][i], Z(j + 1)), (X(i + 1), H[j + 1][i + 1], Z(j + 1)), (X(i + 1), H[j][i + 1], Z(j)), (X(i), H[j][i], Z(j))], "water")
p.build(smooth=("water",))

p = Part("p_ship"); zc, hb = .85, .34
def ring(y, grow): # hull outline, stern left and bow right
    b = hb * grow; bow = -.3 + (.16 if y > .2 else 0) + (y - .1) * .3
    return [(-4.02, zc + b * .8), (-3.9, zc + b), (-1.0, zc + b), (-.62, zc + b * .62), (bow, zc), (-.62, zc - b * .62), (-1.0, zc - b), (-3.9, zc - b), (-4.02, zc - b * .8)]
levels = [(0, .9, "red"), (.075, .97, "red"), (.075, .97, "blue"), (.33, 1, "blue")]
for (y0, g0, m), (y1, g1, _) in ((levels[0], levels[1]), (levels[2], levels[3])):
    A, B = ring(y0, g0), ring(y1, g1)
    for i in range(len(A)): j = (i + 1) % len(A); p.quad([(A[i][0], y0, A[i][1]), (A[j][0], y0, A[j][1]), (B[j][0], y1, B[j][1]), (B[i][0], y1, B[i][1])], m)
p.quad([(x, .3, z) for x, z in ring(.3, .97)], "steel")
R = ring(.33, 1)
for i in range(len(R)): j = (i + 1) % len(R); p.beam((R[i][0], .335, R[i][1]), (R[j][0], .335, R[j][1]), .016, "white")
p.box(-3.86, -3.42, .3, .84, .6, 1.1, "white"); p.box(-3.84, -3.38, .84, .98, .52, 1.18, "white"); p.box(-3.72, -3.55, .98, 1.16, .77, .93, "orange"); p.beam((-3.45, .98, .85), (-3.45, 1.24, .85), .014, "steel")
for f in range(4):
    v = .36 + f * .12
    for k in range(5): x = -3.82 + k * .078; p.quad([(x, v, 1.102), (x + .045, v, 1.102), (x + .045, v + .06, 1.102), (x, v + .06, 1.102)], "glass" if f < 3 else "lit")
p.quad([(-3.8, .88, 1.182), (-3.42, .88, 1.182), (-3.42, .95, 1.182), (-3.8, .95, 1.182)], "glass"); p.quad([(-3.378, .88, 1.14), (-3.378, .88, .56), (-3.378, .95, .56), (-3.378, .95, 1.14)], "glass")
for bay in range(5):
    x = -2.75 + bay * .45
    for r, z in enumerate((.65, .85, 1.05)):
        container(p, x, .3, z, random.choice(("stone", "white", "shedred", "steel")) if r != 1 else "steel", .04)
        if r == 0 or (r == 2 and bay == 0): container(p, x, .49, z, random.choice(("white", "shedred", "steel", "orange")), .04)
p.build()

# Quay crane and yard crane, centred on x = 0 and moved by the page
p = Part("p_quay")
for x in (-.29, .29):
    for z in (-.55, .2): p.box(x - .025, x + .025, .06, 1.35, z - .025, z + .025, "orange"); p.box(x - .07, x + .07, 0, .06, z - .03, z + .03, "frame")
    p.beam((x, .62, -.55), (x, .62, .2), .035, "orange"); p.beam((x, .62, -.55), (x, 1.33, .2), .02, "orange"); p.beam((x * .5, 1.37, -.75), (x * .5, 1.37, 1.3), .045, "orange")
    p.beam((x, 1.35, .2), (x * .4, 1.95, .1), .03, "orange"); p.beam((x, 1.35, -.55), (x * .4, 1.95, .1), .022, "orange"); p.beam((x * .4, 1.95, .1), (x * .5, 1.39, 1.2), .012, "frame"); p.beam((x * .4, 1.95, .1), (x * .5, 1.39, .7), .012, "frame")
for z in (-.55, .2): p.beam((-.29, 1.33, z), (.29, 1.33, z), .04, "orange")
for z in (-.73, .45, .85, 1.28): p.beam((-.145, 1.37, z), (.145, 1.37, z), .025, "orange")
p.box(-.13, .13, 1.4, 1.54, -.72, -.4, "white"); p.beam((-.12, 1.95, .1), (.12, 1.95, .1), .03, "orange"); p.build()
p = Part("p_yardcrane")
for z in (-.52, 1.25):
    for x in (-.27, .27): p.box(x - .022, x + .022, .07, .98, z - .022, z + .022, "yellow"); p.box(x - .05, x + .05, 0, .07, z - .025, z + .025, "frame")
    p.box(-.3, .3, .07, .11, z - .022, z + .022, "yellow"); p.beam((-.27, .12, z), (.27, .95, z), .016, "yellow")
for x in (-.13, .13): p.box(x - .025, x + .025, .98, 1.05, -.56, 1.29, "yellow", bottom=True)
for z in (-.52, 1.25): p.box(-.29, .29, .94, .98, z - .022, z + .022, "yellow", bottom=True)
p.build()
p = Part("p_truck"); p.box(-.24, .17, .04, .062, -.06, .06, "frame", bottom=True); p.box(.2, .33, .04, .19, -.065, .065, "white", bottom=True)
p.quad([(.331, .115, .055), (.331, .115, -.055), (.331, .17, -.055), (.331, .17, .055)], "glass"); p.quad([(.235, .115, .066), (.31, .115, .066), (.31, .17, .066), (.235, .17, .066)], "glass"); p.box(.17, .2, .04, .07, -.05, .05, "frame")
for x in (-.19, -.13, .1, .28):
    for z in (-.075, .055): disc(p, x, .028, z, z + .02, .028, "frame", 10)
p.build()
portal("p_check", .35, -.16, .22, .6, "orange"); portal("p_deploy", 1.2, -.16, .22, .6, "teal")
p = Part("p_yard"); GAPS = {(0, 2), (1, 3), (3, 3), (4, 2)} # filled by the page: see SLOTS in src/book/portScene.ts
for bay in range(5):
    for row in range(4):
        container(p, 1.95 + bay * .45, .014, .4 + row * .21, "teal", .04)
        if (bay, row) not in GAPS: container(p, 1.95 + bay * .45, .204, .4 + row * .21, "teal", .04)
p.build()
random.seed(11)
block("p_b0", -3.45, .95, 4, "brick", z0=-1.75, z1=-.85, bands=(1,), awning=None); block("p_b1", -2.35, .9, 3, "darkbrick", z0=-1.75, z1=-.9, bands=(1,), tank=True)
shed("p_s0", -.95, 1.5, -1.95, -.85, .62, "shedgreen"); shed("p_s1", .85, 1.5, -1.95, -.85, .62, "shedred")
block("p_b2", 3.65, .95, 4, "concrete", z0=-1.75, z1=-.85, bay=.2, win=(.14, .17), cornice=.03, panes=3, trim="white")
p = Part("p_silos")
for i in range(3):
    for z in (-1.7, -1.22):
        x = 2.05 + i * .46; p.cyl(x, z, 0, 1.25, .21, .21, "concrete", 22, False); p.cyl(x, z, 1.25, 1.36, .22, .04, "shedroof", 22)
        for y in (.35, .7, 1.05): p.cyl(x, z, y, y + .02, .214, .214, "steel", 22, False)
p.beam((2.0, 1.4, -1.46), (3.05, 1.4, -1.46), .05, "steel"); p.build(smooth=("concrete",))
tower("p_t0", -1.8, .8, 8, -2.7, -2.05, "glass", spandrel="steel"); tower("p_t1", 1.75, .8, 9, -2.7, -2.05); shed("p_s2", -.2, 1.5, -2.7, -2.1, 1.0, "steel", 3)
p = Part("p_light"); lx, lz = -4.05, -.35
p.cyl(lx, lz, 0, .1, .2, .19, "stone", 20)
for i in range(6): a = lambda t: .135 - .055 * t / 6; p.cyl(lx, lz, .1 + i * .21, .31 + i * .21, a(i), a(i + 1), "red" if i % 2 else "white", 20, i == 5)
p.cyl(lx, lz, 1.36, 1.385, .12, .12, "frame", 20); p.cyl(lx, lz, 1.385, 1.52, .055, .055, "lit", 14); p.cyl(lx, lz, 1.52, 1.62, .085, .006, "red", 20); p.build(smooth=("white", "red"))
port = [o for o in scene.objects if o.name not in first]

# ---- Campus: privileged access and access reviews ----
first = set(o.name for o in scene.objects); random.seed(5)
RZ = .95 # middle of the road
p = Part("s_ground"); p.box(-4.3, 4.3, 0, .012, -2.75, 1.36, "concrete")
p.quad([(-4.3, .014, RZ + .24), (4.3, .014, RZ + .24), (4.3, .014, RZ - .24), (-4.3, .014, RZ - .24)], "asphalt")
for x0, x1 in ((-4.15, -2.45), (-1.7, -.2), (.35, 2.15)): p.box(x0, x1, .012, .024, .05, .55, "grass")
for k in range(36):
    x = -4.2 + k * .24
    if x < 4.18: p.quad([(x, .0155, RZ + .2), (x + .11, .0155, RZ + .2), (x + .11, .0155, RZ + .188), (x, .0155, RZ + .188)], "white")
for x in (-2.02, .18):
    for k in range(5): z = RZ - .19 + k * .09; p.quad([(x - .16, .016, z + .05), (x - .1, .016, z + .05), (x - .1, .016, z), (x - .16, .016, z)], "white")
p.build()
p = Part("s_fence")
for x0, x1 in ((-3.9, -2.25), (-1.72, -.05), (.48, 2.2)):
    n = round((x1 - x0) / .09)
    for k in range(n + 1): x = x0 + (x1 - x0) * k / n; p.box(x - .005, x + .005, .012, .24, .6, .61, "frame")
    for y in (.06, .2): p.box(x0, x1, y, y + .01, .598, .612, "frame", bottom=True)
p.build()
for i, x in enumerate((-2.0, .2)):
    p = Part(f"s_booth{i}"); p.box(x - .13, x + .13, 0, .1, .42, .64, "brick"); p.box(x - .12, x + .12, .1, .24, .43, .63, "glass"); p.box(x - .16, x + .16, .24, .265, .39, .67, "white", bottom=True)
    for a in (-.125, .115):
        for z in (.425, .625): p.box(x + a, x + a + .01, .1, .24, z, z + .01, "frame")
    p.box(x + .14, x + .2, 0, .17, .655, .715, "yellow"); p.build()
p = Part("s_arm")
for k in range(6): p.box(-.012, .012, -.012, .012, k * .085, (k + 1) * .085, "white" if k % 2 else "red", bottom=True)
p.build()
portal("s_justify", -1.62, .64, 1.27, .56, "blue", .42, .25); portal("s_approve", .58, .64, 1.27, .56, "green", .42, .25)
p = Part("s_car"); car(p, 0, RZ - RZ, "paint", 0); p.build()
for i, x in enumerate((-4.1, 4.1)):
    p = Part(f"s_tunnel{i}"); a, b = x - .2, x + .2
    p.box(a, b, 0, .28, RZ + .1, RZ + .3, "brick"); p.box(a, b, 0, .28, RZ - .3, RZ - .1, "brick"); p.box(a, b, .19, .3, RZ - .3, RZ + .3, "brick", bottom=True); p.box(a - .02, b + .02, .3, .33, RZ - .33, RZ + .33, "trim", bottom=True); p.build()

# The vault: a plain concrete block with a round steel door. The door is a separate part hinged on its left edge.
p = Part("s_vault"); vx, vz, vr = 3.1, .3, .4; x0, x1 = 2.35, 3.85; H = 1.25
for W, L in walls(p, x0, x1, -.95, vz):
    W.rect(0, L, 0, H, "concrete"); W.slab(-.02, L + .02, 0, .08, 0, .03, "stone"); W.slab(-.03, L + .03, H - .02, H + .06, 0, .04, "trim")
    for k in range(3 if L > 1 else 2): W.slab(0, L, .36 + k * .3, .368 + k * .3, 0, .003, "trim")
p.quad([(x1, 0, -.95), (x0, 0, -.95), (x0, H, -.95), (x1, H, -.95)], "concrete"); roof(p, x0, x1, -.95, vz, H + .05, "concrete", units=3)
disc(p, vx, .54, vz, vz + .012, vr, "lit"); disc(p, vx, .54, vz, vz + .07, vr + .09, "steel", 40, vr + .005)
for k in range(16): a = k / 16 * math.tau; disc(p, vx + (vr + .05) * math.cos(a), .54 + (vr + .05) * math.sin(a), vz + .07, vz + .085, .016, "rail", 8)
for k in range(3): p.box(vx - .34 + k * .04, vx + .34 - k * .04, 0, .034 * (3 - k), vz, vz + .1 + k * .06, "stone")
p.build()
p = Part("s_door"); c = vr
disc(p, c, 0, 0, .06, vr, "steel", 40); disc(p, c, 0, .06, .078, vr * .72, "silver", 40, vr * .6); disc(p, c, 0, .06, .11, .06, "rail", 18)
for k in range(5): a = k / 5 * math.tau + .3; p.beam((c, 0, .11), (c + .17 * math.cos(a), .17 * math.sin(a), .11), .018, "rail")
disc(p, c, 0, .1, .118, .18, "rail", 28, .16)
for k in range(10): a = k / 10 * math.tau; disc(p, c + vr * .86 * math.cos(a), vr * .86 * math.sin(a), .06, .075, .022, "rail", 8)
p.quad([(c + vr * math.cos(-k / 40 * math.tau), vr * math.sin(-k / 40 * math.tau), 0) for k in range(40)], "steel"); p.build()

# Records hall with a colonnade
p = Part("s_hall"); x0, x1, z0, z1 = .45, 1.95, -1.2, -.25
for k in range(4): p.box(x0 - .16 + k * .035, x1 + .16 - k * .035, k * .03, (k + 1) * .03, z0, z1 + .3 - k * .045, "stone")
for W, L in walls(p, x0, x1, z0, z1, .12):
    n = max(3, round(L / .3)); s = L / n
    for i in range(n): W.window(i * s, (i + 1) * s, 0, .8, "plaster", .13, .42, sill=.35, lit=.3)
p.quad([(x1, 0, z0), (x0, 0, z0), (x0, .92, z0), (x1, .92, z0)], "plaster")
for i in range(7): x = x0 + .04 + (x1 - x0 - .08) * i / 6; p.box(x - .055, x + .055, .12, .15, z1 + .05, z1 + .16, "trim"); p.cyl(x, z1 + .105, .15, .85, .042, .035, "trim", 14, False); p.box(x - .055, x + .055, .85, .88, z1 + .05, z1 + .16, "trim", bottom=True)
p.box(x0 - .05, x1 + .05, .88, 1.0, z0 - .03, z1 + .19, "trim", bottom=True); m = (x0 + x1) / 2; o = z1 + .22
p.quad([(x0 - .07, 1.0, z1 + .17), (x1 + .07, 1.0, z1 + .17), (m, 1.3, z1 + .17)], "plaster")
for a, f in ((x0 - .1, 0), (x1 + .1, 1)):
    q = [(a, 1.0, o), (m, 1.33, o), (m, 1.33, z0 - .05), (a, 1.0, z0 - .05)]; p.quad(q[::-1] if f else q, "roof"); p.beam((a, .995, o - .01), (m, 1.325, o - .01), .035, "trim")
p.build()
block("s_b0", -3.6, .95, 5, "concrete", z0=-1.05, z1=-.15, bay=.2, win=(.14, .19), cornice=.03, panes=3, trim="white", balcony=True)
block("s_b1", -2.55, .9, 4, "brick", z0=-1.05, z1=-.15, bands=(1,), awning="green"); tower("s_hq", -.85, 1.75, 9, -1.25, -.15)
tower("s_t0", -3.0, .9, 9, -2.5, -1.7, "glass", spandrel="steel"); block("s_b2", 1.1, .95, 8, "darkbrick", z0=-2.4, z1=-1.6, bands=(1, 7), tank=True); tower("s_t1", 2.4, .85, 11, -2.5, -1.75, "glass", spandrel="concrete"); block("s_b3", 3.6, .9, 6, "stone", z0=-2.3, z1=-1.45, bands=(1, 5), win=(.08, .19))
p = Part("s_trees")
for x in (-3.9, -3.3, -2.7, -1.45, -.5, .6, 1.25, 1.9): tree(p, x, .3, random.uniform(.26, .36))
for x in (-3.2, -.9, 1.5): p.beam((x, .02, 1.3), (x, .5, 1.3), .012, "frame"); p.beam((x, .5, 1.3), (x, .52, 1.18), .009, "frame"); p.box(x - .014, x + .014, .51, .525, 1.13, 1.19, "frame", bottom=True)
p.build(smooth=("leaf", "leaf2"))
p = Part("s_shelf"); x0, x1, z0, z1 = .3, 1.3, 1.78, 2.1
for y in (.03, .26, .49): p.box(x0, x1, y, y + .014, z0, z1, "steel", bottom=True)
for x in (x0, x1 - .02):
    for z in (z0, z1 - .02): p.box(x, x + .02, 0, .52, z, z + .02, "frame")
p.build()
p = Part("s_file"); p.box(-.1, .1, 0, .15, -.12, .12, "card"); p.box(-.105, .105, .12, .16, -.125, .125, "card"); p.quad([(-.05, .035, .1215), (.05, .035, .1215), (.05, .09, .1215), (-.05, .09, .1215)], "white"); p.build()
campus = [o for o in scene.objects if o.name not in first]

movable = ["container", "wagon", "p_quay", "p_yardcrane", "p_truck", "s_arm", "s_car", "s_door", "s_file"]
loose = set(movable) | {o.name for o in port + campus}
finish([[o for o in scene.objects if o.name not in loose], port, campus], movable)
