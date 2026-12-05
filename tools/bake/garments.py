"""Garment baking. Every garment is an offset surface of the body SDF (plus optional 'tent' volumes for loose cloth)."""
import sys, os, time, numpy as np, cv2, math
from core import *
from preview import *

OUT = os.environ.get("VOID_BAKE_OUT", "/tmp/bake")
t0 = time.time()
def tick(m): print(f"[{time.time()-t0:5.1f}s] {m}", flush=True)
SDB = np.load(f"{OUT}/sd_body.npy"); SDT = np.load(f"{OUT}/sd_torso.npy"); SDA = np.load(f"{OUT}/sd_arms.npy")
SDL = np.load(f"{OUT}/sd_legs.npy"); SDH = np.load(f"{OUT}/sd_head.npy")
BODY = np.load(f"{OUT}/body_mesh.npz")
tick("loaded fields")

def tent(rx, rz, Xa, Za):
    rho = np.sqrt((Xa / rx) ** 2 + (Za / rz) ** 2)
    return ((rho - 1) * np.minimum(rx, rz) * 0.9).astype(np.float32)

def shell(F, cell=0.02):
    m = extract(F, cell=cell)
    return orient(m, F)

def th_of(c): return np.arctan2(c[:, 0], c[:, 2])
def SDT_at(c): return sample(SDT, c)

def finish(name, mesh, F, uv_fn=None, rad=None, sigma=0.03, smooth_edges=6, wfn=None):
    """Smooth open edges, build UVs, normals from the field gradient and skin weights."""
    mesh = smooth_boundary(mesh, smooth_edges)
    if uv_fn is None:
        uv = np.zeros((len(mesh.v), 2), np.float32)
    else:
        mesh, uv = uv_fn(mesh)
    n = vertex_normals(mesh, F)
    W = wfn(mesh.v.astype(np.float64)) if wfn else bone_weights(mesh.v.astype(np.float64), sigma=sigma, rad=rad)
    si, sw = top4(W)
    print(f"   part {name}: {len(mesh.v)} verts / {len(mesh.f)} tris", flush=True)
    return Part(name, mesh, n, uv, si, sw)

def arm_frame(sgn):
    S, E, W, d = arm_pts(sgn)
    return S, W, d, float(np.linalg.norm(W - S))

def along(c, sgn):
    S, W, d, L = arm_frame(sgn)
    return (c - S) @ d

# ───────────────────────── shared: hijab + shoes ─────────────────────────
def build_shared():
    parts = []
    # body (already baked): just reload it
    from core import Mesh
    bm = Mesh(BODY["v"], BODY["f"]); bn = BODY["n"]; W = BODY["W"]
    si, sw = top4(W)
    parts.append(Part("body", bm, bn, np.zeros((len(bm.v), 2), np.float32), si, sw))
    # hijab: head + neck offset, flared over the shoulders; open oval for the face
    F = smin(SDH - 0.035, SDT - 0.11, 0.05)
    m = shell(F)
    def keep(c):
        x, y, z = c.T
        face = (z > 0) & (y > 2.92) & (((x / 0.108) ** 2 + ((y - 3.14) / 0.2) ** 2) < 1)
        return (y > 2.62) & (y < 3.45) & ~face
    m = m.crop(keep)
    parts.append(finish("hijab", m, F, rad=None))
    tick("hijab")
    # shoes: a thin shell over the feet
    Fs = SDL - 0.007
    m = shell(Fs, cell=0.014)
    m = m.crop(lambda c: (c[:, 1] < 0.17))
    parts.append(finish("shoe", m, Fs))
    tick("shoes")
    return parts

# ───────────────────────── concept gown (chrome) ─────────────────────────
def gown_hem(th): return 0.12 + 0.5 * (0.5 + 0.5 * np.cos(th)) + 0.12 * np.sin(th)

def gown_tent(Xa, Ya, Za):
    th = np.arctan2(Xa, Za)
    s = (1.62 - Ya) / 1.27
    flare = np.power(np.maximum(s, 0), 2.2)
    flute = (np.sin(th * 10 + s * 4) * 0.04 + np.sin(th * 17 - s * 3) * 0.012) * flare
    rH = float(torso_r(1.62))
    R = rH + (0.72 - rH) * flare + flute
    zs = TZ + (1 - TZ) * np.minimum(1, s * 1.2)
    rx = np.where(Ya < 1.62, R + 0.03, 0.01).astype(np.float32)
    rz = np.where(Ya < 1.62, R * zs + 0.03, 0.01).astype(np.float32)
    return tent(rx, rz, Xa, Za)

def build_gown():
    F = smin(SDT - 0.035, gown_tent(X, Y, Z), 0.03)
    m = shell(F)
    m = m.crop(lambda c: (c[:, 1] < 2.56) & (c[:, 1] > gown_hem(th_of(c))))
    return [finish("gown", m, F, rad={0: 0.9, 1: 0.5})]

# ───────────────────────── LOOK 001 — loose open abaya ─────────────────────────
def coat_radii(Xa, Ya, Za):
    y = Ya; th = np.arctan2(Xa, Za)
    t = smooth(0, 1, (2.8 - y) / (2.8 - 1.6))
    Rtop = lerp(0.34, 0.45, t)
    s = np.clip((1.6 - y) / (1.6 - 0.07), 0, 1.1)
    Rlow = 0.45 + (0.8 - 0.45) * np.power(s, 1.3)
    R = np.where(y >= 1.6, Rtop, Rlow)
    rx0 = np.maximum(R, bx(y) + 0.09)
    zf = np.where(y >= 1.6, 0.8, lerp(0.8, 1.0, np.clip((1.6 - y) / 1.5, 0, 1)))
    rz0 = np.maximum(R * zf, bz(y) + 0.09)
    w = smooth(2.6, 2.8, y)
    rx = lerp(rx0, bx(y) + 0.09, w); rz = lerp(rz0, bz(y) + 0.09, w)
    s2 = np.clip((1.6 - y) / 1.53, 0, 1)
    fold = (np.sin(11 * th + s2 * 2) * 0.028 + np.sin(23 * th) * 0.008) * np.power(s2, 1.2)
    return (rx + fold).astype(np.float32), (rz + fold).astype(np.float32)

def coat_f(Xa, Ya, Za):
    rx, rz = coat_radii(Xa, Ya, Za)
    return tent(rx, rz, Xa, Za)

def sleeve_f(Xa, Ya, Za, sgn, r0, r1, back=0.06, fwd=0.02):
    S, W, d, L = arm_frame(sgn)
    return seg_sdf(Xa, Ya, Za, S - back * d, W + fwd * d, r0, r1)

def build_abaya():
    parts = []
    T = coat_f(X, Y, Z)
    slL = sleeve_f(X, Y, Z, 1, 0.15, 0.225); slR = sleeve_f(X, Y, Z, -1, 0.15, 0.225)
    F = smin(smin(T, slL, 0.05), slR, 0.05)
    tick("abaya field")
    m = shell(F)
    def owner_info(c):
        x, y, z = c[:, 0], c[:, 1], c[:, 2]
        fT = coat_f(x, y, z)
        fL = sleeve_f(x, y, z, 1, 0.15, 0.225); fR = sleeve_f(x, y, z, -1, 0.15, 0.225)
        return fT, fL, fR
    c = m.v[m.f].mean(1)
    fT, fL, fR = owner_info(c)
    own = np.argmin(np.stack([fT, fL, fR]), axis=0)  # 0 coat, 1 left sleeve, 2 right sleeve
    th = th_of(c); y = c[:, 1]
    hem = 0.07 + 0.03 * np.sin(9 * th)
    slit = (c[:, 2] > 0) & (np.abs(c[:, 0]) < 0.03 + 0.04 * np.clip((2.1 - y) / 2.0, 0, 1))
    cuffL = (own == 1) & (along(c, 1) > arm_frame(1)[3] + 0.01)
    cuffR = (own == 2) & (along(c, -1) > arm_frame(-1)[3] + 0.01)
    keep = (y < 2.95) & ~cuffL & ~cuffR & ~((own == 0) & ((y < hem) | slit))
    m.f = m.f[keep]; m.compact()
    c = m.v[m.f].mean(1)
    fT, fL, fR = owner_info(c)
    own = np.argmin(np.stack([fT, fL, fR]), axis=0)
    th = th_of(c); y = c[:, 1]
    yb = 2.02 - 0.28 * np.abs(np.cos(th))
    coat_rad = {0: 0.9, 1: 0.6}
    sleeve_rad = {1: 0.3, 3: 0.26, 4: 0.3, 5: 0.26, 6: 0.3}
    sub = lambda sel: Mesh(m.v.copy(), m.f[sel]).compact()
    yoke = sub((own == 0) & (y > yb)); skirt = sub((own == 0) & (y <= yb)); slv = sub(own > 0)
    parts.append(finish("yoke", yoke, F, uv_fn=lambda mm: cyl_uv(mm, ytop=2.8, ybot=1.74), rad={1: 0.4}))
    parts.append(finish("skirt", skirt, F, uv_fn=lambda mm: cyl_uv(mm, ytop=2.0, ybot=0.07), rad=coat_rad))
    def sleeve_uv(mm):
        # u around the arm axis, v along it (one mesh holds both arms: split by side)
        left = mm.v[mm.f].mean(1)[:, 0] > 0
        out_v, out_f, out_uv, base = [], [], [], 0
        for sel, sgn in ((left, 1), (~left, -1)):
            if not sel.any(): continue
            sm = Mesh(mm.v.copy(), mm.f[sel]).compact()
            S, W, d, L = arm_frame(sgn)
            sm2, uv = axis_uv(sm, S, d, L)
            out_v.append(sm2.v); out_f.append(sm2.f + base); out_uv.append(uv); base += len(sm2.v)
        return Mesh(np.vstack(out_v), np.vstack(out_f)), np.vstack(out_uv)
    parts.append(finish("sleeve", slv, F, uv_fn=sleeve_uv, rad=sleeve_rad))
    tick("abaya coat")
    # cream inner layer + slim trousers seen through the slit
    Fi = SDT - 0.035
    mi = shell(Fi).crop(lambda c: (c[:, 1] > 1.5) & (c[:, 1] < 2.82))
    parts.append(finish("inner", mi, Fi))
    Fl = SDL - 0.022
    ml = shell(Fl, cell=0.016).crop(lambda c: (c[:, 1] > 0.16) & (c[:, 1] < 1.62))
    parts.append(finish("innerLegs", ml, Fl, wfn=leg_weights))
    tick("abaya inner")
    return parts


# ───────────────────────── LOOK 002 — cropped shirt + patchwork maxi skirt ─────────────────────────
def zig_sleeve_f(Xa, Ya, Za, sgn):
    """Arm offset whose thickness carries sharp downward spikes on the outer edge."""
    S, W, d, L = arm_frame(sgn)
    P0 = S - 0.0 * d
    t = ((Xa - S[0]) * d[0] + (Ya - S[1]) * d[1] + (Za - S[2]) * d[2]) / L
    px = S[0] + t * L * d[0]; pz = S[2] + t * L * d[2]
    dx = (Xa - px); dz = (Za - pz); dist = np.sqrt(dx * dx + dz * dz + 1e-9)
    out = np.clip(dx * sgn / dist, 0, 1) ** 3
    ramp = np.mod(t * 11.0, 1.0)
    start = smooth(0.12, 0.3, t)
    spike = 0.11 * ramp * start * out
    off = 0.075 + 0.04 * np.clip(t, 0, 1) + spike
    base = seg_sdf(Xa, Ya, Za, S, W + 0.12 * d, LIM["upperArm"]["top"], LIM["foreArm"]["bot"] + 0.01)
    arm = np.minimum(base, 9.0)
    return (SDA_at(Xa, Ya, Za) if False else base) - off

def build_patchwork():
    parts = []
    off_t = 0.07
    sl = lambda Xa, Ya, Za: np.where(Xa > 0, zig_sleeve_f(Xa, Ya, Za, 1), zig_sleeve_f(Xa, Ya, Za, -1))
    Ft = SDT - off_t
    Fsl = sl(X, Y, Z)
    F = smin(Ft, Fsl, 0.04)
    tick("blouse field")
    m = shell(F)
    c = m.v[m.f].mean(1); x, y, z = c.T
    fT = SDT_at(c) - off_t; fS = sl(x, y, z)
    own = (fS < fT).astype(int)
    sg = np.where(x > 0, 1, -1)
    along_ = np.where(x > 0, along(c, 1), along(c, -1))
    Lw = arm_frame(1)[3]
    keep = (y < 2.82) & ~((own == 0) & (y < 1.98)) & ~((own == 1) & (along_ > Lw - 0.01))
    m.f = m.f[keep]; m.compact()
    c = m.v[m.f].mean(1); x, y, z = c.T
    fT = SDT_at(c) - off_t; fS = sl(x, y, z)
    own = (fS < fT).astype(int)
    blouse = Mesh(m.v.copy(), m.f[own == 0]).compact()
    slv = Mesh(m.v.copy(), m.f[own == 1]).compact()
    parts.append(finish("blouse", blouse, F, uv_fn=lambda mm: cyl_uv(mm, ytop=2.8, ybot=1.98), rad={1: 0.4}))
    parts.append(finish("sleeve", slv, F, rad={1: 0.3, 3: 0.2, 4: 0.22, 5: 0.2, 6: 0.22}))
    tick("blouse")
    # high-waisted patchwork maxi skirt
    r0 = float(bx(1.8)) + 0.085
    def skirt_tent(Xa, Ya, Za):
        s = np.clip((1.8 - Ya) / (1.8 - 0.3), 0, 1.05)
        R = np.where(Ya > 1.8, bx(Ya) + 0.085, r0 + (0.66 - r0) * np.power(s, 1.1))
        zs = np.where(Ya > 1.8, TZ + 0.04, lerp(0.92, 1.0, s))
        rz = np.where(Ya > 1.8, bz(Ya) + 0.085, R * zs)
        return tent(R.astype(np.float32), rz.astype(np.float32), Xa, Za)
    Fk = skirt_tent(X, Y, Z)
    m = shell(Fk)
    m = m.crop(lambda c: (c[:, 1] < 2.02) & (c[:, 1] > 0.3 + 0.05 * np.sin(th_of(c))))
    parts.append(finish("skirt", m, Fk, uv_fn=lambda mm: cyl_uv(mm, ytop=2.02, ybot=0.3), rad={0: 0.9, 1: 0.5}))
    tick("skirt")
    return parts

# ───────────────────────── LOOK 003 — fitted wrap tunic + wide-leg trousers ─────────────────────────
def tunic_hem(th):
    return 1.96 - 0.24 * np.power(np.maximum(0, np.cos(th + 0.35)), 12) - 0.22 * np.power(np.maximum(0, -np.cos(th - 0.15)), 12)

def build_tunic():
    parts = []
    off = 0.062
    Ft = SDT - off
    m = shell(Ft)
    m = m.crop(lambda c: (c[:, 1] < 2.72) & (c[:, 1] > tunic_hem(th_of(c))))
    c = m.v[m.f].mean(1); th = th_of(c); y = c[:, 1]
    yy = 2.4 - 0.13 * np.cos(th - 0.5)
    yoke = Mesh(m.v.copy(), m.f[y > yy]).compact(); body = Mesh(m.v.copy(), m.f[y <= yy]).compact()
    parts.append(finish("yoke", yoke, Ft, uv_fn=lambda mm: cyl_uv(mm, ytop=2.72, ybot=2.2), rad={1: 0.4}))
    parts.append(finish("tunic", body, Ft, uv_fn=lambda mm: cyl_uv(mm, ytop=2.7, ybot=1.72), rad={1: 0.4}))
    tick("tunic body")
    # sleeves: puffed print upper sleeve + flared pointed cream bell, per side
    puff_meshes, bell_meshes = [], []
    Fp_all = None
    for sgn in (1, -1):
        S, W, d, L = arm_frame(sgn)
        def puff_f(Xa, Ya, Za, sgn=sgn):
            S_, W_, d_, L_ = arm_frame(sgn)
            t = ((Xa - S_[0]) * d_[0] + (Ya - S_[1]) * d_[1] + (Za - S_[2]) * d_[2]) / 0.5
            m_ = 0.05 + 0.06 * np.sin(np.pi * np.power(np.clip(t, 0, 1), 0.8)) * (1 - 0.35 * np.clip(t, 0, 1))
            return seg_sdf(Xa, Ya, Za, S_, W_, LIM["upperArm"]["top"], LIM["foreArm"]["bot"]) - m_
        Fp = puff_f(X, Y, Z)
        mp = shell(Fp)
        c = mp.v[mp.f].mean(1)
        s_ = along(c, sgn)
        phi = np.arctan2(c[:, 0] - (S[0] + s_ * d[0]), c[:, 2])
        Lp = 0.46 + 0.14 * np.power(np.maximum(0, np.cos(phi - 0.6 * sgn)), 4)
        mp.f = mp.f[(s_ > -0.07) & (s_ < Lp) & (np.abs(c[:, 0]) > 0.17)]
        puff_meshes.append((mp.compact(), Fp, sgn))
        def bell_f(Xa, Ya, Za, sgn=sgn):
            S_, W_, d_, L_ = arm_frame(sgn)
            t = np.clip((((Xa - S_[0]) * d_[0] + (Ya - S_[1]) * d_[1] + (Za - S_[2]) * d_[2]) - 0.3) / 0.66, 0, 1)
            m_ = 0.05 + 0.15 * np.power(t, 1.15)
            return seg_sdf(Xa, Ya, Za, S_, W_ + 0.2 * d_, LIM["upperArm"]["top"], LIM["foreArm"]["bot"]) - m_
        Fb = bell_f(X, Y, Z)
        mb = shell(Fb)
        c = mb.v[mb.f].mean(1)
        s_ = along(c, sgn)
        phi = np.arctan2(c[:, 0] - (S[0] + s_ * d[0]), c[:, 2])
        Lb = 0.92 + 0.17 * np.power(np.maximum(0, np.cos(phi - 2.2 * sgn)), 3)
        mb.f = mb.f[(s_ > 0.3) & (s_ < Lb)]
        bell_meshes.append((mb.compact(), Fb, sgn))
        tick(f"tunic sleeves {sgn}")
    def merge(lst, name, rad):
        vs, fs, uvs, ns, base = [], [], [], [], 0
        for mm, F_, sgn in lst:
            S, W, d, L = arm_frame(sgn)
            mm = smooth_boundary(mm, 6)
            m2, uv = axis_uv(mm, S, d, L)
            vs.append(m2.v); fs.append(m2.f + base); uvs.append(uv); ns.append(vertex_normals(m2, F_)); base += len(m2.v)
        mesh = Mesh(np.vstack(vs), np.vstack(fs))
        W_ = bone_weights(mesh.v.astype(np.float64), sigma=0.03, rad=rad)
        si, sw = top4(W_)
        print(f"   part {name}: {len(mesh.v)} verts / {len(mesh.f)} tris", flush=True)
        return Part(name, mesh, np.vstack(ns), np.vstack(uvs), si, sw)
    parts.append(merge(puff_meshes, "puff", {1: 0.3, 3: 0.2, 4: 0.22, 5: 0.2, 6: 0.22}))
    parts.append(merge(bell_meshes, "bell", {1: 0.3, 3: 0.3, 4: 0.34, 5: 0.3, 6: 0.34}))
    # trousers: waist-to-hem single surface (hips + two wide legs, smoothly merged)
    def legs_wide(Xa, Ya, Za):
        a = seg_sdf(Xa, Ya, Za, (LEG_X, 1.6, 0), (LEG_X, 0.19, 0), 0.17, 0.285)
        b = seg_sdf(Xa, Ya, Za, (-LEG_X, 1.6, 0), (-LEG_X, 0.19, 0), 0.17, 0.285)
        return np.minimum(a, b)
    Fh = smin(SDT - 0.045, legs_wide(X, Y, Z), 0.05)
    mt = shell(Fh)
    mt = mt.crop(lambda c: (c[:, 1] < 2.06) & (c[:, 1] > 0.19))
    c = mt.v[mt.f].mean(1)
    top = Mesh(mt.v.copy(), mt.f[c[:, 1] > 1.3]).compact()
    legA = Mesh(mt.v.copy(), mt.f[(c[:, 1] <= 1.3) & (c[:, 0] < 0)]).compact()
    legB = Mesh(mt.v.copy(), mt.f[(c[:, 1] <= 1.3) & (c[:, 0] >= 0)]).compact()
    parts.append(finish("pantsTop", top, Fh, uv_fn=lambda mm: cyl_uv(mm, ytop=2.06, ybot=1.3), wfn=leg_weights))
    for nm, mm, sgn in (("pantsA", legA, -1), ("pantsB", legB, 1)):
        ax = lambda q, sgn=sgn: axis_uv(q, (sgn * LEG_X, 1.3, 0), (0, -1, 0), 1.11)
        parts.append(finish(nm, mm, Fh, uv_fn=ax, wfn=leg_weights))
    tick("tunic trousers")
    return parts

# ───────────────────────── preview ─────────────────────────
def hexbgr(h): h = h.lstrip("#"); return (int(h[4:6], 16), int(h[2:4], 16), int(h[0:2], 16))
TEXDIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "public", "textures")
_tex = {}
def tex(name):
    if name not in _tex: _tex[name] = cv2.imread(os.path.join(TEXDIR, name + ".png"))
    return _tex[name]
# the real fabrics, mirroring src/components/three/fabrics.ts:  part -> flat colour, or (texture, repeatU, repeatV)
FABRIC = {
    "abaya": {"hijab": "#e6d9bd", "yoke": ("print-block", 1, 1), "skirt": ("abaya-skirt", 1, 1), "sleeve": ("print-block", 1, 0.6),
              "inner": "#efe6d0", "innerLegs": "#efe6d0", "shoe": "#e9e1cf"},
    "patchwork": {"hijab": "#d3b48c", "blouse": ("blouse-panels", 1, 1), "sleeve": "#e7d4aa", "skirt": ("skirt-patch", 1, 1), "shoe": "#4b3329"},
    "tunic": {"hijab": "#cfc6b6", "tunic": ("tunic-map", 1, 1), "yoke": ("print-lattice-dark", 3, 1.2), "puff": ("print-lattice-dark", 2, 1.4),
              "bell": "#ece8c6", "pantsTop": ("pants-hip", 1, 1), "pantsA": ("pants-map", 1, 1), "pantsB": ("pants-map-b", 1, 1), "shoe": "#17110f"},
}
BODY_COL = "#e6e5ea"
CHROME = "#c9ccd6"

WALK = {"root_t": (0, -0.03, 0), "hipL": (-0.34, 0, 0), "kneeL": (0.0, 0, 0), "hipR": (0.34, 0, 0), "kneeR": (0.65, 0, 0),
        "armL": (0.3, 0, 0), "armR": (-0.3, 0, 0), "foreL": (-0.5, 0, 0), "foreR": (-0.3, 0, 0), "spine": (0, 0.12, 0.04)}

def preview(path, parts, shared, outfit=None, views=((0.0, "rest"), (math.pi / 2, "rest"), (0.6, "rest"), (0.5, "walk"))):
    S0 = skin_matrices({}); S1 = skin_matrices(WALK)
    imgs = []
    for yaw, pose in views:
        Sm = S0 if pose == "rest" else S1
        items = []
        for p in shared + parts:
            v, n = pose_part(p.mesh.v, p.normals, p.si, p.sw, Sm)
            spec = FABRIC.get(outfit, {}).get(p.name) if outfit else None
            if p.name == "body": col = np.array(hexbgr(BODY_COL), np.float32) if outfit else np.array(hexbgr(CHROME), np.float32)
            elif p.name == "gown": col = np.array(hexbgr(CHROME), np.float32)
            elif isinstance(spec, tuple): col = sample_tex(tex(spec[0]), p.uv, p.mesh.f, spec[1], spec[2])
            elif isinstance(spec, str): col = np.array(hexbgr(spec), np.float32)
            else: col = np.array((180, 180, 180), np.float32)
            items.append((v, p.mesh.f, n, col))
        imgs.append(render(items, yaw=yaw, size=(430, 880)))
    cv2.imwrite(path, np.hstack(imgs))

if __name__ == "__main__":
    which = sys.argv[1]
    shared = build_shared()
    from core import Mesh
    if which == "shared":
        write_asset(f"{OUT}/shared", shared)
        preview(f"{OUT}/prev_shared.png", [], shared)
    else:
        builder = {"gown": build_gown, "abaya": build_abaya, "patchwork": build_patchwork, "tunic": build_tunic}[which]
        parts = builder()
        write_asset(f"{OUT}/{which}", parts)
        sh = [p for p in shared if not (p.name in ("hijab", "shoe") and which == "gown")]
        preview(f"{OUT}/prev_{which}.png", parts, sh, outfit=None if which == "gown" else which)
    tick("done")
