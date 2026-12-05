"""
VOID bake toolkit.

The mannequin and every garment live in ONE shared coordinate space (standing pose, feet at y=0, +z = front,
height ~3.4). The body is sculpted as a signed-distance field; garments are surfaces offset from that body, so they
fit by construction. Everything is skinned to one skeleton and exported as binary buffers for three.js.
"""
import json, math, os
import numpy as np
from scipy import ndimage as ndi
from scipy.spatial import cKDTree
from skimage import measure

HERE = os.path.dirname(os.path.abspath(__file__))
SH = json.load(open(os.path.join(HERE, "shape.json")))
H = 0.01  # voxel size
XS = np.arange(-1.0, 1.0 + H / 2, H, dtype=np.float32)
YS = np.arange(-0.06, 3.5, H, dtype=np.float32)
ZS = np.arange(-0.9, 0.9 + H / 2, H, dtype=np.float32)
NX, NY, NZ = len(XS), len(YS), len(ZS)
X = XS[:, None, None]
Y = YS[None, :, None]
Z = ZS[None, None, :]
ORIGIN = np.array([XS[0], YS[0], ZS[0]], dtype=np.float32)

TORSO = np.array(SH["torso"], dtype=np.float64)  # [r, y]
HEAD_P = np.array(SH["head"], dtype=np.float64)
FOOT_P = np.array(SH["foot"], dtype=np.float64)
TZ = SH["TORSO_Z"]
HEAD = SH["HEAD"]
LIM = SH["LIMBS"]


# ───────────────────────── helpers ─────────────────────────
def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def lerp(a, b, t):
    return a + (b - a) * t


def smin(a, b, k):
    h = np.maximum(k - np.abs(a - b), 0) / k
    return np.minimum(a, b) - h * h * k * 0.25


def gauss(y, c, w):
    return np.exp(-(((y - c) / w) ** 2))


def torso_r(y):
    y = np.asarray(y, dtype=np.float64)
    return np.interp(y, TORSO[:, 1], TORSO[:, 0], left=0.0, right=0.0).astype(np.float32)


def torso_depth(y, front):
    base = torso_r(y) * TZ
    if front:
        return base + 0.045 * gauss(y, 2.38, 0.11) - 0.012 * gauss(y, 1.95, 0.15)
    return base + 0.05 * gauss(y, 1.64, 0.13) + 0.02 * gauss(y, 2.48, 0.12)


def bx(y):  # body half-width, clamped so skirts/tops get a sane value outside the torso range
    return np.maximum(0.06, torso_r(np.clip(y, 1.6, 2.9)))


def bz(y):
    return bx(y) * TZ


# ───────────────────────── SDF primitives (approximate signed distance; < 0 inside) ─────────────────────────
def seg_sdf(X, Y, Z, P0, P1, r0, r1, bulge=0.0, tc=0.5, sz=1.0, sx=1.0):
    d = np.subtract(P1, P0).astype(np.float32)
    L2 = float(d @ d)
    t = np.clip(((X - P0[0]) * d[0] + (Y - P0[1]) * d[1] + (Z - P0[2]) * d[2]) / L2, 0, 1)
    dist = np.sqrt(((X - (P0[0] + t * d[0])) / sx) ** 2 + (Y - (P0[1] + t * d[1])) ** 2 + ((Z - (P0[2] + t * d[2])) / sz) ** 2)
    r = r0 + (r1 - r0) * t + bulge * np.exp(-(((t - tc) / 0.28) ** 2))
    return dist - r


def sphere_sdf(X, Y, Z, c, r):
    return np.sqrt((X - c[0]) ** 2 + (Y - c[1]) ** 2 + (Z - c[2]) ** 2) - r


def torso_sdf(X, Y, Z):
    y = Y + 0 * X + 0 * Z
    r = torso_r(y)
    cosf = Z / np.sqrt(X * X + Z * Z + 1e-9)
    w = smooth(-0.35, 0.35, cosf)
    rz = lerp(torso_depth(y, False), torso_depth(y, True), w)
    rho = np.sqrt((X / np.maximum(r, 1e-3)) ** 2 + (Z / np.maximum(rz, 1e-3)) ** 2)
    inside = (y > 1.44) & (y < 2.9)
    return np.where(inside, (rho - 1.0) * np.minimum(r, rz) * 0.9, 0.3).astype(np.float32)


def head_sdf(X, Y, Z):
    ly = Y - HEAD["cy"] + 0 * X + 0 * Z
    r = np.interp(ly, HEAD_P[:, 1], HEAD_P[:, 0], left=0.0, right=0.0).astype(np.float32)
    rho = np.sqrt((X / np.maximum(r, 1e-3)) ** 2 + (Z / (np.maximum(r, 1e-3) * HEAD["zScale"])) ** 2)
    inside = np.abs(ly) < HEAD["ry"] + 0.005
    return np.where(inside, (rho - 1.0) * r * 0.9, 0.3).astype(np.float32)


# ───────────────────────── skeleton (rest pose = relaxed A) ─────────────────────────
ARM_ANGLE = 0.2
SHOULDER_X, SHOULDER_Y = 0.315, 2.62


def arm_pts(sgn):
    S = np.array([sgn * SHOULDER_X, SHOULDER_Y, 0.0])
    d = np.array([sgn * math.sin(ARM_ANGLE), -math.cos(ARM_ANGLE), 0.0])
    E = S + LIM["upperArm"]["len"] * d
    W = E + LIM["foreArm"]["len"] * d
    return S, E, W, d


HIP_Y = 1.55
LEG_X = 0.115
KNEE_Y = HIP_Y - LIM["thigh"]["len"]  # 0.81
ANKLE_Y = KNEE_Y - LIM["shin"]["len"]  # 0.11
FOOT_DIR = np.array([0.0, -math.sin(0.25), math.cos(0.25)])  # points forward and slightly down

BONES = [  # name, parent, rest position (world)
    ("root", -1, (0.0, HIP_Y, 0.0)),
    ("spine", 0, (0.0, HIP_Y, 0.0)),
    ("head", 1, (0.0, 2.8, 0.0)),
    ("armL", 1, tuple(arm_pts(1)[0])),
    ("foreL", 3, tuple(arm_pts(1)[1])),
    ("armR", 1, tuple(arm_pts(-1)[0])),
    ("foreR", 5, tuple(arm_pts(-1)[1])),
    ("hipL", 0, (LEG_X, HIP_Y, 0.0)),
    ("kneeL", 7, (LEG_X, KNEE_Y, 0.0)),
    ("hipR", 0, (-LEG_X, HIP_Y, 0.0)),
    ("kneeR", 9, (-LEG_X, KNEE_Y, 0.0)),
]
NB = len(BONES)
# weighting segments: bone index, p0, p1, "radius" (how far from the axis still counts as 'on' the bone)
SEGS = []


def _build_segs():
    SEGS.clear()
    SEGS.append((0, (0, 1.30, 0), (0, 1.72, 0), 0.30))
    SEGS.append((1, (0, 1.72, 0), (0, 2.72, 0), 0.27))
    SEGS.append((2, (0, 2.80, 0), (0, 3.30, 0), 0.17))
    for sgn, ia, ifo in ((1, 3, 4), (-1, 5, 6)):
        S, E, W, d = arm_pts(sgn)
        SEGS.append((ia, tuple(S), tuple(E), 0.065))
        SEGS.append((ifo, tuple(E), tuple(W + 0.24 * d), 0.05))
    for sgn, ih, ik in ((1, 7, 8), (-1, 9, 10)):
        SEGS.append((ih, (sgn * LEG_X, HIP_Y, 0), (sgn * LEG_X, KNEE_Y, 0), 0.115))
        SEGS.append((ik, (sgn * LEG_X, KNEE_Y, 0), (sgn * LEG_X, ANKLE_Y - 0.02, 0), 0.07))
        SEGS.append((ik, (sgn * LEG_X, ANKLE_Y, 0), tuple(np.array([sgn * LEG_X, ANKLE_Y, 0]) + 0.44 * FOOT_DIR), 0.05))


_build_segs()


def seg_point_dist(P, p0, p1):
    p0 = np.array(p0, dtype=np.float64)
    p1 = np.array(p1, dtype=np.float64)
    d = p1 - p0
    t = np.clip(((P - p0) @ d) / (d @ d), 0, 1)
    c = p0 + t[:, None] * d
    return np.linalg.norm(P - c, axis=1), t


def bone_weights(P, sigma=0.035, allowed=None, rad=None):
    """Distance-to-bone skin weights. P: (N,3). `rad` overrides a bone's reach {bone_index: radius}."""
    W = np.zeros((len(P), NB), dtype=np.float32)
    for bi, p0, p1, r0 in SEGS:
        if allowed is not None and bi not in allowed:
            continue
        rad_i = (rad or {}).get(bi, r0)
        d, _ = seg_point_dist(P, p0, p1)
        w = np.exp(-((np.maximum(d - rad_i, 0) / sigma) ** 2))
        W[:, bi] = np.maximum(W[:, bi], w)
    s = W.sum(1, keepdims=True)
    empty = s[:, 0] < 1e-6
    if empty.any():
        W[empty, 0] = 1.0
        s = W.sum(1, keepdims=True)
    return W / s


def leg_weights(P):
    """Trouser/legging weights. Each side follows its own leg bones (hip above the knee, knee below); the two
    sides cross-fade over the inseam and everything eases into the fixed pelvis ('root') toward the waist,
    so wide legs bend smoothly instead of tearing."""
    N = len(P)
    W = np.zeros((N, NB), dtype=np.float32)
    sl = smooth(-0.07, 0.07, P[:, 0])  # 1 = left leg, 0 = right leg, blended across the middle
    y = P[:, 1]
    tk = smooth(KNEE_Y + 0.14, KNEE_Y - 0.14, y)
    r = smooth(1.45, 2.0, y)
    W[:, 7] = (1 - r) * (1 - tk) * sl
    W[:, 8] = (1 - r) * tk * sl
    W[:, 9] = (1 - r) * (1 - tk) * (1 - sl)
    W[:, 10] = (1 - r) * tk * (1 - sl)
    W[:, 0] = r
    return W


def top4(W):
    idx = np.argsort(-W, axis=1)[:, :4]
    w = np.take_along_axis(W, idx, axis=1)
    w = w / np.maximum(w.sum(1, keepdims=True), 1e-6)
    return idx.astype(np.uint8), w.astype(np.float32)


# ───────────────────────── distance fields ─────────────────────────
def sdf_from_inside(field, smooth_sigma=1.2):
    """Accurate-ish signed distance (world units) from an approximate analytic field's zero set."""
    mask = field < 0
    out = ndi.distance_transform_edt(~mask).astype(np.float32) * H
    ins = ndi.distance_transform_edt(mask).astype(np.float32) * H
    sd = out - ins
    # half-voxel correction so the zero set sits between voxel centres
    sd = np.where(mask, sd + 0.5 * H, sd - 0.5 * H).astype(np.float32)
    return ndi.gaussian_filter(sd, smooth_sigma).astype(np.float32)


def sample(grid, P):
    """Trilinear sample of a (NX,NY,NZ) grid at world points P (N,3)."""
    c = ((P - ORIGIN) / H).T
    return ndi.map_coordinates(grid, c, order=1, mode="nearest")


def grad_at(grid, P, eps=0.006):
    g = np.zeros_like(P)
    for a in range(3):
        o = np.zeros(3)
        o[a] = eps
        g[:, a] = (sample(grid, P + o) - sample(grid, P - o)) / (2 * eps)
    return g


# ───────────────────────── meshing ─────────────────────────
class Mesh:
    def __init__(self, v, f):
        self.v = np.asarray(v, dtype=np.float32)
        self.f = np.asarray(f, dtype=np.int64)

    def compact(self):
        used = np.unique(self.f)
        remap = -np.ones(len(self.v), dtype=np.int64)
        remap[used] = np.arange(len(used))
        self.v = self.v[used]
        self.f = remap[self.f]
        return self

    def crop(self, keep_fn):
        c = self.v[self.f].mean(1)
        k = keep_fn(c)
        self.f = self.f[k]
        return self.compact()

    def sub(self, mask_fn):
        c = self.v[self.f].mean(1)
        k = mask_fn(c)
        m = Mesh(self.v.copy(), self.f[k])
        return m.compact()


def cluster(v, f, cell):
    key = np.floor((v - v.min(0)) / cell).astype(np.int64)
    k = key[:, 0] * 1000003 + key[:, 1] * 10007 + key[:, 2]
    uniq, inv = np.unique(k, return_inverse=True)
    cnt = np.bincount(inv).astype(np.float64)
    nv = np.zeros((len(uniq), 3))
    for a in range(3):
        nv[:, a] = np.bincount(inv, weights=v[:, a]) / cnt
    nf = inv[f]
    ok = (nf[:, 0] != nf[:, 1]) & (nf[:, 1] != nf[:, 2]) & (nf[:, 0] != nf[:, 2])
    nf = nf[ok]
    s = np.sort(nf, axis=1)
    _, first = np.unique(s, axis=0, return_index=True)
    return nv.astype(np.float32), nf[np.sort(first)]


def extract(field, cell=0.02, project=True):
    """Marching cubes on a (NX,NY,NZ) field, clustered to ~`cell` and projected back onto the zero set."""
    verts, faces, _, _ = measure.marching_cubes(field, level=0.0, spacing=(H, H, H))
    verts = verts + ORIGIN
    verts, faces = cluster(verts, faces, cell)
    if project:
        for _ in range(3):
            d = sample(field, verts)
            g = grad_at(field, verts)
            n2 = np.maximum((g * g).sum(1, keepdims=True), 1e-8)
            verts = verts - (d[:, None] * g / n2).astype(np.float32) * 0.9
    return Mesh(verts, faces)


def taubin(mesh, iters=6, lam=0.5, mu=-0.53, pin_boundary=False):
    """Volume-preserving mesh smoothing (removes marching-cubes ripples without shrinking)."""
    import scipy.sparse as sp
    n = len(mesh.v)
    f = mesh.f
    e = np.vstack([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]])
    e = np.vstack([e, e[:, ::-1]])
    A = sp.coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(n, n)).tocsr()
    A.data[:] = 1.0
    deg = np.asarray(A.sum(1)).ravel()
    deg[deg == 0] = 1
    Dinv = sp.diags(1.0 / deg)
    L = Dinv @ A
    v = mesh.v.astype(np.float64)
    pin = np.zeros(n, bool)
    if pin_boundary:
        ec = np.vstack([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]])
        ec = np.sort(ec, axis=1)
        keys = ec[:, 0] * n + ec[:, 1]
        u, cnt = np.unique(keys, return_counts=True)
        bk = u[cnt == 1]
        pin[bk // n] = True
        pin[bk % n] = True
    for _ in range(iters):
        for k in (lam, mu):
            d = L @ v - v
            d[pin] = 0
            v = v + k * d
    mesh.v = v.astype(np.float32)
    return mesh


def smooth_boundary(mesh, iters=6, lam=0.5):
    """Smooth only the open-edge loops of a cropped shell (removes stair-steps at hems, slits, necklines)."""
    f = mesh.f
    n = len(mesh.v)
    ec = np.vstack([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]])
    es = np.sort(ec, axis=1)
    keys = es[:, 0] * n + es[:, 1]
    u, inv, cnt = np.unique(keys, return_inverse=True, return_counts=True)
    bmask = cnt[inv] == 1
    be = es[bmask]
    nb = {}
    for a, b in be:
        nb.setdefault(a, []).append(b)
        nb.setdefault(b, []).append(a)
    idx = np.array(list(nb.keys()))
    v = mesh.v.astype(np.float64)
    for _ in range(iters):
        nv = v.copy()
        for i in idx:
            ns = nb[i]
            nv[i] = v[i] + lam * (v[ns].mean(0) - v[i])
        v = nv
    mesh.v = v.astype(np.float32)
    return mesh


def orient(mesh, field):
    """Make triangle winding agree with the outward (increasing-field) direction."""
    v, f = mesh.v, mesh.f
    fn = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
    c = v[f].mean(1)
    g = grad_at(field, c)
    flip = (fn * g).sum(1) < 0
    f = f.copy()
    f[flip] = f[flip][:, [0, 2, 1]]
    mesh.f = f
    return mesh


def vertex_normals(mesh, field=None):
    if field is not None:
        g = grad_at(field, mesh.v.astype(np.float64))
        n = g / np.maximum(np.linalg.norm(g, axis=1, keepdims=True), 1e-8)
        return n.astype(np.float32)
    v, f = mesh.v, mesh.f
    fn = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
    n = np.zeros_like(v)
    for k in range(3):
        np.add.at(n, f[:, k], fn)
    return (n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-8)).astype(np.float32)


# ───────────────────────── UVs (cylindrical, front-centre at u = .5) ─────────────────────────
def cyl_uv(mesh, cx=0.0, cz=0.0, ytop=2.8, ybot=0.0, vscale=1.0):
    """Returns a NEW mesh with duplicated vertices where triangles straddle the u seam, plus uv (N,2)."""
    v, f = mesh.v, mesh.f
    u = np.arctan2(v[:, 0] - cx, v[:, 2] - cz) / (2 * np.pi) + 0.5
    vv = (ytop - v[:, 1]) / (ytop - ybot) * vscale
    uf = u[f]
    wrap = (uf.max(1) - uf.min(1)) > 0.5
    nv = v.copy()
    nu = u.copy()
    nvv = vv.copy()
    newf = f.copy()
    if wrap.any():
        extra_v, extra_u, extra_vv = [], [], []
        base = len(v)
        for ti in np.where(wrap)[0]:
            for k in range(3):
                vi = f[ti, k]
                uu = u[vi]
                if uu < 0.25:
                    uu = uu + 1.0
                    extra_v.append(v[vi]); extra_u.append(uu); extra_vv.append(vv[vi])
                    newf[ti, k] = base + len(extra_v) - 1
        nv = np.vstack([v, np.array(extra_v, dtype=np.float32)])
        nu = np.concatenate([u, np.array(extra_u)])
        nvv = np.concatenate([vv, np.array(extra_vv)])
    out = Mesh(nv, newf)
    return out, np.stack([nu, nvv], 1).astype(np.float32)


def axis_uv(mesh, p0, d, length, cx_axis=None):
    """UV around an arbitrary (near-vertical) axis: u = angle, v = distance along the axis / length."""
    v = mesh.v
    d = np.asarray(d, dtype=np.float64)
    d = d / np.linalg.norm(d)
    rel = v - np.asarray(p0)
    s = rel @ d
    perp = rel - s[:, None] * d
    u = np.arctan2(perp[:, 0], perp[:, 2]) / (2 * np.pi) + 0.5
    vv = s / length
    f = mesh.f
    uf = u[f]
    wrap = (uf.max(1) - uf.min(1)) > 0.5
    nv, nu, nvv, newf = v.copy(), u.copy(), vv.copy(), f.copy()
    if wrap.any():
        ev, eu, evv = [], [], []
        base = len(v)
        for ti in np.where(wrap)[0]:
            for k in range(3):
                vi = f[ti, k]
                if u[vi] < 0.25:
                    ev.append(v[vi]); eu.append(u[vi] + 1.0); evv.append(vv[vi])
                    newf[ti, k] = base + len(ev) - 1
        nv = np.vstack([v, np.array(ev, dtype=np.float32)])
        nu = np.concatenate([u, np.array(eu)])
        nvv = np.concatenate([vv, np.array(evv)])
    return Mesh(nv, newf), np.stack([nu, nvv], 1).astype(np.float32)


# ───────────────────────── export ─────────────────────────
class Part:
    def __init__(self, name, mesh, normals, uv, skin_idx, skin_w):
        self.name, self.mesh, self.normals, self.uv, self.si, self.sw = name, mesh, normals, uv, skin_idx, skin_w


def write_asset(path_base, parts, extra=None):
    """One .bin + one .json manifest. Layout per part (little endian): pos f32x3, nrm f32x3, uv f32x2, skinIndex u8x4,
    skinWeight u8x4 (normalised), indices u32."""
    blob = bytearray()
    man = {"bones": [{"name": n, "parent": p, "pos": list(map(float, pos))} for n, p, pos in BONES], "parts": []}
    if extra:
        man.update(extra)
    for p in parts:
        n = len(p.mesh.v)
        ent = {"name": p.name, "vertices": n, "triangles": int(len(p.mesh.f))}
        for key, arr, dt in (("pos", p.mesh.v, np.float32), ("nrm", p.normals, np.float32), ("uv", p.uv, np.float32)):
            a = np.ascontiguousarray(arr.astype(dt))
            ent[key] = [len(blob), a.nbytes]
            blob += a.tobytes()
        si = np.ascontiguousarray(p.si.astype(np.uint8))
        ent["si"] = [len(blob), si.nbytes]
        blob += si.tobytes()
        sw = np.clip(np.round(p.sw * 255), 0, 255).astype(np.uint8)
        # make the quantised weights sum to exactly 255
        diff = 255 - sw.sum(1).astype(np.int32)
        sw[np.arange(n), np.argmax(sw, axis=1)] = (sw[np.arange(n), np.argmax(sw, axis=1)].astype(np.int32) + diff).clip(0, 255).astype(np.uint8)
        sw = np.ascontiguousarray(sw)
        ent["sw"] = [len(blob), sw.nbytes]
        blob += sw.tobytes()
        ix = np.ascontiguousarray(p.mesh.f.astype(np.uint32).reshape(-1))
        ent["idx"] = [len(blob), ix.nbytes]
        blob += ix.tobytes()
        man["parts"].append(ent)
    man["bytes"] = len(blob)
    open(path_base + ".bin", "wb").write(bytes(blob))
    json.dump(man, open(path_base + ".json", "w"))
    return len(blob)
