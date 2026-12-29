"""Đóng gói xem-thu-layout.html từ template + ảnh. Chạy trong thiet-ke: python tools/build_preview.py font"""
import sys, json, base64, re
b=lambda p:base64.b64encode(open(p,'rb').read()).decode()
fd=sys.argv[1]; css=''
R={'latin':'U+0000-00FF,U+2000-206F','vietnamese':'U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB'}
for w in (400,600,700,800):
  for s,u in R.items():
    css+=f"@font-face{{font-family:Nunito;font-weight:{w};src:url(data:font/woff2;base64,{b(f'{fd}/nunito-{s}-{w}-normal.woff2')}) format('woff2');unicode-range:{u}}}\n"
img={k:f'data:image/{t};base64,'+b(f'assets/bg_{k}@2x.{e}') for k,t,e in(('day','jpeg','jpg'),('night','jpeg','jpg'),('aod','png','png'))}
t=open('tools/template.html',encoding='utf8').read().replace('/*FONTS*/',css).replace('/*IMAGES*/{}',json.dumps(img)).replace('/*XU_LY_ANH*/',re.search(r'/\*XU-LY-ANH\*/(.*?)/\*HET-XU-LY-ANH\*/',open('../trang-tao-qr/index.html',encoding='utf8').read(),re.S).group(1))
open('xem-thu-layout.html','w',encoding='utf8').write(t); print(len(t)//1024,'KB')
