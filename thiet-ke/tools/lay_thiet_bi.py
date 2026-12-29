"""Đọc danh sách thiết bị chính thức mà công cụ Zepp tải về (~/.zepp/.zeus_devices) -> trang-tao-qr/thiet-bi.json
Có đồng hồ mới thì chạy "npx zeus cache" rồi chạy lại file này trong thư mục thiet-ke."""
import json, os, re, sys
sys.path.insert(0, os.path.dirname(__file__)); from bo_cuc import CO
ds = json.load(open(os.path.expanduser('~/.zepp/.zeus_devices'), encoding='utf8'))['devices']
ra = {k: dict(mau={}, ma=set()) for k in CO}
for x in ds:
    v = x['value']; w, h = map(int, v['screen']['size'].split('*'))
    k = next((k for k, c in CO.items() if (c['W'], c['H']) == (w, h)), None)
    if not k: print('BỎ QUA cỡ lạ:', v['productNameEN'], w, h); continue
    ra[k]['ma'].add(x['deviceSource']); t = v.get('productNameEN') or x['productName']
    t = re.sub(r'\s*(NFC|Limited Edition|Ti|Kelvin Kiptum|Core|Unity)\b', '', t).replace('  ', ' ').strip().replace('Amazfit ', '').replace('GTS 4 Mini', 'GTS 4 mini')
    if t not in ('Rome',) and not t.endswith(' new'): ra[k]['mau'].setdefault(t, []).append(x['deviceSource'])
kq = [dict(ma=k, W=c['W'], H=c['H'], hinh=c['hinh'], mau={t: sorted(ra[k]['mau'][t]) for t in sorted(ra[k]['mau'])}, nguon=sorted(ra[k]['ma'])) for k, c in CO.items()]
open('../trang-tao-qr/thiet-bi.json', 'w', encoding='utf8', newline='\n').write('[\n' + ',\n'.join(json.dumps(x, ensure_ascii=False) for x in kq) + '\n]\n')
for x in kq: print(x['ma'], len(x['nguon']), 'mã:', ', '.join(x['mau']))
