"""Chạy thử bản chia sẻ như trên một máy chưa cài Python hay Node.js, từ lúc bấm đúp tới lúc ra mã QR.
Không gửi gì lên Zepp, dùng tài khoản giả trong thư mục người dùng tạm.
Chạy:  python -X utf8 thu-nghiem/ban-chia-se.py [đường dẫn file zip]"""
import json, os, re, shutil, subprocess, sys, tempfile, time, urllib.error, urllib.request, zipfile

G = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
Z = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else G + '/chia-se/Tao-mat-dong-ho.zip'
R = tempfile.mkdtemp(prefix='mdh máy khác ')
D, nha = R + '/Tao-mat-dong-ho', R + '/nhà'
os.makedirs(nha + '/.zepp')
with zipfile.ZipFile(Z) as z:
    z.extractall(R)

SR = os.environ['SystemRoot']
env = {k: v for k, v in os.environ.items() if k.upper() not in ('PATH', 'NODE_OPTIONS', 'NODE_PATH')}
env.update(PATH=SR + r'\System32;' + SR, USERPROFILE=nha.replace('/', '\\'), HOME=nha, MDH_THU='--khong-mo --local --host 127.0.0.1')
assert not shutil.which('node', path=env['PATH']) and not shutil.which('python', path=env['PATH'])


def mo(ten, giay):
    log = f'{R}/{ten}.log'
    bat = (D + '/Mo trang tao QR.bat').replace('/', '\\')
    p = subprocess.Popen(f'cmd.exe /c ""{bat}""', cwd=SR, env=env, stdin=subprocess.DEVNULL, stdout=open(log, 'wb'), stderr=subprocess.STDOUT)
    t = time.time()
    while time.time() - t < giay:
        time.sleep(.5)
        m = re.search(r'http://127\S+', open(log, encoding='utf8', errors='replace').read())
        if m:
            print(f'{ten}: {time.time() - t:.0f} giây', flush=True)
            return p, m.group(0)
        if p.poll() is not None:
            break
    raise SystemExit('KHÔNG MỞ ĐƯỢC:\n' + open(log, encoding='utf8', errors='replace').read()[-1500:])


def tat(p):
    subprocess.run(['taskkill', '/T', '/F', '/PID', str(p.pid)], capture_output=True)


try:
    p, u = mo('lần đầu', 600)
    try:
        for q in ('', 'xem-thu.js', 'mat/11/chung', 'mat/anh/tron-480/so/0.png'):
            assert urllib.request.urlopen(u + q, timeout=30).status == 200
        t = time.time()
        tt = json.load(urllib.request.urlopen(u + 'trang-thai', timeout=300))
        assert tt == {'dangNhap': False, 'ten': ''}, tt
        print(f'máy mới, chưa có tài khoản nào: {time.time() - t:.0f} giây', flush=True)
    finally:
        tat(p)
    with open(nha + '/.zepp/.zeus', 'w') as f:
        f.write('\n'.join('____user_zepp_com__' + x for x in ('token=gia', 'userid=1', 'cname=api-mifit.invalid')))
    p, u = mo('lần hai', 60)
    try:
        for d in ({}, {'ma': 'vuong-390x450', 'o': ['tat', 'bat', 'step', 'heart', 'cal', 'rise', 'hum', 'set'], 'coAod': False}):
            t = time.time()
            yc = urllib.request.Request(u + 'tao', data=json.dumps(d).encode(), headers={'X-Trang': 'mat-dong-ho'})
            try:
                r = json.load(urllib.request.urlopen(yc, timeout=300))
            except urllib.error.HTTPError as e:
                raise SystemExit('KHÔNG TẠO ĐƯỢC MÃ:\n' + e.read().decode())
            assert len(r['rows']) > 20
            print(f"tạo mã {d.get('ma', 'mặc định')}: {time.time() - t:.0f} giây", flush=True)
    finally:
        tat(p)
    print('OK - bản chia sẻ chạy được trên máy chưa cài gì')
finally:
    time.sleep(1)
    shutil.rmtree(R, ignore_errors=True)
