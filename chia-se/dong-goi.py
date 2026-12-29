"""Đóng bản gửi cho người khác: giải nén là chạy, không cần cài Python hay Node.js.
Chạy:  python -X utf8 chia-se/dong-goi.py   ->  chia-se/Tao-mat-dong-ho.zip"""
import os, subprocess, tarfile, zipfile
G = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')); os.chdir(G)
TEN = 'Tao-mat-dong-ho'; RA = f'chia-se/{TEN}.zip'
BO_DUOI = ('.map', '.md', '.markdown', '.ts', '.mts', '.cts', '.flow', '.py', '.tsbuildinfo')
BO_THU_MUC = {'test', 'tests', '__tests__', 'example', 'examples', '.cache', '.github', '__pycache__'}
node = subprocess.run(['node', '-p', 'process.execPath'], capture_output=True, text=True, encoding='utf8').stdout.strip()
tv = 'chia-se/thu-vien.tar.gz'; m = 0
# Hàng nghìn tệp nhỏ gom vào một tệp nén, máy nhận tự bung ở lần mở đầu tiên: giải nén nhanh, không vướng đường dẫn dài.
with tarfile.open(tv, 'w:gz', compresslevel=6) as t:
    for d, ds, fs in os.walk('node_modules'):
        ds[:] = [x for x in ds if x not in BO_THU_MUC]
        for f in fs:
            if f.lower().endswith(BO_DUOI): continue
            p = os.path.join(d, f).replace('\\', '/'); t.add(p, p, recursive=False); m += 1
n = 0
with zipfile.ZipFile(RA + '.tam', 'w', zipfile.ZIP_DEFLATED, compresslevel=6) as z:
    def them(f, ten):
        global n
        z.write(f, f'{TEN}/{ten}', zipfile.ZIP_STORED if f.endswith('.gz') else None); n += 1
    for f in ('Mo trang tao QR.bat', 'app.js', 'app.json'): them(f, f)
    them('chia-se/HUONG-DAN.txt', 'HUONG-DAN.txt'); them(tv, 'chuong-trinh/thu-vien.tar.gz'); them(node, 'chuong-trinh/node.exe')
    # công cụ Zepp chỉ hỏi "npm -v" để in số phiên bản, không dùng npm vào việc gì khác
    z.writestr(f'{TEN}/chuong-trinh/npm.cmd', '@echo 11.9.0\r\n')
    lic = os.path.join(os.path.dirname(node), 'LICENSE')
    if os.path.exists(lic): them(lic, 'chuong-trinh/LICENSE')
    for goc in ('watchface', 'assets', 'trang-tao-qr'):
        for d, _, fs in os.walk(goc):
            for f in fs:
                p = os.path.join(d, f).replace('\\', '/')
                if p.count('/') > 1 or goc != 'assets': them(p, p)      # bỏ các bản sao thừa nằm ngay trong assets/
os.replace(RA + '.tam', RA); os.remove(tv)
print(f'{RA}: {os.path.getsize(RA)/1e6:.0f} MB, {n} tệp ngoài, {m} tệp thư viện')
