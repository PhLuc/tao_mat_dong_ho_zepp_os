"""Xuất toàn bộ ảnh cho đồng hồ, đủ mọi cỡ màn hình, từ đúng bản layout đã duyệt.
Chạy trong thư mục thiet-ke:  python -X utf8 tools/xuat_anh_dong_ho.py
Kết quả: ../assets/<cỡ>/images, ../watchface/<cỡ>/, ../trang-tao-qr/lop-phu/, ../trang-tao-qr/kich-co.json"""
import glob, html as H5, json, os, re, shutil, subprocess, sys, tempfile
import numpy as np
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(__file__)); from bo_cuc import CO, ANH_NHO, phu_toi
EDGE = next(p for p in [r'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', r'C:/Program Files/Microsoft/Edge/Application/msedge.exe', r'C:/Program Files/Google/Chrome/Application/chrome.exe'] if os.path.exists(p))
trang = open('xem-thu-layout.html', encoding='utf8').read(); head, rest = trang.split('<body>', 1)
script = re.search(r'<script>(.*?)</script>', rest, re.S).group(1)
script = script[:script.index('const $=i=>')].replace(re.search(r'const IMG=\{.*?\};', script, re.S).group(0), '')      # chỉ lấy icon + dữ liệu
fonts = re.search(r'<style>(.*?)\*\{box-sizing', head, re.S).group(1)
WD = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY']
NAMES = {':': 'haicham', '/': 'gach', '-': 'am', '%': 'phantram', '°': 'do'}
SH = 'text-shadow:0 1px 2px rgba(0,0,0,.65),0 0 3px rgba(0,0,0,.4);'

def bo_so(c):
    """tên bộ số: (css, cao dòng, đệm ngang, đệm dọc, ký tự, giãn chữ)"""
    k, t = c['k'], c['kt']; f = lambda nang, cao, he: (f'font:{nang} {cao * he:.2f}px/1 Nunito;', max(1, round(cao * he)))
    ra = {}
    def them(ten, nang, cao, he, mau, bong, px, py, chu, gian): a, h = f(nang, cao, he); ra[ten] = (a + f'color:{mau};' + bong, h, px, py, chu, gian * he)
    them('gio', 800, 92, t, '#fff8ea', SH.replace('0 1px 2px', '0 1px 3px'), 0, 3, '0123456789:', 1); them('gioaod', 400, 92, t, '#dedbd2', '', 0, 3, '0123456789:', 1)
    them('ngay', 800, 19, k, '#fff8ea', SH, 2, 3, '0123456789/', .5); them('ngayaod', 600, 19, k, '#a5a39d', '', 0, 3, '0123456789/', .5)
    them('so', 800, 27, k, '#fff8ea', SH, 2, 3, '0123456789-%°:', .4); them('sovang', 800, 27, k, '#ffd68a', SH, 2, 3, '0123456789%', .4); them('sodo', 800, 27, k, '#ff8a82', SH, 2, 3, '0123456789%', .4)
    them('aod', 600, 21, k, '#b3b0a8', '', 0, 2, '0123456789-%', 0); them('aodvang', 600, 21, k, '#ffd68a', '', 0, 2, '0123456789%', 0); them('aoddo', 600, 21, k, '#ff7a72', '', 0, 2, '0123456789%', 0)
    return ra
BO = {ma: bo_so(c) for ma, c in CO.items()}
TT = {ma: dict(k=c['k'], sets=BO[ma], thu=WD if c['thu'] == 'day' else [w[:3] for w in WD]) for ma, c in CO.items()}
js = script + 'const TT=' + json.dumps(TT) + ',SH=' + json.dumps(SH) + r''';
Promise.all([400,600,700,800].map(w=>document.fonts.load(w+' 20px Nunito'))).then(()=>{
const S=[],B=document.body;let x=0,y=0,row=0,ma='';
function cell(name,w,h,html){w=Math.ceil(w);h=Math.ceil(h);if(x+w>1900){x=0;y+=row+4;row=0}
 const d=document.createElement('div');d.style.cssText=`position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px;overflow:hidden`;d.innerHTML=html;B.append(d);S.push([ma,name,x,y,w,h]);x+=w+4;row=Math.max(row,h)}
const m=document.createElement('span');B.append(m);
const mw=(css,t)=>{m.style.cssText='position:absolute;left:0;top:0;white-space:pre;visibility:hidden;font-variant-numeric:tabular-nums;'+css;m.textContent=t;return m.getBoundingClientRect().width};
for(ma in TT){const {k,sets,thu}=TT[ma],R=v=>Math.round(v*k);x=0;y+=row+4;row=0;
for(const n in sets){const [css,h,px,py,chars,g]=sets[n];for(const c of chars){const w=Math.round(mw(css,c)+g);
 cell(n+'|'+c,w+2*px,h+2*py,`<span style="position:absolute;left:${px}px;top:${py}px;width:${w}px;text-align:center;white-space:pre;font-variant-numeric:tabular-nums;${css}">${c}</span>`)}}
for(const n of ['so','aod'])for(const [q,t] of [['trong','--'],['tronggio','--:--']]){const [css,h,,py]=sets[n];cell(n+'|'+q,mw(css,t)+4,h+2*py,`<span style="position:absolute;left:2px;top:${py}px;white-space:pre;${css}">${t}</span>`)}
const h=sets.ngay[1];for(const [n,css] of [['thu',`font:800 ${19*k}px/1 Nunito;letter-spacing:${.5*k}px;color:#ffd58a;`+SH],['thuaod',`font:700 ${19*k}px/1 Nunito;letter-spacing:${.5*k}px;color:#c2a267;`]]){const W=thu.map(t=>mw(css,t)),mx=Math.ceil(Math.max(...W))+5;S.push([ma,n+'w',0,0,W,0]);thu.forEach((t,i)=>cell(n+'|'+(i+1),mx,h+6,`<span style="position:absolute;right:2px;top:3px;white-space:pre;${css}">${t}</span>`))}
const ic=(name,svg,s,pad,op,sd)=>cell(name,s+2*pad,s+2*pad,`<div style="position:absolute;left:${pad}px;top:${pad}px;width:${s}px;height:${s}px;opacity:${op}">${svg.replace('style="',`style="width:${s}px;height:${s}px;display:block;${sd?'filter:drop-shadow(0 1px 1.5px rgba(0,0,0,.6));':''}`)}</div>`);
const i25=R(25),i19=R(19);
for(const t of ['step','heart','cal','temp','uv','rise','set','hum'])ic('icon|'+t,T[t][2],i25,4,1,1);
for(let p=1;p<=20;p++){batt=p*5;saver=false;ic('icon|pin'+p,batIcon(),i25,4,1,p>1);ic('iconaod|pin'+p,batIcon().replace(/#ffffff/g,'#ff6259'),i19,3,.75,0)}
for(const t of ['step','heart'])ic('iconaod|'+t,T[t][2],i19,3,.75,0);
ic('icon|matketnoi',ST.off[1],i25,3,1,1);ic('icon|baothuc',ST.alarm[1],i25,3,1,1);ic('iconaod|matketnoi',ST.off[1],i25,3,.7,0);
const w=2*R(45),hh=2*R(30),bo=R(14);
cell('nen|pindo',w-3,hh+8,`<div style="position:absolute;left:4px;top:3px;width:${w-11}px;height:${hh}px;border-radius:${bo+1}px;background:#d92f2a;box-shadow:0 1px 4px rgba(0,0,0,.5)"></div>`);
batt=75;for(const t of [...Object.keys(T),'off'])cell('sua|'+(t=='off'?'tat':t),w,hh,`<div style="position:absolute;inset:0;border-radius:${bo}px;background:${t=='off'?'#1d222c':'#3a4656'};display:flex;flex-direction:column;align-items:center;justify-content:center;gap:${2*k}px;color:${t=='off'?'#c9ced8':'#fff8ea'};font:800 ${(t=='off'?21:27)*k}px/${27*k}px Nunito">${ico(t).replace('style="',`style="width:${i25}px;height:${i25}px;`)}<span>${t=='off'?'Off':val(t)}</span></div>`);
for(const [n,c,d] of [['khung','rgba(255,255,255,.55)',2],['khungchon','#ffd58a',3]])cell('sua|'+n,w,hh,`<div style="position:absolute;inset:0;border-radius:${bo}px;box-shadow:inset 0 0 0 ${d}px ${c}"></div>`);
// Đồng hồ viết tên ô bằng CHỮ ĐEN lên nhãn này, nên nền nhãn phải sáng.
const nw=Math.max(124,R(150));cell('sua|nhan',nw,36,'<div style="position:absolute;inset:0;border-radius:18px;background:#ffe2a6"></div>');
}
m.remove();const o=document.createElement('pre');o.id='S';o.style.display='none';o.textContent=JSON.stringify(S);B.append(o)})'''
tmp = tempfile.mkdtemp(); f = f'{tmp}/so.html'
open(f, 'w', encoding='utf8').write(f'<!DOCTYPE html><meta charset="utf-8"><style>{fonts} body{{margin:0;background:transparent}} svg{{overflow:visible}}</style><body><script>{js}</script></body>')
url = 'file:///' + f.replace('\\', '/').replace(' ', '%20')
base = [EDGE, '--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1', '--window-size=1920,5200', '--virtual-time-budget=5000', '--default-background-color=00000000']
a = subprocess.Popen(base + [f'--user-data-dir={tmp}/1', f'--screenshot={tmp}/so.png', url], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
b = subprocess.run(base + [f'--user-data-dir={tmp}/2', '--dump-dom', url], capture_output=True, timeout=80); a.wait(80)
S = json.loads(H5.unescape(re.search(r'<pre id="S"[^>]*>(.*?)</pre>', b.stdout.decode('utf8'), re.S).group(1)))
sheet = Image.open(f'{tmp}/so.png').convert('RGBA'); assert max(s[3] + s[5] for s in S) <= sheet.height, 'trang ảnh bị tràn'

def bo_goc(W, H, r, he=4):
    m = Image.new('L', (W * he, H * he), 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, W * he - 1, H * he - 1], r * he, fill=255); return m.resize((W, H), Image.LANCZOS)
kich_co = []; tong = 0
for ma, c in CO.items():
    W, H, k, pos = c['W'], c['H'], c['k'], c['pos']; OUT = f'../assets/{ma}/images'
    if os.path.isdir(OUT): shutil.rmtree(OUT)          # thư mục này do chính script tạo ra
    size, week = {}, {}
    for m, name, x, y, w, h in S:
        if m != ma: continue
        if name.endswith('w') and '|' not in name: week[name[:-1]] = [round(v) for v in w]; continue
        bo, t = name.split('|'); t = NAMES.get(t, t); p = f'{OUT}/{bo}/{t}.png'; os.makedirs(os.path.dirname(p), exist_ok=True)
        im = sheet.crop((x, y, x + w, y + h)); assert im.getbbox(), f'ảnh rỗng: {ma} {name}'
        im.save(p, optimize=True); size.setdefault(bo, {})[t] = [w, h]
    for bo in BO[ma]: assert len({tuple(size[bo][d]) for d in '0123456789'}) == 1, (ma, bo)
    MD = f'../trang-tao-qr/mac-dinh/{ma}'; doc = lambda t: np.asarray(Image.open(f'{MD}/{t}.png').convert('RGB')).astype(float); os.makedirs(f'{OUT}/nen', exist_ok=True)
    anh = lambda v: Image.fromarray((np.clip(v, 0, 255) + .5).astype(np.uint8))
    ngay = anh(phu_toi(doc('sang'), False)); ngay.save(f'{OUT}/nen/ngay1.png', optimize=True); anh(phu_toi(doc('toi'), True)).save(f'{OUT}/nen/dem1.png', optimize=True); shutil.copy(f'{MD}/aod.png', f'{OUT}/nen/aod1.png')
    sw, sh = size['sua']['khung']
    lo = Image.new('L', (W * 4, H * 4), 255); d = ImageDraw.Draw(lo)
    for s, _ in c['o']: x, y = pos[s]; d.rounded_rectangle([(x - sw // 2) * 4, (y - sh // 2) * 4, (x + sw // 2) * 4 - 1, (y + sh // 2) * 4 - 1], round(14 * k) * 4, fill=0)
    lo = lo.resize((W, H), Image.LANCZOS)
    Image.new('RGBA', (sw, sh), (0, 0, 0, 0)).save(f'{OUT}/sua/cham.png')
    mt = Image.blend(ngay, Image.new('RGB', (W, H)), .66).convert('RGBA'); mt.putalpha(lo); mt.save(f'{OUT}/sua/matna100.png', optimize=True)
    # lớp số liệu mẫu trong suốt cho trang tạo QR, và ảnh đại diện
    def tao_lop(bo_gio, bo_ngay, bo_thu, ve_o):
        im = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        def dan(p, x, y): g = Image.open(f'{OUT}/{p}.png').convert('RGBA'); im.alpha_composite(g, (max(0, round(x)), max(0, round(y))))
        def chu(bo, ten, x, y, cach=0):
            for t in ten: dan(f'{bo}/{NAMES.get(t, t)}', x, y); x += size[bo][NAMES.get(t, t)][0] + cach
        def giua(bo, ten, cx, y, cach=0): chu(bo, ten, cx - (sum(size[bo][NAMES.get(t, t)][0] for t in ten) + cach * (len(ten) - 1)) / 2, y, cach)
        giua(bo_gio, '10:09', pos['time'][0], pos['time'][1] - size[bo_gio]['0'][1] / 2)
        pad = 2 if bo_ngay == 'ngay' else 0; dw = size[bo_ngay]['0'][0] - 2 * pad; gw = size[bo_ngay]['gach'][0] - 2 * pad; tw = week[bo_thu][0]; g = round(9 * k)
        x = pos['date'][0] - (tw + g + 8 * dw + 2 * gw) / 2; y = pos['date'][1] - size[bo_ngay]['0'][1] // 2
        dan(f'{bo_thu}/1', x + tw - (size[bo_thu]['1'][0] - 2), y); chu(bo_ngay, '28/12/2026', x + tw + g - pad, y, -2 * pad); ve_o(dan, chu, giua); return im
    MAU = dict(step='8670', heart='86', cal='280', temp='31°', uv='4', rise='06:08', set='17:36', bat='75%')
    def o_thuong(dan, chu, giua):
        for s, t in c['o']:
            x, y = pos[s]; i = 'pin15' if t == 'bat' else t; iw, ih = size['icon'][i]; dan(f'icon/{i}', x - iw / 2, y - 14.5 * k - ih / 2); giua('so', MAU[t], x, y - 3, -4)
    def o_aod(dan, chu, giua):
        cx, y = pos['aodrow']
        for i, t, a, b in [('step', '8670', -131, -105), ('heart', '86', -32, -6), ('pin15', '75%', 44, 72)]: dan(f'iconaod/{i}', cx + a * k, y - size['iconaod'][i][1] // 2); chu('aod', t, cx + b * k, y - size['aod']['0'][1] // 2)
    LP = '../trang-tao-qr/lop-phu'; os.makedirs(LP, exist_ok=True)
    lop = tao_lop('gio', 'ngay', 'thu', o_thuong); lop.save(f'{LP}/{ma}.png', optimize=True); tao_lop('gioaod', 'ngayaod', 'thuaod', o_aod).save(f'{LP}/{ma}-aod.png', optimize=True)
    pv = Image.alpha_composite(ngay.convert('RGBA'), lop); pv.putalpha(bo_goc(W, H, c['bo'])); pv.resize(ANH_NHO[ma], Image.LANCZOS).save(f'{OUT}/preview.png', optimize=True)
    os.makedirs(f'../watchface/{ma}', exist_ok=True); o = lambda t, v: f'export const {t} = {json.dumps(v)}\n'
    open(f'../watchface/{ma}/kich-thuoc.js', 'w', encoding='utf8', newline='\n').write('// Tự sinh bởi thiet-ke/tools/xuat_anh_dong_ho.py - đừng sửa tay\n' + o('W', W) + o('H', H) + o('K', round(k, 5)) + o('POS', pos) + o('SLOTS', c['o']) + o('SIZE', size) + o('WEEK_W', week))
    open(f'../watchface/{ma}/index.js', 'w', encoding='utf8', newline='\n').write("import * as co from './kich-thuoc'\nimport { taoMat } from '../chung'\n\nWatchFace(taoMat(co))\n")
    kich_co.append(dict(ma=ma, o=[t for _, t in c['o']], W=W, H=H, bo=c['bo'], nho=ANH_NHO[ma], tren=pos['time'][1] + round(37 * c['kt']), duoi=pos['aodrow'][1] - round(27 * k)))
    dl = [os.path.getsize(p) for p in glob.glob(f'{OUT}/**/*.png', recursive=True)]; tong += sum(dl); print(f'{ma}: {len(dl)} ảnh, {sum(dl)//1024} KB')
json.dump(kich_co, open('../trang-tao-qr/kich-co.json', 'w', encoding='utf8'), indent=1); shutil.rmtree(tmp, ignore_errors=True); print(f'tổng {tong/1e6:.1f} MB')
