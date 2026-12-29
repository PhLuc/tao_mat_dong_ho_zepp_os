"""Chạy code thật trên đồng hồ giả lập, mọi cỡ màn hình.  python -X utf8 thu-nghiem/chup-thu.py [cỡ ...]
Kết quả: thu-nghiem/ket-qua.png"""
import html, json, os, re, shutil, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
EDGE = next(p for p in [r'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', r'C:/Program Files/Microsoft/Edge/Application/msedge.exe', r'C:/Program Files/Google/Chrome/Application/chrome.exe'] if os.path.exists(p))
tmp = tempfile.mkdtemp(); KC = {k['ma']: k for k in json.load(open('trang-tao-qr/kich-co.json'))}; chon = [a for a in sys.argv[1:]] or list(KC)
shutil.copytree('watchface', tmp + '/wf'); shutil.copytree('watchface', tmp + '/tat')
open(tmp + '/tat/tuy-chon.js', 'w').write('export const BAN_DEM = false\nexport const AOD = false\n')
def gop(a): subprocess.run(['node', 'node_modules/rollup/dist/bin/rollup', f'{tmp}/{a[0]}/{a[1]}/index.js', '-f', 'iife', '-o', f'{tmp}/{a[0]}-{a[1]}.js', '--silent'], check=True); return open(f'{tmp}/{a[0]}-{a[1]}.js', encoding='utf8').read()
with ThreadPoolExecutor(6) as ex: ma = list(ex.map(gop, [(d, k) for d in ('wf', 'tat') for k in chon]))
CODE = {d: dict(zip(chon, ma[i * len(chon):])) for i, d in enumerate(('wf', 'tat'))}
def hang(ten): return json.loads(re.search(rf'export const {ten} = (.*)', kt).group(1))
CO = {}
for k in chon: kt = open(f'watchface/{k}/kich-thuoc.js', encoding='utf8').read(); CO[k] = dict(KC[k], SIZE=hang('SIZE'), WEEK_W=hang('WEEK_W'), SLOTS=hang('SLOTS'))
NONE = dict(HEART=None, WEATHER_CURRENT=None, UVI=None, SUN_RISE=None, SUN_SET=None, HUMIDITY=None, tide=False, STEP=0, CAL=0)
MAX = dict(STEP=99999, HEART=188, CAL=9999, WEATHER_CURRENT=-12, UVI=11, BATTERY=100, HUMIDITY=100, SUN_RISE='05:48', SUN_SET='18:58', hour=17, minute=0, week=3, day=30, DISCONNECT=True, CLOCK=True)
TAT = 100100
C = [('Ban ngày', dict(nenMong='ngay', pinMong='pin15')), ('Ban đêm', dict(hour=20, minute=30, nenMong='dem')), ('Chỉnh sửa', dict(screen='edit')), ('AOD', dict(screen='aod')),
 ('Số dài nhất, pin 100%', dict(MAX, pinMong='pin20')), ('AOD, số dài nhất', dict(MAX, screen='aod')), ('Tắt 2 ô đầu, pin 12%', dict(edit={'101': TAT, '102': TAT}, BATTERY=12, bot=2, pinMong='pin3')), ('Đang chọn Off', dict(screen='edit', selected=101, edit={'101': TAT}))]
C2 = [('Chưa có dữ liệu', dict(NONE)), ('Trời tối, pin tụt còn 4%', dict(hour=17, minute=35, BATTERY=16, sau=dict(hour=17, minute=36, BATTERY=4), nenMong='dem', pinMong='pin1')), ('Qua nửa đêm', dict(hour=23, minute=59, week=2, day=29, sau=dict(hour=0, minute=0, week=3, day=30))),
 ('Phần mềm cũ thiếu loại ô', dict(oldFirmware=True, screen='edit')), ('Tắt ban đêm: 21 giờ vẫn nền ngày', dict(_code='tat', hour=21, nenMong='ngay', khongAod=True)), ('Tắt AOD', dict(_code='tat', screen='aod', khongAod=True)), ('Lỗi thời tiết', dict(weatherCrash=True, _err=1)), ('Tắt hết ô', dict(edit={str(i): TAT for i in range(101, 109)}, soO=0))]
VIEC = [(k, n, dict(c, **({'soO': len(CO[k]['SLOTS']) - c['bot']} if 'bot' in c else {}))) for k in chon for n, c in C + (C2 if k in ('tron-480', 'vuong-390x450', 'thanh-194x368') else [])]
root = 'file:///' + os.path.abspath('assets').replace('\\', '/') + '/'
page = '<!DOCTYPE html><meta charset="utf-8"><body style="margin:0;background:#1a1e27;color:#eee;font:600 24px sans-serif"><div id="g" style="display:grid;grid-template-columns:repeat(8,490px);gap:14px 10px;padding:14px;justify-items:center;align-items:end"></div><script>' + open('thu-nghiem/gia-lap.js', encoding='utf8').read() + ';const CODE=' + json.dumps(CODE).replace('</', '<\\/') + ',CO=' + json.dumps(CO) + ',V=' + json.dumps(VIEC) + ',root=' + json.dumps(root) + ''';
(async()=>{const out=[];for(const [k,n,c] of V){let r;try{r=await chay(CODE[c._code||'wf'][k],c,root+k+'/',CO[k])}catch(e){r={box:document.createElement('div'),errors:['VỠ '+e]}}const d=document.createElement('div');d.append(r.box);const p=document.createElement('div');p.style.cssText='text-align:center;margin-top:6px';p.textContent=n+(n=='Ban ngày'?' · '+k:'');d.append(p);g.append(d);out.push(r.errors)}
const o=document.createElement('pre');o.id='R';o.style.display='none';o.textContent=JSON.stringify(out);document.body.append(o)})()</script>'''
f = tmp + '/t.html'; open(f, 'w', encoding='utf8').write(page); url = 'file:///' + f.replace('\\', '/').replace(' ', '%20')
cao = sum((CO[k]['H'] + 60) * (2 if k in ('tron-480', 'vuong-390x450', 'thanh-194x368') else 1) for k in chon) + 40
base = [EDGE, '--headless=new', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files', '--virtual-time-budget=30000', f'--window-size=4040,{cao}']
png = os.path.abspath('thu-nghiem/ket-qua.png')
a = subprocess.Popen(base + [f'--user-data-dir={tmp}/1', '--force-device-scale-factor=0.5', f'--screenshot={png}', url], stderr=subprocess.DEVNULL, stdout=subprocess.DEVNULL)
b = subprocess.run(base + [f'--user-data-dir={tmp}/2', '--dump-dom', url], capture_output=True, timeout=100); a.wait(100)
res = json.loads(html.unescape(re.search(r'<pre id="R"[^>]*>(.*?)</pre>', b.stdout.decode('utf8'), re.S).group(1))); bad = 0
for (k, n, c), e in zip(VIEC, res):
    if e and not (c.get('_err') and all('chưa có thời tiết' in x for x in e)): bad += 1; print('LỖI', k, '-', n, sorted(set(e))[:5])
shutil.rmtree(tmp, ignore_errors=True); print(f'{len(VIEC) - bad}/{len(VIEC)} tình huống đạt trên {len(chon)} cỡ màn hình'); sys.exit(bool(bad))
