"""Chạy thử bản chia sẻ như trên một máy chưa cài Python hay Node.js, từ lúc bấm đúp tới lúc ra mã QR.
Hai phần chạy song song, mỗi phần trên một "máy" riêng. Không gửi gì lên Zepp, dùng tài khoản giả trong thư mục người dùng tạm.
Chạy:  python -X utf8 thu-nghiem/ban-chia-se.py [đường dẫn file zip]"""
import concurrent.futures, json, os, re, shutil, subprocess, sys, tempfile, time, urllib.error, urllib.request, zipfile

G = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
Z = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else G + '/chia-se/Tao-mat-dong-ho.zip'
SR = os.environ['SystemRoot']
SACH = SR + r'\System32;' + SR
assert not shutil.which('node', path=SACH) and not shutil.which('python', path=SACH)


class May:
    """Một máy mới tinh: thư mục giải nén và thư mục người dùng riêng."""

    def __enter__(self):
        self.r = tempfile.mkdtemp(prefix='mdh máy khác ')
        self.nha = self.r + '/nhà'
        os.makedirs(self.nha + '/.zepp')
        with zipfile.ZipFile(Z) as z:
            z.extractall(self.r)
        self.env = {k: v for k, v in os.environ.items() if k.upper() not in ('PATH', 'NODE_OPTIONS', 'NODE_PATH')}
        self.env.update(PATH=SACH, USERPROFILE=self.nha.replace('/', '\\'), HOME=self.nha, MDH_THU='--khong-mo --local --host 127.0.0.1')
        self.p = None
        return self

    def mo(self, ten, giay):
        log = f'{self.r}/{ten}.log'
        bat = (self.r + '/Tao-mat-dong-ho/Mo trang tao QR.bat').replace('/', '\\')
        with open(log, 'wb') as f:
            self.p = subprocess.Popen(f'cmd.exe /c ""{bat}""', cwd=SR, env=self.env, stdin=subprocess.DEVNULL, stdout=f, stderr=subprocess.STDOUT)
        t = time.time()
        while time.time() - t < giay:
            time.sleep(.5)
            with open(log, encoding='utf8', errors='replace') as f:
                chu = f.read()
            m = re.search(r'http://127\S+', chu)
            if m:
                print(f'{ten}: {time.time() - t:.0f} giây', flush=True)
                return m.group(0)
            if self.p.poll() is not None:
                break
        raise SystemExit(f'KHÔNG MỞ ĐƯỢC ({ten}):\n{chu[-1500:]}')

    def tat(self):
        if self.p:
            subprocess.run(['taskkill', '/T', '/F', '/PID', str(self.p.pid)], capture_output=True)
            self.p = None

    def __exit__(self, *_):
        self.tat()
        time.sleep(1)
        shutil.rmtree(self.r, ignore_errors=True)


def may_moi():
    with May() as m:
        u = m.mo('máy mới, lần đầu', 600)
        for q in ('', 'xem-thu.js', 'mat/11/chung', 'mat/anh/tron-480/so/0.png'):
            assert urllib.request.urlopen(u + q, timeout=30).status == 200
        t = time.time()
        tt = json.load(urllib.request.urlopen(u + 'trang-thai', timeout=300))
        assert tt == {'dangNhap': False, 'ten': ''}, tt
        print(f'máy mới, chưa có tài khoản nào: {time.time() - t:.0f} giây', flush=True)


def tao_ma():
    with May() as m:
        m.mo('máy đã đăng nhập, lần đầu', 600)
        m.tat()
        with open(m.nha + '/.zepp/.zeus', 'w') as f:
            f.write('\n'.join('____user_zepp_com__' + x for x in ('token=gia', 'userid=1', 'cname=api-mifit.invalid')))
        u = m.mo('máy đã đăng nhập, lần hai', 60)
        for d in ({}, {'ma': 'vuong-390x450', 'o': ['tat', 'bat', 'step', 'heart', 'cal', 'rise', 'hum', 'set'], 'coAod': False}):
            t = time.time()
            yc = urllib.request.Request(u + 'tao', data=json.dumps(d).encode(), headers={'X-Trang': 'mat-dong-ho'})
            try:
                r = json.load(urllib.request.urlopen(yc, timeout=300))
            except urllib.error.HTTPError as e:
                raise SystemExit('KHÔNG TẠO ĐƯỢC MÃ:\n' + e.read().decode())
            assert len(r['rows']) > 20
            print(f"tạo mã {d.get('ma', 'mặc định')}: {time.time() - t:.0f} giây", flush=True)


with concurrent.futures.ThreadPoolExecutor() as ex:
    for v in [ex.submit(f) for f in (may_moi, tao_ma)]:
        v.result()
print('OK - bản chia sẻ chạy được trên máy chưa cài gì')
