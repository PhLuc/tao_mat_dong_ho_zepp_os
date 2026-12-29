"""Xuất toàn bộ ảnh cho đồng hồ (số, thứ, icon, nền, khung chỉnh sửa) từ đúng bản layout đã duyệt.
Chạy trong thư mục thiet-ke:  python tools/xuat_anh_dong_ho.py
Kết quả: ../assets/balance-2/images/ và ../watchface/kich-thuoc.js"""
import base64, glob, hashlib, json, os, re, shutil, subprocess, sys, tempfile
from PIL import Image, ImageDraw
OUT = '../assets/balance-2/images'
EDGE = next(p for p in [r'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', r'C:/Program Files/Microsoft/Edge/Application/msedge.exe', r'C:/Program Files/Google/Chrome/Application/chrome.exe'] if os.path.exists(p))
b64 = lambda p: base64.b64encode(open(p, 'rb').read()).decode()

html = open('xem-thu-layout.html', encoding='utf8').read()
head, rest = html.split('<body>', 1)
script = re.search(r'<script>(.*?)</script>', rest, re.S).group(1)
script = script[:script.index('const $=i=>')].replace(re.search(r'const IMG=\{.*?\};', script, re.S).group(0), '')   # chỉ lấy icon + dữ liệu

SH = 'text-shadow:0 1px 2px rgba(0,0,0,.65),0 0 3px rgba(0,0,0,.4);'
# tên bộ số: (css, cao dòng, đệm ngang, đệm dọc, ký tự)
SETS = {
 'gio':    ('font:800 92px/1 Nunito;color:#fff8ea;' + SH.replace('0 1px 2px','0 1px 3px'), 92, 0, 3, '0123456789:'),
 'gioaod': ('font:400 92px/1 Nunito;color:#dedbd2;', 92, 0, 3, '0123456789:'),
 'ngay':   ('font:800 19px/1 Nunito;color:#fff8ea;' + SH, 19, 2, 3, '0123456789/'),
 'ngayaod':('font:600 19px/1 Nunito;color:#a5a39d;', 19, 0, 3, '0123456789/'),
 'so':     ('font:800 27px/1 Nunito;color:#fff8ea;' + SH, 27, 2, 3, '0123456789-%°:'),
 'sovang': ('font:800 27px/1 Nunito;color:#ffd68a;' + SH, 27, 2, 3, '0123456789%'),
 'sodo':   ('font:800 27px/1 Nunito;color:#ff8a82;' + SH, 27, 2, 3, '0123456789%'),
 'aod':    ('font:600 21px/1 Nunito;color:#b3b0a8;', 21, 0, 2, '0123456789-%'),
 'aodvang':('font:600 21px/1 Nunito;color:#ffd68a;', 21, 0, 2, '0123456789%'),
 'aoddo':  ('font:600 21px/1 Nunito;color:#ff7a72;', 21, 0, 2, '0123456789%'),
}
SPACE = {'gio': 1, 'gioaod': 1, 'ngay': .5, 'ngayaod': .5, 'so': .4, 'sovang': .4, 'sodo': .4}
NAMES = {':': 'haicham', '/': 'gach', '-': 'am', '%': 'phantram', '°': 'do'}
WD = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY']

js = script + 'const SETS=' + json.dumps({k: v for k, v in SETS.items()}) + ',SPACE=' + json.dumps(SPACE) + ',WDS=' + json.dumps(WD) + r''';
document.fonts.load('800 92px Nunito').then(()=>Promise.all([400,600,700,800].map(w=>document.fonts.load(w+' 20px Nunito')))).then(()=>{
const S=[],B=document.body;let x=0,y=0,row=0;
function cell(name,w,h,html){w=Math.ceil(w);h=Math.ceil(h);if(x+w>1400){x=0;y+=row+4;row=0}
 const d=document.createElement('div');d.style.cssText=`position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px;overflow:hidden`;d.innerHTML=html;B.append(d);S.push([name,x,y,w,h]);x+=w+4;row=Math.max(row,h)}
const m=document.createElement('span');m.style.cssText='position:absolute;left:0;top:0;white-space:pre;visibility:hidden';B.append(m);
const mw=(css,t)=>{m.style.cssText='position:absolute;left:0;top:0;white-space:pre;visibility:hidden;font-variant-numeric:tabular-nums;'+css;m.textContent=t;return m.getBoundingClientRect().width};
for(const k in SETS){const [css,h,px,py,chars]=SETS[k];for(const c of chars){const w=Math.round(mw(css,c)+(SPACE[k]||0));
 cell(k+'|'+c,w+2*px,h+2*py,`<span style="position:absolute;left:${px}px;top:${py}px;width:${w}px;text-align:center;white-space:pre;font-variant-numeric:tabular-nums;${css}">${c}</span>`)}}
for(const [k,css] of [['so',SETS.so[0]],['aod',SETS.aod[0]]]){const h=SETS[k][1];for(const [n,t] of [['trong','--'],['tronggio','--:--']]){const w=Math.ceil(mw(css,t))+4;cell(k+'|'+n,w,h+2*SETS[k][3],`<span style="position:absolute;left:2px;top:${SETS[k][3]}px;white-space:pre;${css}">${t}</span>`)}}
for(const [k,css] of [['thu','font:800 19px/1 Nunito;letter-spacing:.5px;color:#ffd58a;'+"''' + SH + r'''"],['thuaod','font:700 19px/1 Nunito;letter-spacing:.5px;color:#c2a267;']])WDS.forEach((t,i)=>{const w=mw(css,t);S.push([k+'w|'+i,0,0,w,0]);cell(k+"|"+(i+1),134,25,`<span style="position:absolute;right:2px;top:3px;white-space:pre;${css}">${t}</span>`)});
const ic=(name,svg,s,pad,op,shadow)=>cell(name,s+2*pad,s+2*pad,`<div style="position:absolute;left:${pad}px;top:${pad}px;width:${s}px;height:${s}px;opacity:${op}">${svg.replace('style="',`style="width:${s}px;height:${s}px;display:block;${shadow?'filter:drop-shadow(0 1px 1.5px rgba(0,0,0,.6));':''}`)}</div>`);
for(const t of ['step','heart','cal','temp','uv','rise','set','hum'])ic('icon|'+t,T[t][2],25,4,1,1);
[100,45,25,12,4].forEach((p,i)=>{batt=p;saver=false;ic('icon|pin'+i,batIcon(),25,4,1,i<4);ic('iconaod|pin'+i,i==4?batIcon().replace(/#ffffff/g,'#ff6259'):batIcon(),19,3,.75,0)});
for(const t of ['step','heart'])ic('iconaod|'+t,T[t][2],19,3,.75,0);
ic('icon|matketnoi',ST.off[1],25,3,1,1);ic('icon|baothuc',ST.alarm[1],25,3,1,1);ic('iconaod|matketnoi',ST.off[1],25,3,.7,0);
cell('nen|pindo',87,68,'<div style="position:absolute;left:4px;top:3px;width:79px;height:60px;border-radius:15px;background:#d92f2a;box-shadow:0 1px 4px rgba(0,0,0,.5)"></div>');
batt=75;for(const t in T)cell('sua|'+t,90,60,`<div style="position:absolute;inset:0;border-radius:14px;background:#3a4656;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;color:#fff8ea;font:800 27px/1 Nunito">${ico(t).replace('style="','style="width:25px;height:25px;')}<span>${val(t)}</span></div>`);
cell('sua|khung',90,60,'<div style="position:absolute;inset:0;border-radius:14px;box-shadow:inset 0 0 0 2px rgba(255,255,255,.55)"></div>');
cell('sua|khungchon',90,60,'<div style="position:absolute;inset:0;border-radius:14px;box-shadow:inset 0 0 0 3px #ffd58a"></div>');
cell('sua|nhan',150,34,'<div style="position:absolute;inset:0;border-radius:17px;background:#12161e"></div>');
const o=document.createElement('pre');o.id='S';o.style.display='none';o.textContent=JSON.stringify(S);B.append(o)})'''
fonts = re.search(r'<style>(.*?)\*\{box-sizing', head, re.S).group(1)
page = f'<!DOCTYPE html><meta charset="utf-8"><style>{fonts} body{{margin:0;background:transparent}} svg{{overflow:visible}}</style><body><script>{js}</script></body>'
nen = lambda sky, p: f'<!DOCTYPE html><meta charset="utf-8">{re.search("<style>.*?</style>", head, re.S).group(0)}<body style="margin:0;background:#000"><div class="face {sky}"><img class="bg" src="data:image/png;base64,{b64(p)}"><div class="sh"></div></div></body>'

# Nét vẽ AOD chỉ đúng với tấm ảnh mà nó được đồ theo. Ảnh nền khác đi thì bỏ nét vẽ, chỉ còn giờ và số liệu.
def dau_van_tay(p): return hashlib.sha256(Image.open(p).convert('RGB').tobytes()).hexdigest()
GOC = 'assets/mac-dinh'
def con_net_ve(i): return dau_van_tay(f'assets/bg_day{i}.png') == dau_van_tay(f'{GOC}/bg_day.png')

tmp = tempfile.mkdtemp()
def edge(name, content, size, *extra):
    f = f'{tmp}/{name}.html'; open(f, 'w', encoding='utf8').write(content)
    base = [EDGE, '--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1', f'--window-size={size}', '--virtual-time-budget=4000']
    url = 'file:///' + f.replace('\\', '/').replace(' ', '%20')
    jobs = [subprocess.Popen(base + [f'--user-data-dir={tmp}/p_{name}', f'--screenshot={tmp}/{name}.png', *extra, url], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)]
    if name == 'so': jobs.append(subprocess.Popen(base + [f'--user-data-dir={tmp}/d_{name}', '--dump-dom', url], stdout=open(f'{tmp}/dom.txt', 'wb'), stderr=subprocess.DEVNULL))
    return jobs
bgs = sorted(re.findall(r'bg_day(\d*)\.png', ' '.join(os.listdir('assets'))), key=lambda s: int(s or 1))   # '', '2', '3'...
jobs = edge('so', page, '1420,1500', '--default-background-color=00000000')
for i in bgs:
    jobs += edge(f'ngay{i or 1}', nen('day', f'assets/bg_day{i}.png'), '480,480') + edge(f'dem{i or 1}', nen('night', f'assets/bg_night{i}.png'), '480,480')
for j in jobs: j.wait(60)

S = json.loads(re.search(r'<pre id="S"[^>]*>(.*?)</pre>', open(f'{tmp}/dom.txt', encoding='utf8').read(), re.S).group(1).replace('&amp;', '&'))
if os.path.isdir(OUT): shutil.rmtree(OUT)          # thư mục này do chính script tạo ra
sheet = Image.open(f'{tmp}/so.png').convert('RGBA'); size, week = {}, {}
for name, x, y, w, h in S:
    k, c = name.split('|')
    if k.endswith('w') and h == 0: week.setdefault(k[:-1], []).append(round(w)); continue
    f = f'{OUT}/{k}/{NAMES.get(c, c)}.png'; os.makedirs(os.path.dirname(f), exist_ok=True)
    im = sheet.crop((x, y, x + w, y + h)); assert im.getbbox(), f'ảnh rỗng: {name}'
    im.save(f, optimize=True); size.setdefault(k, {})[NAMES.get(c, c)] = [w, h]
# mọi chữ số trong một bộ phải bằng nhau
for k in SETS: assert len({tuple(size[k][d]) for d in '0123456789'}) == 1, k

os.makedirs(f'{OUT}/nen', exist_ok=True)
pos = json.loads(re.sub(r'(\w+):', r'"\1":', re.search(r'const DEF=\{pos:(\{.*?\]\})', script, re.S).group(1)))
hole = Image.new('L', (480 * 4, 480 * 4), 255); d = ImageDraw.Draw(hole)
for k in ('s1', 's2', 's3', 's4', 's5', 's6', 's7', 's8'):
    x, y = pos[k]; d.rounded_rectangle([(x - 45) * 4, (y - 30) * 4, (x + 45) * 4 - 1, (y + 30) * 4 - 1], 14 * 4, fill=0)
hole = hole.resize((480, 480), Image.LANCZOS)
for i in bgs:
    n = i or 1
    for sky in ('ngay', 'dem'): Image.open(f'{tmp}/{sky}{n}.png').convert('RGB').save(f'{OUT}/nen/{sky}{n}.png', optimize=True)
    # ưu tiên ảnh AOD riêng, rồi tới nét vẽ hai đứa nếu nền là ảnh mặc định, còn lại để nền đen
    rieng = f'assets/bg_aodrieng{i}.png'
    if os.path.exists(rieng): shutil.copy(rieng, f'{OUT}/nen/aod{n}.png')
    elif con_net_ve(i): shutil.copy(f'{GOC}/bg_aod.png', f'{OUT}/nen/aod{n}.png')
net_ve = [os.path.exists(f'{OUT}/nen/aod{i or 1}.png') for i in bgs]
day = Image.open(f'{OUT}/nen/ngay1.png').convert('RGB')
mask = Image.blend(day, Image.new('RGB', day.size), .66).convert('RGBA'); mask.putalpha(hole); mask.save(f'{OUT}/sua/matna100.png', optimize=True)
fg = Image.new('RGBA', day.size, (0, 0, 0, 0)); fg.putalpha(hole.point(lambda v: round(v * .7))); fg.save(f'{OUT}/sua/matna70.png', optimize=True)
Image.new('RGBA', day.size, (0, 0, 0, 0)).save(f'{OUT}/sua/trongsuot.png'); Image.new('RGBA', (90, 60), (0, 0, 0, 0)).save(f'{OUT}/sua/cham.png')
# ảnh đại diện 324x324, bo tròn
im = Image.new('RGBA', day.size, (0, 0, 0, 0))      # lớp số liệu mẫu trong suốt, trang tạo QR cũng dùng
def dan(f, x, y):
    g = Image.open(f'{OUT}/{f}.png').convert('RGBA'); im.alpha_composite(g, (round(x), round(y)))
def chu(bo, ten, x, y, cach=0):
    for t in ten: dan(f'{bo}/{NAMES.get(t, t)}', x, y); x += size[bo][NAMES.get(t, t)][0] + cach
def giua(bo, ten, cx, y, cach=0): chu(bo, ten, cx - (sum(size[bo][NAMES.get(t, t)][0] for t in ten) + cach * (len(ten) - 1)) / 2, y, cach)
giua('gio', '10:09', 240, pos['time'][1] - 49)
w = week['thu'][0] + 9 + 10 * 12 - 12; x = 240 - w / 2
dan('thu/1', x + week['thu'][0] - 132, pos['date'][1] - 12); chu('ngay', '28/12/2026', x + week['thu'][0] + 7, pos['date'][1] - 12, -4)
for k, ic, t in [('s1','temp','31°'),('s2','uv','4'),('s3','step','8670'),('s4','heart','86'),('s5','cal','280'),('s6','rise','06:08'),('s7','pin0','75%'),('s8','set','17:36')]:
    dan(f'icon/{ic}', pos[k][0] - 16.5, pos[k][1] - 31); giua('so', t, pos[k][0], pos[k][1] - 3, -4)
os.makedirs('../trang-tao-qr', exist_ok=True); im.save('../trang-tao-qr/lop-phu.png', optimize=True)
lop = im; im = Image.new('RGBA', day.size, (0, 0, 0, 0)); giua('gioaod', '10:09', 240, pos['time'][1] - 49)
x = 240 - (week['thuaod'][0] + 9 + 8 * 12 + 2 * size['ngayaod']['gach'][0]) / 2
dan('thuaod/1', x + week['thuaod'][0] - 132, pos['date'][1] - 12); chu('ngayaod', '28/12/2026', x + week['thuaod'][0] + 9, pos['date'][1] - 12)
for ic, t, a, b in [('step', '8670', 109, 135), ('heart', '86', 208, 234), ('pin0', '75%', 284, 312)]: dan(f'iconaod/{ic}', a, pos['aodrow'][1] - 12); chu('aod', t, b, pos['aodrow'][1] - 12)
im.save('../trang-tao-qr/lop-phu-aod.png', optimize=True)
im = Image.alpha_composite(day.convert('RGBA'), lop).resize((324, 324), Image.LANCZOS)
c = Image.new('L', (1296, 1296), 0); ImageDraw.Draw(c).ellipse([0, 0, 1295, 1295], fill=255); im.putalpha(c.resize((324, 324), Image.LANCZOS)); im.save(f'{OUT}/preview.png', optimize=True)
open('../watchface/kich-thuoc.js', 'w', encoding='utf8').write('// Tự sinh bởi thiet-ke/tools/xuat_anh_dong_ho.py - đừng sửa tay\n'
    + f'export const POS = {json.dumps(pos)}\nexport const SIZE = {json.dumps(size)}\nexport const WEEK_W = {json.dumps(week)}\nexport const BG_COUNT = {len(bgs)}\nexport const AOD_ART = {json.dumps(net_ve)}\n')
shutil.rmtree(tmp, ignore_errors=True)
tot = sum(os.path.getsize(f) for f in glob.glob(f'{OUT}/**/*.png', recursive=True))
print(f'{len(glob.glob(f"{OUT}/**/*.png", recursive=True))} ảnh, {tot//1024} KB, {len(bgs)} nền, có hình AOD: {net_ve}'); print({k: size[k]['0'] for k in SETS}, week)
