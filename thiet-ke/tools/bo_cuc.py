"""Bố cục cho từng cỡ màn hình. Toạ độ là tâm của từng mục, tính bằng pixel thật của đồng hồ."""
import json, os
GOC = dict(date=(240, 50), time=(240, 99), s1=(67, 195), s2=(413, 195), s3=(127, 341), s4=(240, 341), s5=(353, 341), s6=(147, 404), s7=(240, 404), s8=(333, 404), aodrow=(240, 412), off=(92, 90), alarm=(78, 126))
O8 = [['s1', 'temp'], ['s2', 'uv'], ['s3', 'step'], ['s4', 'heart'], ['s5', 'cal'], ['s6', 'rise'], ['s7', 'bat'], ['s8', 'set']]
r = lambda v: int(round(v))

def tron(d):
    k = d / 480
    return dict(W=d, H=d, k=k, kt=k, hinh='tron', bo=d // 2, pos={n: (r(x * k), r(y * k)) for n, (x, y) in GOC.items()}, o=O8, thu='day', cat=(0, 50, 1086, 1086))
def vuong(w, h, bo):
    k = min(w / 430, h / 480); c = w / 2; y2 = h - 50 * k; y1 = y2 - 63 * k; t = 83 * k; x3 = w * .3
    pos = dict(date=(c, 34 * k), time=(c, t), s1=(54 * k, 188 * k), s2=(w - 54 * k, 188 * k), s3=(c - x3, y1), s4=(c, y1), s5=(c + x3, y1), s6=(c - x3, y2), s7=(c, y2), s8=(c + x3, y2),
               aodrow=(c, y2), off=(c - 145 * k, t - 9 * k), alarm=(c - 158 * k, t + 27 * k))
    return dict(W=w, H=h, k=k, kt=k, hinh='vuong', bo=bo, pos={n: (r(a), r(b)) for n, (a, b) in pos.items()}, o=O8, thu='day', cat=(0, 40, 1086, 1086 * h / w))
def thanh(w, h, bo):
    k = .72; c = w / 2
    pos = dict(date=(c, 24), time=(c, 60), s1=(52, 268), s2=(w - 52, 268), s3=(52, 320), s4=(w - 52, 320), aodrow=(c, 320), off=(c - 16, 100), alarm=(c + 16, 100))
    return dict(W=w, H=h, k=k, kt=.70, hinh='thanh', bo=bo, pos={n: (r(a), r(b)) for n, (a, b) in pos.items()}, o=[['s1', 'step'], ['s2', 'heart'], ['s3', 'temp'], ['s4', 'bat']], thu='ngan', cat=(205, 0, 1448 * w / h, 1448))

CO = {'tron-480': tron(480), 'tron-466': tron(466), 'tron-454': tron(454), 'tron-416': tron(416), 'tron-360': tron(360),
      'vuong-432x514': vuong(432, 514, 106), 'vuong-390x450': vuong(390, 450, 86), 'vuong-336x384': vuong(336, 384, 80), 'vuong-320x380': vuong(320, 380, 69), 'thanh-194x368': thanh(194, 368, 25)}
ANH_NHO = {'tron-480': (324, 324), 'tron-466': (314, 314), 'tron-454': (306, 306), 'tron-416': (280, 280), 'tron-360': (243, 243), 'vuong-432x514': (294, 350), 'vuong-390x450': (266, 307), 'vuong-336x384': (228, 260), 'vuong-320x380': (200, 238), 'thanh-194x368': (152, 288)}

def lop(rows, h):
    """các mốc (tỉ lệ cao, độ đậm) -> độ đậm từng dòng"""
    import numpy as np
    return np.interp((np.arange(h) + .5) / h, [a for a, _ in rows], [b for _, b in rows])[:, None, None]
def phu_toi(a, dem):
    """lớp tối phía sau số liệu; giống hệt hàm nen() của trang tạo QR"""
    import numpy as np
    h = a.shape[0]
    for mau, rows in ([((8, 10, 28), [(.6, 0), (.78, .6), (1, .72)])] if dem else [((18, 42, 74), [(0, .4), (.36, 0)]), ((24, 22, 24), [(.62, 0), (.76, .62), (1, .72)])]):
        m = lop(rows, h); a = a * (1 - m) + np.array(mau, float) * m
    return a
