"""Vẽ nét AOD dạng vector: dò tâm nét mực -> bám đường -> làm mượt -> vẽ lại nét đều, sắc cạnh.
Nét mặt đồ tay nằm ở face_paths.py. Chạy trong thiet-ke, sau make_backgrounds.py: python tools/make_aod.py src/anh-goc.webp"""
import os, sys, numpy as np, cv2
from PIL import Image
from scipy.ndimage import gaussian_filter1d, convolve
from skimage.feature import hessian_matrix, hessian_matrix_eigvals
from skimage.filters import apply_hysteresis_threshold
from skimage.morphology import skeletonize
from skimage.measure import find_contours, label, regionprops
from face_paths import P, EYES, SKIP
from bo_cuc import CO
src = sys.argv[1]
X, Y = 0, 0
U = 2                                               # làm việc ở 2x ảnh gốc
im = np.array(Image.open(src).convert('RGB')); CH, CW = im.shape[:2]
m = (np.array(Image.open('lam-viec/mask_full.png').convert('L')) > 127).astype(np.uint8)
big = cv2.resize(im, None, fx=U, fy=U, interpolation=cv2.INTER_CUBIC); mb = cv2.resize(m, None, fx=U, fy=U, interpolation=cv2.INTER_NEAREST)
NH, NW = CH * U, CW * U; k = lambda n: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (n, n))
g = cv2.bilateralFilter(cv2.cvtColor(big, cv2.COLOR_RGB2GRAY), 9, 28, 5).astype(np.float32) / 255
yy, xx = np.mgrid[0:NH, 0:NW].astype(np.float32)

skip = np.zeros((NH, NW), np.uint8)
for q in SKIP: cv2.fillPoly(skip, [((np.array(q, float) - (X, Y)) * U).astype(np.int32)], 1)
def ridge(s):
    e = hessian_matrix_eigvals(hessian_matrix(g, sigma=s, order='rc', use_gaussian_derivatives=False))
    return np.clip(e[0], 0, None) * s * s
R = np.maximum(ridge(2.0), ridge(3.2))
inner = cv2.erode(mb, k(15)) > 0
dark = cv2.GaussianBlur((g * 255).astype(np.uint8), (0, 0), 1.5) < 78      # tóc, quai đeo, tròng mắt
dark = cv2.morphologyEx((dark & (mb > 0)).astype(np.uint8), cv2.MORPH_OPEN, k(5)) > 0
hy = apply_hysteresis_threshold(R, .05, .12) & inner & (skip == 0)
sk = skeletonize(hy)

def trace(sk):
    """tách khung xương thành các đường, cắt tại ngã ba"""
    nb = convolve(sk.astype(int), np.ones((3, 3), int), mode='constant') - 1
    seg = sk & (nb <= 2); lab = label(seg, connectivity=2); paths = []
    for r in regionprops(lab):
        pts = {tuple(p) for p in r.coords}
        n8 = lambda p: [(p[0]+a, p[1]+b) for a in (-1,0,1) for b in (-1,0,1) if (a or b) and (p[0]+a, p[1]+b) in pts]
        s = next((p for p in pts if len(n8(p)) <= 1), next(iter(pts))); path = [s]; pts.discard(s)
        while True:
            c = n8(path[-1])
            if not c: break
            c.sort(key=lambda p: abs(p[0]-path[-1][0]) + abs(p[1]-path[-1][1])); path.append(c[0]); pts.discard(c[0])
        paths.append(np.array(path, float))
    return paths
def link(paths, gap=16):
    """nối các đoạn đứt có hướng khớp nhau"""
    paths = [p for p in paths if len(p) > 5]; ok = True
    d = lambda p: (p[-1] - p[max(-9, -len(p))]) / (np.linalg.norm(p[-1] - p[max(-9, -len(p))]) + 1e-6)
    while ok:
        ok = False; ends = np.array([[p[0], p[-1]] for p in paths]).reshape(-1, 2); best = (9, 0, 0)
        D = np.linalg.norm(ends[:, None] - ends[None], axis=2)
        for i, j in zip(*np.where((D < gap) & (np.arange(len(ends))[:, None] < np.arange(len(ends))))):
            if i//2 == j//2: continue
            a = paths[i//2] if i % 2 else paths[i//2][::-1]; b = paths[j//2] if j % 2 else paths[j//2][::-1]
            c = float(d(a) @ d(b)) + D[i, j] / 60
            if c < -.55 and c < best[0]: best = (c, i, j)
        if best[0] < 9:
            _, i, j = best; a = paths[i//2] if i % 2 else paths[i//2][::-1]; b = paths[j//2][::-1] if j % 2 else paths[j//2]
            paths = [p for q, p in enumerate(paths) if q not in (i//2, j//2)] + [np.vstack([a, b])]; ok = True
    return paths
paths = link(trace(sk))
keep = [(gaussian_filter1d(p, 6, axis=0, mode='nearest'), .8) for p in paths if len(p) >= 75]
for c in find_contours(cv2.GaussianBlur(np.pad(mb, 2).astype(np.float32), (0, 0), 3), .5):
    if len(c) > 300: keep.append((gaussian_filter1d(c - 2, 4, axis=0, mode='nearest'), 1.1))
def smooth(q):
    from scipy.interpolate import splprep, splev
    q = np.array(q, float); tck, _ = splprep(q.T, s=0, k=min(3, len(q) - 1), per=int(np.allclose(q[0], q[-1])))
    return np.array(splev(np.linspace(0, 1, 160), tck)).T
fills = []
for kind, w, q in P:
    q = (smooth(q) if kind == 's' else np.array(q, float) if kind == 'l' else smooth(q + [q[0]])); q = ((q - (X, Y)) * U)[:, ::-1]
    (fills.append((q, w)) if kind in 'fd' else keep.append((q, w)))
for c, (rx, ry), ang, hl in EYES:
    t = np.linspace(0, 2 * np.pi, 90); r = np.radians(ang); e = np.c_[rx * np.cos(t), ry * np.sin(t)] @ np.array([[np.cos(r), np.sin(r)], [-np.sin(r), np.cos(r)]])
    keep.append((((e + c - (X, Y)) * U)[:, ::-1], .9)); d = np.c_[2.6 * np.cos(t), 3.2 * np.sin(t)]; fills.append((((d + hl - (X, Y)) * U)[:, ::-1], 1))

def render(c):
    x0, y0, w0, h0 = c['cat']; W, H, k = c['W'], c['H'], c['k']; A = 6; T = (W * A, H * A); cv = np.zeros((T[1], T[0]), np.uint8); f = T[0] / w0
    diem = lambda p: np.round((((p[:, ::-1] + .5) / U) - (x0, y0)) * f * 16).astype(np.int32)
    for p, w in fills: cv2.fillPoly(cv, [diem(p)], int(255 * w), cv2.LINE_AA, 4)
    for p, w in sorted(keep, key=lambda t: t[1]):
        cv2.polylines(cv, [diem(p).reshape(-1, 1, 2)], False, int(255 * min(1, .55 + .45 * w)), max(1, round(max(1.25 * k, .8) * w * A)), cv2.LINE_AA, 4)
    lo = cv2.resize(cv, (W, H), interpolation=cv2.INTER_AREA).astype(np.float32) / 255
    fi, mf = im.astype(np.float32) / 255, m.astype(np.float32)
    col = cv2.GaussianBlur(fi * mf[..., None], (0, 0), 9) / np.maximum(cv2.GaussianBlur(mf, (0, 0), 9), .05)[..., None]
    x, y, w, h = map(round, (x0, y0, w0, h0)); col = cv2.resize(col[y:y+h, x:x+w], (W, H), interpolation=cv2.INTER_AREA); col = col / np.maximum(col.max(2, keepdims=True), .05) * .8 + .2
    day = c['pos']['aodrow'][1] - (46 if c['hinh'] != 'thanh' else 130) * k                      # mờ dần trước khi tới hàng số liệu
    aod = np.clip(col * (lo * np.clip((day - np.arange(H)) / (70 * k), 0, 1)[:, None] * .86)[..., None], 0, 1); aod[aod.max(2) < .05] = 0
    return (aod * 255).astype(np.uint8)
for k, c in CO.items():
    a = render(c); Image.fromarray(a).save(f'../trang-tao-qr/mac-dinh/{k}/aod.png', optimize=True); print(k, 'net sang %.1f%%' % (100 * (a.max(2) > 18).mean() * (1.273 if c['hinh'] == 'tron' else 1)))
