"""Software preview: pose a baked asset with linear-blend skinning and rasterise it with cv2 (painter's algorithm)."""
import math
import numpy as np
import cv2
from core import BONES, NB


def rot_xyz(rx=0.0, ry=0.0, rz=0.0):
    cx, sx, cy, sy, cz, sz = math.cos(rx), math.sin(rx), math.cos(ry), math.sin(ry), math.cos(rz), math.sin(rz)
    Rx = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]])
    Ry = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
    Rz = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
    return Rx @ Ry @ Rz


def skin_matrices(pose):
    """pose: {bone_name: (rx, ry, rz)} (+ optional 'root_t': (x,y,z)). Returns (NB,4,4) skinning matrices."""
    world = [None] * NB
    rest = [None] * NB
    for i, (name, parent, pos) in enumerate(BONES):
        pos = np.array(pos, dtype=np.float64)
        ppos = np.zeros(3) if parent < 0 else np.array(BONES[parent][2], dtype=np.float64)
        T = np.eye(4)
        T[:3, 3] = pos - ppos
        R = np.eye(4)
        R[:3, :3] = rot_xyz(*pose.get(name, (0, 0, 0)))
        if parent < 0:
            T[:3, 3] = pos + np.array(pose.get("root_t", (0, 0, 0)))
            rest_local = np.eye(4)
            rest_local[:3, 3] = pos
        else:
            rest_local = np.eye(4)
            rest_local[:3, 3] = pos - ppos
        world[i] = (T @ R) if parent < 0 else world[parent] @ T @ R
        rest[i] = rest_local if parent < 0 else rest[parent] @ rest_local
    return np.stack([world[i] @ np.linalg.inv(rest[i]) for i in range(NB)])


def pose_part(v, n, si, sw, S):
    out = np.zeros_like(v, dtype=np.float64)
    nn = np.zeros_like(n, dtype=np.float64)
    vh = np.hstack([v, np.ones((len(v), 1))])
    for k in range(4):
        M = S[si[:, k]]  # (N,4,4)
        w = sw[:, k:k + 1]
        out += w * np.einsum("nij,nj->ni", M, vh)[:, :3]
        nn += w * np.einsum("nij,nj->ni", M[:, :3, :3], n)
    nn /= np.maximum(np.linalg.norm(nn, axis=1, keepdims=True), 1e-8)
    return out.astype(np.float32), nn.astype(np.float32)


def sample_tex(tex, uv, f, rx=1.0, ry=1.0):
    """Nearest-texel colour per triangle (centroid UV). uv: baked layout (v runs top → bottom)."""
    uvc = uv[f].mean(1)
    h, w = tex.shape[:2]
    cu = np.mod(uvc[:, 0] * rx, 1.0)
    cv = np.mod(uvc[:, 1] * ry, 1.0)
    return tex[np.clip((cv * h).astype(int), 0, h - 1), np.clip((cu * w).astype(int), 0, w - 1)].astype(np.float32)


def render(items, yaw=0.0, size=(560, 900), cam_y=1.7, dist=8.5, fov_h=3.9, bg=(14, 12, 12), pitch=0.0, title=None):
    """items: list of (verts (N,3), faces (M,3), normals (N,3), (b,g,r) color). Camera looks at (0,cam_y,0)."""
    W, Hh = size
    cy_, sy_ = math.cos(yaw), math.sin(yaw)
    Ry = np.array([[cy_, 0, sy_], [0, 1, 0], [-sy_, 0, cy_]])
    img = np.zeros((Hh, W, 3), np.uint8)
    img[:] = bg
    scale = Hh / fov_h
    tris = []
    for v, f, n, col in items:
        c = np.array([0, cam_y, 0])
        p = (v - c) @ Ry.T
        nr = n @ Ry.T
        z = p[:, 2]  # +z toward camera
        persp = dist / (dist - z)
        sx = W / 2 + p[:, 0] * persp * scale
        sy = Hh / 2 - p[:, 1] * persp * scale
        P = np.stack([sx, sy], 1)
        fz = z[f].mean(1)
        fn = nr[f].mean(1)
        fn /= np.maximum(np.linalg.norm(fn, axis=1, keepdims=True), 1e-8)
        # geometric facing (screen-space winding) to detect backfaces
        e1 = P[f[:, 1]] - P[f[:, 0]]
        e2 = P[f[:, 2]] - P[f[:, 0]]
        area = e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0]
        colarr = col if (isinstance(col, np.ndarray) and col.ndim == 2) else np.tile(np.array(col, dtype=np.float32), (len(f), 1))
        tris.append((P, f, fz, fn, area, colarr))
    # gather all triangles for global depth sort
    allz, ref = [], []
    for ti, (P, f, fz, fn, area, col) in enumerate(tris):
        allz.append(fz)
        ref.append(np.stack([np.full(len(f), ti), np.arange(len(f))], 1))
    allz = np.concatenate(allz)
    ref = np.concatenate(ref)
    order = np.argsort(allz)  # far (small z) first
    L1 = np.array([0.45, 0.55, 0.7]); L1 /= np.linalg.norm(L1)
    L2 = np.array([-0.7, 0.2, 0.4]); L2 /= np.linalg.norm(L2)
    for oi in order:
        ti, fi = ref[oi]
        P, f, fz, fn, area, col = tris[ti]
        nrm = fn[fi]
        back = area[fi] > 0  # screen y is flipped, so sign test inverted
        if back:
            nrm = -nrm
        shade = 0.38 + 0.6 * max(0.0, float(nrm @ L1)) + 0.25 * max(0.0, float(nrm @ L2))
        if back:
            shade *= 0.6
        c = np.clip(col[fi] * shade, 0, 255).astype(np.uint8)
        pts = P[f[fi]].astype(np.int32)
        cv2.fillConvexPoly(img, pts, tuple(int(x) for x in c), lineType=cv2.LINE_AA)
    if title:
        cv2.putText(img, title, (8, 18), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (200, 200, 200), 1, cv2.LINE_AA)
    return img
