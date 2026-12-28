"""Materials, building blocks and the export shared by build.py and build_more.py. See README.md in this folder.

Coordinates are the ones used in src/book: x right, y up, z towards the reader, page surface at y = 0.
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
    "water": (None, (.02, .13, .2), 1, .1, .2, 0), "orange": (None, (.75, .13, .02), 1, .45, .1, 0), "teal": (None, (.02, .24, .25), 1, .45, .1, 0),
    "shedgreen": (None, (.2, .29, .25), 1, .6, .2, 0), "shedred": (None, (.36, .1, .06), 1, .6, .2, 0), "shedroof": (None, (.42, .44, .45), 1, .5, .4, 0),
    "card": (None, (.5, .3, .14), 1, .9, 0, 0), "grass": (None, (.12, .2, .06), 1, .95, 0, 0),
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


# Containers and their flat wagon, modelled at the origin and placed by the page
def container(p, x, y, z, m, ribs=.022):
    w, h, d = .42, .19, .185
    for W, L in walls(p, x - w / 2, x + w / 2, z - d / 2, z + d / 2, y):
        n = round(L / ribs); s = L / n; a = W.at
        for k in range(n):
            u = k * s; pts = [(u, 0), (u + s * .25, 0), (u + s * .4, -.008), (u + s * .85, -.008), (u + s, 0)]
            for (u0, d0), (u1, d1) in zip(pts, pts[1:]): p.quad([a(u0, .012, d0), a(u1, .012, d1), a(u1, h - .012, d1), a(u0, h - .012, d0)], m)
        for u0, u1, v0, v1 in ((-.004, L + .004, 0, .014), (-.004, L + .004, h - .014, h), (-.004, .01, 0, h), (L - .01, L + .004, 0, h)): W.slab(u0, u1, v0, v1, 0, .003, m)
    a, b, f, k = x - w / 2, x + w / 2, z + d / 2, z - d / 2
    p.quad([(a, y + h, f), (b, y + h, f), (b, y + h, k), (a, y + h, k)], m); p.quad([(b, y, k), (a, y, k), (a, y + h, k), (b, y + h, k)], m)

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

# ---- Shared helpers for the port and the campus ----
def disc(p, x, y, z0, z1, r, m, n=36, r0=0):
    P = lambda i, z, q=r: (x + q * math.cos(i / n * math.tau), y + q * math.sin(i / n * math.tau), z)
    for i in range(n):
        p.quad([P(i, z1), P(i, z0), P(i + 1, z0), P(i + 1, z1)], m)
        if r0: p.quad([P(i, z1, r0), P(i, z1), P(i + 1, z1), P(i + 1, z1, r0)], m); p.quad([P(i + 1, z1, r0), P(i + 1, z0, r0), P(i, z0, r0), P(i, z1, r0)], m)
    if not r0: p.quad([P(i, z1) for i in range(n)], m)

def portal(name, x, z0, z1, h, m, half=.3, tall=.2):
    """A sign gantry over a road that runs along x. The page adds the lettering at height h + .1."""
    p = Part(name)
    for z in (z0, z1):
        p.box(x - .02, x + .02, 0, h, z - .015, z + .015, m); p.box(x - .04, x + .04, 0, .05, z - .035, z + .035, "concrete")
    p.box(x - .02, x + .02, h - .03, h, z0, z1, m, bottom=True); p.box(x - half, x + half, h, h + tall, z1 - .015, z1 + .015, m, bottom=True)
    p.box(x - half - .012, x + half + .012, h + tall, h + tall + .012, z1 - .022, z1 + .022, "frame"); p.box(x - half - .012, x + half + .012, h - .012, h, z1 - .022, z1 + .022, "frame", bottom=True)
    p.build()

def shed(name, x, width, z0, z1, h, m, doors=2):
    p = Part(name); x0, x1 = x - width / 2, x + width / 2; g = h + width * .17
    for W, L in walls(p, x0, x1, z0, z1):
        W.rect(0, L, 0, h, m); W.slab(0, L, 0, .07, 0, .008, "concrete")
        for k in range(int(L / .04) + 1): u = min(L - .012, k * .04); W.slab(u, u + .012, .07, h, 0, .008, m)
    p.quad([(x0, h, z1), (x1, h, z1), (x, g, z1)], m); p.quad([(x1, h, z0), (x0, h, z0), (x, g, z0)], m); p.quad([(x1, 0, z0), (x0, 0, z0), (x0, h, z0), (x1, h, z0)], m)
    o = .05; dy = o * (g - h) / (width / 2)
    for a, b, flip in ((x0 - o, x, 0), (x1 + o, x, 1)):
        q = [(a, h - dy, z1 + o), (b, g + .01, z1 + o), (b, g + .01, z0 - o), (a, h - dy, z0 - o)]; p.quad(q[::-1] if flip else q, "shedroof")
        for k in range(int((z1 - z0) / .1) + 2): z = min(z1 + o, z0 - o + k * .1); p.beam((a, h - dy + .004, z), (b, g + .014, z), .014, "shedroof")
        e = [(a, h - dy - .02, z1 + o), (b, g - .01, z1 + o), (b, g + .01, z1 + o), (a, h - dy, z1 + o)]; p.quad(e[::-1] if flip else e, "trim")
    F = Wall(p, (x0, 0, z1), (1, 0, 0), (0, 0, 1)); s = width / doors
    for i in range(doors):
        u = i * s + s * .2; w = s * .6; t = h * .72; F.slab(u - .02, u + w + .02, 0, t + .025, 0, .016, "frame"); F.rect(u, u + w, .0, t, "white", .018)
        for k in range(1, 9): F.slab(u, u + w, t * k / 9, t * k / 9 + .006, .018, .022, "trim")
        F.slab(u + w / 2 - .05, u + w / 2 + .05, t + .06, t + .1, 0, .012, "lit")
    p.build()


def finish(groups, movable):
    """Bakes soft contact shadows (ambient occlusion) into vertex colours and writes the file.

    The scenes in `groups` stand apart while baking, and so do the parts that the page moves around."""
    objects = [o for o in scene.objects if o.type == "MESH"]
    shift = {o.name: 40 * i for i, group in enumerate(groups) for o in group} | {name: 40 * len(groups) + 10 * i for i, name in enumerate(movable)}
    for o in objects:
        a = o.data.color_attributes.new("AO", "BYTE_COLOR", "CORNER"); o.data.color_attributes.active_color = a
        # Parts modelled around their own middle are lifted off the ground.
        o.location.y = shift[o.name]; o.location.z = 1 if min(v.co.z for v in o.data.vertices) < -.005 else 0
    page = bpy.data.objects.new("page", bpy.data.meshes.new("page")); far = max(shift.values()) + 20
    page.data.from_pydata([(-9, -9, 0), (9, -9, 0), (9, far, 0), (-9, far, 0)], [], [(0, 1, 2, 3)]); scene.collection.objects.link(page)
    scene.render.engine = "CYCLES"; scene.cycles.device = "CPU"; scene.cycles.samples = 24
    world = bpy.data.worlds.new("w"); scene.world = world; world.light_settings.distance = .7
    bpy.ops.object.select_all(action="DESELECT")
    for o in objects: o.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    bpy.ops.object.bake(type="AO", target="VERTEX_COLORS")
    for o in objects:
        for c in o.data.color_attributes["AO"].data:
            v = .32 + .68 * min(1, c.color[0] * 1.08); c.color = (v, v, v, 1)
        o.location = (0, 0, 0)
    bpy.data.objects.remove(page)
    print("TRIANGLES", sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in objects))
    if "--blend" in sys.argv: bpy.ops.wm.save_as_mainfile(filepath=OUT + ".blend")
    bpy.ops.export_scene.gltf(filepath=OUT, export_format="GLB", export_image_format="JPEG", export_jpeg_quality=82, export_vertex_color="ACTIVE", export_all_vertex_colors=False, export_yup=True)
