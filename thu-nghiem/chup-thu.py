"""Chạy code thật trên đồng hồ giả lập, chụp mọi tình huống.  python thu-nghiem/chup-thu.py"""
import os, re, subprocess, sys, tempfile, json, html
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
EDGE = next(p for p in [r'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', r'C:/Program Files/Microsoft/Edge/Application/msedge.exe', r'C:/Program Files/Google/Chrome/Application/chrome.exe'] if os.path.exists(p))
tmp = tempfile.mkdtemp()
subprocess.run(['node', 'node_modules/rollup/dist/bin/rollup', 'watchface/index.js', '-f', 'iife', '-o', tmp + '/b.js', '--silent'], check=True)
code = open(tmp + '/b.js', encoding='utf8').read()
size = re.search(r'export const SIZE = (.*)', open('watchface/kich-thuoc.js', encoding='utf8').read()).group(1)
NONE = dict(HEART=None, WEATHER_CURRENT=None, UVI=None, SUN_RISE=None, SUN_SET=None, HUMIDITY=None, tide=False, STEP=0, CAL=0)
MAX = dict(STEP=99999, HEART=188, CAL=9999, WEATHER_CURRENT=-12, UVI=11, BATTERY=100, HUMIDITY=100, SUN_RISE='05:48', SUN_SET='18:58', hour=17, minute=0)
C = [('Ban ngày', dict(tapMong='WEATHER_CURRENT,WEATHER_CURRENT,STEP,HEART,CAL,SUN_CURRENT,BATTERY,SUN_CURRENT')), ('Ban đêm', dict(hour=20, minute=30)), ('Chỉnh sửa', dict(screen='edit')), ('AOD', dict(screen='aod')),
 ('Pin 25%, thứ Tư', dict(BATTERY=25, week=3, day=30)), ('Pin 12%, mất kết nối, báo thức', dict(BATTERY=12, DISCONNECT=True, CLOCK=True)), ('Pin 4%', dict(BATTERY=4, hour=5, minute=5)), ('AOD, pin 4%', dict(screen='aod', BATTERY=4, DISCONNECT=True, week=3, hour=20, minute=8)),
 ('Số dài nhất', MAX), ('AOD, số dài nhất', dict(MAX, screen='aod')), ('Chưa có dữ liệu', dict(NONE)), ('Đổi ô: s1 = pin, s3 = tim', dict(edit={'101': 'BATTERY', '103': 'HEART', '104': 'STEP'}, BATTERY=12, tapMong='BATTERY,WEATHER_CURRENT,HEART,STEP,CAL,SUN_CURRENT,BATTERY,SUN_CURRENT')),
 ('Đang sáng thì trời tối, pin tụt', dict(hour=17, minute=35, BATTERY=16, sau=dict(hour=17, minute=36, BATTERY=15))), ('Qua nửa đêm sang thứ Tư', dict(hour=23, minute=59, week=2, day=29, sau=dict(hour=0, minute=0, week=3, day=30))), ('Lỗi thời tiết', dict(weatherCrash=True, _err=1)), ('Phần mềm cũ thiếu loại ô', dict(oldFirmware=True, screen='edit', selected=101)), ('Vùng chạm (chỉ hiện khi thử)', dict(hienChamVao=True))]
root = 'file:///' + os.path.abspath('assets/balance-2').replace('\\', '/') + '/'
page = '<!DOCTYPE html><meta charset="utf-8"><body style="margin:0;background:#1a1e27;color:#eee;font:600 17px sans-serif"><div id="g" style="display:grid;grid-template-columns:repeat(4,480px);gap:14px 20px;padding:14px"></div><script>const SIZE=' + size + ';' + open('thu-nghiem/gia-lap.js', encoding='utf8').read() + ';const CODE=' + json.dumps(code).replace('</', '<\\/') + ',C=' + json.dumps(C) + ''';
(async()=>{const out=[];for(const [n,c] of C){let r;try{r=await chay(CODE,c,%s)}catch(e){r={box:document.createElement('div'),errors:['VỠ '+e]}}const d=document.createElement('div');d.append(r.box);const p=document.createElement('div');p.style.cssText='text-align:center;margin-top:4px';p.textContent=n;d.append(p);g.append(d);out.push([n,r.errors])}
const o=document.createElement('pre');o.id='R';o.style.display='none';o.textContent=JSON.stringify(out);document.body.append(o)})()</script>''' % json.dumps(root)
f = tmp + '/t.html'; open(f, 'w', encoding='utf8').write(page); url = 'file:///' + f.replace('\\', '/').replace(' ', '%20')
base = [EDGE, '--headless=new', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files', '--virtual-time-budget=15000', '--window-size=2010,2600']
png = os.path.abspath('thu-nghiem/ket-qua.png')
a = subprocess.Popen(base + [f'--user-data-dir={tmp}/1', f'--screenshot={png}', url], stderr=subprocess.DEVNULL, stdout=subprocess.DEVNULL)
b = subprocess.run(base + [f'--user-data-dir={tmp}/2', '--dump-dom', url], capture_output=True, timeout=55); a.wait(55)
res = json.loads(html.unescape(re.search(r'<pre id="R"[^>]*>(.*?)</pre>', b.stdout.decode('utf8'), re.S).group(1)))
bad = 0
for (n, e), (_, c) in zip(res, C):
    ok = not e or (c.get('_err') and all('chưa có thời tiết' in x for x in e)); bad += not ok
    print('ĐẠT ' if ok else 'LỖI ', n, '' if ok else sorted(set(e)))
sys.exit(bool(bad))
