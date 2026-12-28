"""Builds the realistic city for the pop-up book (public/book/city.glb). See README.md in this folder.

Run with Blender's Python: python build_city.py <texture folder> <output.glb>
Coordinates are the ones used in src/book/scene.ts: x right, y up, z towards the reader, page surface at y = 0.
One unit is roughly ten metres.
"""
import math
import random
import sys

import bpy

TEX, OUT = sys.argv[-2], sys.argv[-1]
random.seed(7)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

# name: (texture or None, tint, texture repeats per unit, roughness, metallic, emission strength)
MATERIALS = {
    "brick": ("red_brick", (1, .86, .8), 1.7, .85, 0, 0), "darkbrick": ("red_brick_03", (.95, .8, .78), 1.9, .85, 0, 0),
    "stone": ("sandstone_blocks_05", (1, .95, .86), 1.5, .85, 0, 0), "plaster": ("plastered_wall", (1.0, .95, .84), .9, .9, 0, 0),
    "concrete": ("concrete_wall_008", (1.0, 1.0, 1.0), .9, .85, 0, 0), "asphalt": ("asphalt_02", (.75, .75, .78), 1.3, .95, 0, 0),
    "trim": (None, (.78, .74, .66), 1, .7, 0, 0), "frame": (None, (.05, .055, .065), 1, .45, .3, 0), "white": (None, (.8, .8, .78), 1, .5, 0, 0),
    "roof": (None, (.17, .17, .18), 1, .95, 0, 0), "steel": (None, (.33, .36, .4), 1, .4, .8, 0), "rail": (None, (.62, .6, .58), 1, .25, 1, 0),
    "glass": (None, (.1, .15, .19), 1, .08, .6, 0), "curtain": (None, (.24, .4, .5), 1, .07, .8, 0), "lit": (None, (1, .72, .38), 1, .4, 0, .85),
    "leaf": (None, (.09, .2, .05), 1, .95, 0, 0), "leaf2": (None, (.15, .26, .07), 1, .95, 0, 0), "bark": (None, (.14, .09, .06), 1, .95, 0, 0),
    "red": (None, (.52, .05, .03), 1, .45, .1, 0), "blue": (None, (.03, .1, .36), 1, .4, .1, 0), "green": (None, (.04, .2, .13), 1, .5, 0, 0), "yellow": (None, (.8, .42, .03), 1, .45, .1, 0),
    "bronze": (None, (.4, .17, .06), 1, .4, .6, 0), "silver": (None, (.6, .63, .68), 1, .35, .7, 0), "gold": (None, (.85, .5, .08), 1, .32, .7, 0),
    "ballast": ("asphalt_02", (1.25, 1.15, 1.05), 2.5, 1, 0, 0), "paint": (None, (1, 1, 1), 1, .5, .15, 0),
}
mats = {}
for name, (tex, tint, _, rough, metal, glow) in MATERIALS.items():
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*tint, 1); b.inputs["Roughness"].default_value = rough; b.inputs["Metallic"].default_value = metal
    if glow: b.inputs["Emission Color"].default_value = (*tint, 1); b.inputs["Emission Strength"].default_value = glow
    if tex:
        col = nt.nodes.new("ShaderNodeTexImage"); col.image = bpy.data.images.load(f"{TEX}/{tex}_col.jpg", check_existing=True)
        nt.links.new(col.outputs[0], b.inputs["Base Color"])
        nor = nt.nodes.new("ShaderNodeTexImage"); nor.image = bpy.data.images.load(f"{TEX}/{tex}_nor.jpg", check_existing=True); nor.image.colorspace_settings.name = "Non-Color"
        nm = nt.nodes.new("ShaderNodeNormalMap"); nt.links.new(nor.outputs[0], nm.inputs["Color"]); nt.links.new(nm.outputs[0], b.inputs["Normal"])
    mats[name] = m


class Part:
    """Collects quads, then becomes one object with one slot per material."""
    def __init__(self, name): self.name, self.v, self.f, self.m, self.uv = name, [], [], [], []

    def quad(self, pts, mat, flat=False):
        i = len(self.v); self.v += [(x, -z, y) for x, y, z in pts]; self.f.append(tuple(range(i, i + len(pts)))); self.m.append(mat)
        a, b, c = pts[0], pts[1], pts[2]
        u = [b[k] - a[k] for k in range(3)]; w = [c[k] - a[k] for k in range(3)]
        n = [abs(u[1] * w[2] - u[2] * w[1]), abs(u[2] * w[0] - u[0] * w[2]), abs(u[0] * w[1] - u[1] * w[0])]
        s = MATERIALS[mat][2]; ax = n.index(max(n))
        self.uv += [((p[2], p[1]) if ax == 0 else (p[0], p[2]) if ax == 1 else (p[0], p[1])) for p in pts]
        self.uv[-len(pts):] = [(q[0] * s, q[1] * s) for q in self.uv[-len(pts):]]

    def box(self, x0, x1, y0, y1, z0, z1, mat, bottom=False, back=True):
        q = self.quad
        q([(x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)], mat)
        if back: q([(x1, y0, z0), (x0, y0, z0), (x0, y1, z0), (x1, y1, z0)], mat)
        q([(x0, y0, z0), (x0, y0, z1), (x0, y1, z1), (x0, y1, z0)], mat); q([(x1, y0, z1), (x1, y0, z0), (x1, y1, z0), (x1, y1, z1)], mat)
        q([(x0, y1, z1), (x1, y1, z1), (x1, y1, z0), (x0, y1, z0)], mat)
        if bottom: q([(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)], mat)

    def beam(self, a, b, t, mat):
        d = [b[k] - a[k] for k in range(3)]; L = math.sqrt(sum(k * k for k in d)); d = [k / L for k in d]
        up = (0, 1, 0) if abs(d[1]) < .9 else (1, 0, 0)
        s = [d[1] * up[2] - d[2] * up[1], d[2] * up[0] - d[0] * up[2], d[0] * up[1] - d[1] * up[0]]; l = math.sqrt(sum(k * k for k in s)); s = [k / l * t / 2 for k in s]
        w = [s[1] * d[2] - s[2] * d[1], s[2] * d[0] - s[0] * d[2], s[0] * d[1] - s[1] * d[0]]
        r = [(1, 1), (-1, 1), (-1, -1), (1, -1)]
        A = [tuple(a[k] + i * s[k] + j * w[k] for k in range(3)) for i, j in r]; B = [tuple(b[k] + i * s[k] + j * w[k] for k in range(3)) for i, j in r]
        for i in range(4): self.quad([A[i], A[(i + 1) % 4], B[(i + 1) % 4], B[i]], mat)

    def cyl(self, x, z, y0, y1, r0, r1, mat, n=10, top=True):
        P = lambda r, y, i: (x + r * math.cos(i / n * math.tau), y, z - r * math.sin(i / n * math.tau))
        for i in range(n): self.quad([P(r0, y0, i), P(r0, y0, i + 1), P(r1, y1, i + 1), P(r1, y1, i)], mat)
        if top: self.quad([P(r1, y1, i) for i in range(n)], mat)

    def build(self, smooth=()):
        me = bpy.data.meshes.new(self.name); me.from_pydata(self.v, [], self.f)
        used = list(dict.fromkeys(self.m))
        for u in used: me.materials.append(mats[u])
        for p, m in zip(me.polygons, self.m): p.material_index = used.index(m); p.use_smooth = m in smooth
        layer = me.uv_layers.new(name="UVMap")
        for i, uv in enumerate(self.uv): layer.data[i].uv = uv
        me.update()
        o = bpy.data.objects.new(self.name, me); scene.collection.objects.link(o); return o


class Wall:
    """A vertical wall: u runs along it, v is up, d is depth outwards."""
    def __init__(self, part, origin, along, out): self.p, self.o, self.a, self.n = part, origin, along, out
    def at(self, u, v, d=0): return tuple(self.o[k] + self.a[k] * u + self.n[k] * d + (v if k == 1 else 0) for k in range(3))
    def rect(self, u0, u1, v0, v1, mat, d=0): self.p.quad([self.at(u0, v0, d), self.at(u1, v0, d), self.at(u1, v1, d), self.at(u0, v1, d)], mat)
    def slab(self, u0, u1, v0, v1, d0, d1, mat):
        a = self.at; q = self.p.quad
        self.rect(u0, u1, v0, v1, mat, d1)
        q([a(u0, v1, d1), a(u1, v1, d1), a(u1, v1, d0), a(u0, v1, d0)], mat); q([a(u0, v0, d0), a(u1, v0, d0), a(u1, v0, d1), a(u0, v0, d1)], mat)
        q([a(u0, v0, d0), a(u0, v0, d1), a(u0, v1, d1), a(u0, v1, d0)], mat); q([a(u1, v0, d1), a(u1, v0, d0), a(u1, v1, d0), a(u1, v1, d1)], mat)
    def window(self, u0, u1, v0, v1, wall, w, h, sill=.3, deep=.035, trim="trim", panes=2, lit=.12, lintel=True):
        a = self.at; q = self.p.quad; c = (u0 + u1) / 2; l, r = c - w / 2, c + w / 2; b = v0 + (v1 - v0 - h) * sill * 1.4; t = b + h
        self.rect(u0, l, v0, v1, wall); self.rect(r, u1, v0, v1, wall); self.rect(l, r, v0, b, wall); self.rect(l, r, t, v1, wall)
        q([a(l, b, 0), a(l, b, -deep), a(l, t, -deep), a(l, t, 0)][::-1], wall); q([a(r, b, 0), a(r, b, -deep), a(r, t, -deep), a(r, t, 0)], wall)
        q([a(l, t, 0), a(l, t, -deep), a(r, t, -deep), a(r, t, 0)][::-1], wall); q([a(l, b, 0), a(l, b, -deep), a(r, b, -deep), a(r, b, 0)], trim)
        self.rect(l, r, b, t, "lit" if random.random() < lit else "glass", -deep)
        f = .011; d = -deep + .008
        for x0, x1, y0, y1 in [(l, l + f, b, t), (r - f, r, b, t), (l, r, b, b + f), (l, r, t - f, t), (l, r, b + h * .58, b + h * .58 + f * .8)] + [(l + (r - l) * i / panes - f * .4, l + (r - l) * i / panes + f * .4, b, t) for i in range(1, panes)]:
            self.rect(x0, x1, y0, y1, "frame", d)
        self.slab(l - .014, r + .014, b - .016, b, 0, .018, trim)
        if lintel: self.slab(l - .014, r + .014, t, t + .024, 0, .008, trim)


def walls(p, x0, x1, z0, z1, y=0):
    """Front, left and right walls. The back is never seen, so it is a plain sheet."""
    return [(Wall(p, (x0, y, z1), (1, 0, 0), (0, 0, 1)), x1 - x0), (Wall(p, (x0, y, z0), (0, 0, 1), (-1, 0, 0)), z1 - z0), (Wall(p, (x1, y, z1), (0, 0, -1), (1, 0, 0)), z1 - z0)]


def roof(p, x0, x1, z0, z1, y, wall, tank=False, units=2):
    p.quad([(x0, y - .05, z1), (x1, y - .05, z1), (x1, y - .05, z0), (x0, y - .05, z0)], "roof")
    t = .03
    for a in [(x0, x1, z1 - t, z1), (x0, x1, z0, z0 + t), (x0, x0 + t, z0, z1), (x1 - t, x1, z0, z1)]: p.box(a[0], a[1], y - .06, y + .035, a[2], a[3], wall, bottom=False)
    for i in range(units):
        w = random.uniform(.09, .14); x = random.uniform(x0 + .08, x1 - .24); z = random.uniform(z0 + .08, z1 - .24)
        p.box(x, x + w, y - .05, y + .05, z, z + w * .8, "white"); p.cyl(x + w / 2, z + w * .4, y + .05, y + .057, w * .3, w * .3, "frame", 10)
    if tank:
        x, z = (x0 + x1) / 2 + .1, (z0 + z1) / 2
        for sx in (-.07, .07):
            for sz in (-.07, .07): p.beam((x + sx, y - .05, z + sz), (x + sx * .8, y + .15, z + sz * .8), .012, "steel")
        p.cyl(x, z, y + .15, y + .33, .1, .1, "bark", 14); p.cyl(x, z, y + .33, y + .41, .112, .004, "roof", 14)


def shopfront(W, L, h, wall, awning):
    n = max(1, round(L / .36)); s = L / n
    for i in range(n):
        u = i * s; W.window(u, u + s, 0, h, wall, s - .075, h - .1, sill=.12, deep=.05, panes=3, lit=.45, trim="frame", lintel=False)
        if awning and i % 3 != 2:
            a = W.at; W.p.quad([a(u + .03, h - .115, .12), a(u + s - .03, h - .115, .12), a(u + s - .03, h - .035, .002), a(u + .03, h - .035, .002)], awning)
            W.p.quad([a(u + .03, h - .14, .12), a(u + s - .03, h - .14, .12), a(u + s - .03, h - .115, .12), a(u + .03, h - .115, .12)], awning)
    W.slab(-.01, L + .01, h - .03, h + .012, 0, .025, "trim")


def block(name, x, width, floors, wall, z0=-.98, z1=-.2, storey=.285, bay=.165, win=(.088, .165), trim="trim", awning=None, tank=False, bands=(), balcony=False, cornice=.05, top=None, panes=2):
    p = Part(name); x0, x1 = x - width / 2, x + width / 2; g = .32; H = g + floors * storey
    for W, L in walls(p, x0, x1, z0, z1):
        shopfront(W, L, g, "stone" if wall != "stone" else "concrete", awning)
        n = max(2, round(L / bay)); s = L / n
        for f in range(floors):
            v = g + f * storey
            for i in range(n):
                W.window(i * s, (i + 1) * s, v, v + storey, wall, win[0], win[1], trim=trim, panes=panes)
                if balcony and L == width and i % 2 == 0:
                    a, b = i * s + .01, (i + 1) * s - .01
                    W.slab(a, b, v + .015, v + .032, 0, .085, "concrete"); W.slab(a, b, v + .105, v + .112, .078, .085, "frame")
                    for k in range(8): W.rect(a + (b - a) * k / 7 - .002, a + (b - a) * k / 7 + .002, v + .03, v + .108, "frame", .082)
            if f in bands: W.slab(-.008, L + .008, v - .012, v + .014, 0, .018, trim)
        W.slab(-cornice * .6, L + cornice * .6, H - .02, H + .02, 0, cornice, trim); W.slab(-cornice * .3, L + cornice * .3, H - .05, H - .02, 0, cornice * .5, trim)
        if cornice > .04:
            for k in range(int(L / .055)): W.slab(.012 + k * .055, .034 + k * .055, H - .055, H - .02, 0, cornice * .85, trim)
    p.quad([(x1, 0, z0), (x0, 0, z0), (x0, H, z0), (x1, H, z0)], wall)
    if top:
        inset, more = top; roof(p, x0, x1, z0, z1, H + .02, wall, units=0); a0, a1, b0, b1 = x0 + inset, x1 - inset, z0 + inset, z1 - inset; T = H + more * storey
        for W, L in walls(p, a0, a1, b0, b1, H - .03):
            n = max(2, round(L / bay)); s = L / n
            for f in range(more):
                for i in range(n): W.window(i * s, (i + 1) * s, f * storey, (f + 1) * storey, wall, win[0], win[1], trim=trim, panes=panes)
            W.slab(-.02, L + .02, more * storey - .02, more * storey + .02, 0, .03, trim)
        roof(p, a0, a1, b0, b1, T, wall, tank=True, units=1)
    else: roof(p, x0, x1, z0, z1, H + .02, wall, tank)
    p.box(x0 - .05, x1 + .05, 0, .022, z0 - .02, z1 + .07, "concrete")
    return p.build()


def tower(name, x, width, floors, z0, z1, glass="curtain", storey=.27, spandrel="frame"):
    p = Part(name); x0, x1 = x - width / 2, x + width / 2; H = .06 + floors * storey
    for W, L in walls(p, x0, x1, z0, z1):
        n = round(L / .13); s = L / n
        for f in range(floors):
            v = .06 + f * storey; W.rect(0, L, v, v + .055, spandrel, .004)
            for i in range(n):
                k = random.random(); W.rect(i * s, (i + 1) * s, v + .055, v + storey, "lit" if k < .035 else "glass" if k < .2 else glass)
        for i in range(n + 1): W.slab(i * s - .005, i * s + .005, 0, H, 0, .016, "steel")
        W.slab(-.01, L + .01, H - .03, H + .06, 0, .02, "steel"); W.slab(0, L, 0, .06, 0, .02, "concrete")
    p.quad([(x1, 0, z0), (x0, 0, z0), (x0, H, z0), (x1, H, z0)], glass)
    roof(p, x0, x1, z0, z1, H + .05, "steel", units=3); p.beam((x, H, (z0 + z1) / 2), (x, H + .5, (z0 + z1) / 2), .014, "steel")
    p.box(x0 - .05, x1 + .05, 0, .022, z0 - .02, z1 + .05, "concrete")
    return p.build()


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
p = Part("container"); w, h, d = .42, .19, .185
def ribs(W, L, H):
    n = round(L / .022); s = L / n; a = W.at
    for k in range(n):
        u = k * s; pts = [(u, 0), (u + s * .25, 0), (u + s * .4, -.008), (u + s * .85, -.008), (u + s, 0)]
        for (u0, d0), (u1, d1) in zip(pts, pts[1:]): p.quad([a(u0, .012, d0), a(u1, .012, d1), a(u1, H - .012, d1), a(u0, H - .012, d0)], "paint")
    W.slab(-.004, L + .004, 0, .014, 0, .003, "paint"); W.slab(-.004, L + .004, H - .014, H, 0, .003, "paint"); W.slab(-.004, .01, 0, H, 0, .003, "paint"); W.slab(L - .01, L + .004, 0, H, 0, .003, "paint")
for W, L in walls(p, -w / 2, w / 2, -d / 2, d / 2): ribs(W, L, h)
p.quad([(-w / 2, h, d / 2), (w / 2, h, d / 2), (w / 2, h, -d / 2), (-w / 2, h, -d / 2)], "paint"); p.quad([(w / 2, 0, -d / 2), (-w / 2, 0, -d / 2), (-w / 2, h, -d / 2), (w / 2, h, -d / 2)], "paint")
p.build()
p = Part("wagon"); p.box(-.24, .24, .032, .05, -.085, .085, "frame", bottom=True)
for x in (-.17, -.11, .11, .17):
    for z in (-.085, .075):
        for i in range(10):
            a, b = i / 10 * math.tau, (i + 1) / 10 * math.tau; q = .021
            p.quad([(x, q, z + .01), (x + q * math.cos(a), q + q * math.sin(a), z + .01), (x + q * math.cos(b), q + q * math.sin(b), z + .01)], "steel")
            p.quad([(x + q * math.cos(a), q + q * math.sin(a), z + .01), (x + q * math.cos(a), q + q * math.sin(a), z), (x + q * math.cos(b), q + q * math.sin(b), z), (x + q * math.cos(b), q + q * math.sin(b), z + .01)], "steel")
p.build()

# Street life
def car(p, x, z, m, left):
    L, W = .3, .125; p.box(x - L / 2, x + L / 2, .03, .075, z - W / 2, z + W / 2, m); s = .02 if left else -.02
    a = [(-.095 + s, .075), (.095 + s, .075), (.065 + s, .118), (-.065 + s, .118)]
    for zz, f in ((z + W / 2 - .008, 0), (z - W / 2 + .008, 1)):
        q = [(x + u, y, zz) for u, y in a]; p.quad(q[::-1] if f else q, "glass")
    f, b = z + W / 2 - .008, z - W / 2 + .008
    p.quad([(x + a[1][0], a[1][1], f), (x + a[1][0], a[1][1], b), (x + a[2][0], a[2][1], b), (x + a[2][0], a[2][1], f)], "glass"); p.quad([(x + a[0][0], a[0][1], b), (x + a[0][0], a[0][1], f), (x + a[3][0], a[3][1], f), (x + a[3][0], a[3][1], b)], "glass")
    p.quad([(x + a[3][0], .118, f), (x + a[2][0], .118, f), (x + a[2][0], .118, b), (x + a[3][0], .118, b)], m)
    for u in (-.095, .095):
        n = 10; q = .027
        for zz in (z + W / 2 + .002,): p.quad([(x + u + q * math.cos(i / n * math.tau), .036 + q * math.sin(i / n * math.tau), zz) for i in range(n)], "frame")

def tree(p, x, z, h):
    p.cyl(x, z, 0, h * .5, .014, .009, "bark", 6, False)
    for k in range(9):
        a = random.uniform(0, math.tau); q = random.uniform(0, .085) * h / .4; r = random.uniform(.055, .085) * h / .4; cx, cy, cz = x + q * math.cos(a), h * random.uniform(.55, .95), z + q * math.sin(a)
        m = random.choice(("leaf", "leaf", "leaf2")); n, k2 = 9, 6
        g = [[(cx + r * (s := 1 + random.uniform(-.22, .22)) * math.sin(j / k2 * math.pi) * math.cos(i / n * math.tau), cy + r * s * math.cos(j / k2 * math.pi), cz - r * s * math.sin(j / k2 * math.pi) * math.sin(i / n * math.tau)) for i in range(n)] for j in range(k2 + 1)]
        for j in range(k2):
            for i in range(n): p.quad([g[j + 1][i], g[j + 1][(i + 1) % n], g[j][(i + 1) % n], g[j][i]], m)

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

# Bake soft contact shadows (ambient occlusion) into vertex colours
objects = [o for o in scene.objects if o.type == "MESH"]
movable = {"container", "wagon"}
for o in objects:
    a = o.data.color_attributes.new("AO", "BYTE_COLOR", "CORNER"); o.data.color_attributes.active_color = a
    if o.name in movable: o.location.y = 50
page = bpy.data.objects.new("page", bpy.data.meshes.new("page")); page.data.from_pydata([(-9, -9, 0), (9, -9, 0), (9, 9, 0), (-9, 9, 0)], [], [(0, 1, 2, 3)]); scene.collection.objects.link(page)
scene.render.engine = "CYCLES"; scene.cycles.device = "CPU"; scene.cycles.samples = 24
world = bpy.data.worlds.new("w"); scene.world = world; world.light_settings.distance = .7
bpy.ops.object.select_all(action="DESELECT")
for o in objects: o.select_set(True)
bpy.context.view_layer.objects.active = objects[0]
bpy.ops.object.bake(type="AO", target="VERTEX_COLORS")
for o in objects:
    for c in o.data.color_attributes["AO"].data:
        v = .32 + .68 * min(1, c.color[0] * 1.08) ; c.color = (v, v, v, 1)
    if o.name in movable: o.location.y = 0
bpy.data.objects.remove(page)
print("TRIANGLES", sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in objects))
if "--blend" in sys.argv: bpy.ops.wm.save_as_mainfile(filepath=OUT + ".blend")
bpy.ops.export_scene.gltf(filepath=OUT, export_format="GLB", export_image_format="JPEG", export_jpeg_quality=82, export_vertex_color="ACTIVE", export_all_vertex_colors=False, export_yup=True)
