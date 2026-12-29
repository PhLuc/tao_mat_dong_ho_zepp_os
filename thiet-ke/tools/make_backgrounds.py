"""Tạo nền ngày / nền đêm (480x480) từ một ảnh gốc. Nét AOD: xem make_aod.py.
Dùng: python tools/make_backgrounds.py src/anh-goc.webp assets"""
import sys, numpy as np, cv2
from PIL import Image
src, out = sys.argv[1], sys.argv[2]
im = np.array(Image.open(src).convert('RGB')); H, W = im.shape[:2]
CROP = (0, 50, 1086)          # x, y, cạnh ô vuông cắt từ ảnh gốc
S = 480

# --- 1. tách người khỏi bầu trời
P = np.array([(55,1447),(120,1260),(90,1210),(140,1000),(145,935),(60,935),(15,880),(20,820),(70,740),(150,680),(170,650),
(210,615),(250,625),(305,605),(275,600),(340,550),(350,500),(420,478),(500,500),(525,560),(560,640),(545,680),(500,720),(505,770),
(540,720),(640,665),(650,640),(600,600),(560,540),(525,525),(510,460),(530,410),(590,370),(660,362),(720,395),(745,440),(745,550),
(735,570),(780,620),(850,625),(850,590),(930,610),(1000,600),(1050,630),(1070,670),(1050,780),(960,850),(980,1100),(1030,1340),(1015,1447)], np.int32)
poly = np.zeros((H, W), np.uint8); cv2.fillPoly(poly, [P], 1)
k = lambda n: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (n, n))
gm = np.full((H, W), cv2.GC_BGD, np.uint8)
gm[cv2.dilate(poly, k(45)) > 0] = cv2.GC_PR_BGD
gm[poly > 0] = cv2.GC_PR_FGD
gm[cv2.erode(poly, k(45)) > 0] = cv2.GC_FGD
cv2.setRNGSeed(1)
cv2.grabCut(cv2.cvtColor(im, cv2.COLOR_RGB2BGR), gm, None, np.zeros((1,65)), np.zeros((1,65)), 4, cv2.GC_INIT_WITH_MASK)
m = ((gm == 1) | (gm == 3)).astype(np.uint8)
m = cv2.morphologyEx(cv2.morphologyEx(m, cv2.MORPH_OPEN, k(5)), cv2.MORPH_CLOSE, k(7))
n, lab, st, _ = cv2.connectedComponentsWithStats(m)
m = (lab == 1 + st[1:, 4].argmax()).astype(np.uint8)

x, y, s = CROP
im = im[y:y+s, x:x+s].astype(np.float32) / 255; m = m[y:y+s, x:x+s]
a = cv2.GaussianBlur(m.astype(np.float32), (0, 0), 1.2)[..., None]
def save(name, arr):
    hd = cv2.resize(np.clip(arr, 0, 1).astype(np.float32), (960, 960), interpolation=cv2.INTER_AREA)   # bản nét cho trang xem thử
    Image.fromarray((hd * 255 + .5).astype(np.uint8)).save(f'{out}/{name}@2x.jpg', quality=90)
    arr = cv2.resize(np.clip(arr, 0, 1).astype(np.float32), (S, S), interpolation=cv2.INTER_AREA)
    Image.fromarray((arr * 255 + .5).astype(np.uint8)).save(f'{out}/{name}.png', optimize=True)
Image.fromarray(m * 255).save(f'{out}/mask_full.png', optimize=True); save('bg_day', im)

# --- 2. nền đêm: trời mới + mây ánh trăng + sao + trăng, người nhuộm ánh trăng
yy, xx = np.mgrid[0:s, 0:s].astype(np.float32); t = (yy / s)[..., None]
top, mid, low = (np.array(c) / 255 for c in [(7,11,34), (20,33,80), (48,66,124)])
sky = np.where(t < .5, top + (mid - top) * t * 2, mid + (low - mid) * (t - .5) * 2)
cloud = np.clip(((im[..., 0] - im[..., 2]) + .42) / .45, 0, 1)
cloud = cv2.GaussianBlur(cloud * (1 - m), (0, 0), 2.0) / np.maximum(cv2.GaussianBlur((1 - m).astype(np.float32), (0, 0), 2.0), .05)
MX, MY, MR = .838 * s, .262 * s, .037 * s
d = np.hypot(xx - MX, yy - MY)
lit = .30 + .45 * np.exp(-d / (.28 * s))
sky = sky + (np.array([150, 170, 220]) / 255 - sky) * (cloud ** 1.5 * lit)[..., None]
sky += np.exp(-d / (.075 * s))[..., None] * np.array([.30, .30, .26])
rng = np.random.default_rng(28)
star = np.zeros((s, s), np.float32)
for _ in range(150):
    px, py = rng.uniform(0, s), rng.uniform(0, s * .72); r = rng.choice([1.3, 1.8, 2.6], p=[.6, .3, .1])
    if np.hypot(px - MX, py - MY) < .09 * s: continue
    x0, x1, y0, y1 = int(max(px-9,0)), int(min(px+9,s)), int(max(py-9,0)), int(min(py+9,s))
    star[y0:y1, x0:x1] += rng.uniform(.45, 1) * np.exp(-((xx[y0:y1,x0:x1]-px)**2 + (yy[y0:y1,x0:x1]-py)**2) / (2*r*r))
sky += (star * (1 - cloud * .8))[..., None] * np.array([1, .97, .88])
disc = np.clip(MR - d + .5, 0, 1); bite = np.clip(MR * .92 - np.hypot(xx - MX + MR*.45, yy - MY + MR*.22) + .5, 0, 1)
cres = (disc * (1 - bite))[..., None]; sky = sky * (1 - cres) + np.array([1, .95, .80]) * cres
lum = im.mean(2, keepdims=True)
ppl = (im * .72 + lum * .28) * np.array([.57, .62, .86])
sh = np.roll(np.roll(m, 9, 0), -9, 1); rim = cv2.GaussianBlur(np.clip(m.astype(np.float32) - sh, 0, 1), (0, 0), 3)
ppl += rim[..., None] * np.array([.22, .27, .36])
save('bg_night', sky * (1 - a) + ppl * a)

