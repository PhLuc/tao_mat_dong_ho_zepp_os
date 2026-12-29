"""Đổi hoặc thêm ảnh nền. Chạy trong thư mục thiet-ke:
  python tools/them_anh.py sang.jpg toi.jpg --thay     thay ảnh mặc định bằng 2 ảnh: ban ngày và ban đêm
  python tools/them_anh.py sang.jpg --thay             chỉ có 1 ảnh: ban đêm tự làm tối từ ảnh ban ngày
  python tools/them_anh.py sang.jpg [toi.jpg]          thêm 1 nền nữa để chọn ngay trên đồng hồ
  python tools/them_anh.py --mac-dinh                  quay về ảnh hai đứa, bỏ mọi ảnh đã thêm
  --aod hinh.png   hình riêng cho màn hình luôn bật (nên là nét sáng trên nền đen)
  --doc 30   lấy phần cao hơn của ảnh (0 = sát mép trên, 100 = sát mép dưới, mặc định 50)
Sau đó chạy: python -X utf8 tools/xuat_anh_dong_ho.py
Ảnh không phải ảnh mặc định, lại không có --aod, thì AOD chỉ có giờ, ngày và số liệu."""
import argparse, glob, os, re, shutil
import numpy as np
from PIL import Image, ImageOps
p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
p.add_argument('sang', nargs='?'); p.add_argument('toi', nargs='?')
p.add_argument('--aod'); p.add_argument('--thay', action='store_true'); p.add_argument('--mac-dinh', action='store_true'); p.add_argument('--doc', type=float, default=50)
o = p.parse_args()
def mo(f): return ImageOps.fit(ImageOps.exif_transpose(Image.open(f)).convert('RGB'), (480, 480), Image.LANCZOS, centering=(.5, min(max(o.doc, 0), 100) / 100))
so = [int(x or 1) for x in re.findall(r'bg_day(\d*)\.png', ' '.join(os.listdir('assets')))]
if o.mac_dinh:
    for f in glob.glob('assets/bg_aodrieng*.png'): os.remove(f)
    for n in so:
        if n > 1:
            for k in ('day', 'night'): os.remove(f'assets/bg_{k}{n}.png')
    for k in ('day', 'night'): shutil.copy(f'assets/mac-dinh/bg_{k}.png', f'assets/bg_{k}.png')
    print('Đã quay về ảnh mặc định.')
elif not o.sang: p.error('thiếu ảnh ban ngày')
else:
    sang = mo(o.sang)
    if o.toi: toi = mo(o.toi)
    else:
        a = np.asarray(sang).astype(np.float32) / 255
        toi = Image.fromarray(((a * .7 + a.mean(2, keepdims=True) * .3) * np.array([.42, .48, .72]) * 255).astype(np.uint8))
    n = '' if o.thay else max(so) + 1
    rieng = f'assets/bg_aodrieng{n}.png'
    if o.aod: mo(o.aod).save(rieng)
    elif os.path.exists(rieng): os.remove(rieng)
    sang.save(f'assets/bg_day{n}.png'); toi.save(f'assets/bg_night{n}.png')
    print('Đã thay ảnh mặc định.' if o.thay else f'Đã thêm nền số {n}.', 'Có ảnh đêm riêng.' if o.toi else 'Ảnh đêm tự làm tối từ ảnh ngày.')
