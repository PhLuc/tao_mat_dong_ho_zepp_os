# Tạo mặt đồng hồ Zepp OS từ ảnh của bạn

Mặt đồng hồ cho **Amazfit Balance 2**, kèm một trang chạy trên máy tính: thả ảnh vào, bấm nút là ra mã QR để cài bằng app Zepp.

![Ban ngày, ban đêm, chỉnh sửa và màn hình luôn bật](docs/xem-truoc.jpg)

## Có gì

- **Nền đổi theo giờ:** ảnh ban ngày và ban đêm tự đổi theo giờ mặt trời mọc, lặn. Chưa có dữ liệu thời tiết thì đổi lúc 06:00 và 18:00.
- **Màn hình luôn bật (AOD):** nét vẽ trên nền đen, phần sáng khoảng 10% màn hình.
- **8 ô thông tin, đổi được ngay trên đồng hồ:** bước chân, nhịp tim, kcal, nhiệt độ, UV, mặt trời mọc, mặt trời lặn, pin, độ ẩm.
- **Chạm vào ô** để mở ứng dụng tương ứng.
- **Pin đổi màu** theo mức: xanh, vàng cam (từ 30%), đỏ (từ 15%), nền đỏ (từ 5%).
- **Icon trạng thái:** mất kết nối điện thoại, có đặt báo thức.
- Thứ bằng tiếng Anh, ngày dạng `dd/mm/yyyy`.

## Bắt đầu

Cần Windows 10/11 64-bit, [Node.js](https://nodejs.org) (đã thử với bản 24) và tài khoản Zepp.

1. Tải source về:
   ```
   git clone https://github.com/PhLuc/tao_mat_dong_ho_zepp_os.git
   ```
2. Bấm đúp **`Mo trang tao QR.bat`**. Lần đầu nó tự tải thư viện, đợi vài phút.
3. Bấm **Đăng nhập Zepp**, dùng đúng tài khoản đang dùng trong app Zepp trên điện thoại.
4. Thả ảnh vào các ô rồi bấm **Tạo mã QR**.

![Trang tạo mã QR](docs/trang-tao-qr.jpg)

| Ô bỏ trống | Sẽ dùng |
|---|---|
| Ban ngày | Ảnh mặc định |
| Ban đêm | Ảnh ban ngày được làm tối, hoặc ảnh đêm mặc định nếu ban ngày cũng trống |
| AOD | Chỉ giờ và số liệu nếu ảnh ban ngày đã đổi, ngược lại dùng nét vẽ mặc định |

Ảnh thường thả vào ô AOD sẽ tự thành nét vẽ. Hình vẽ sẵn trên nền đen thì được giữ nguyên.

> **Ảnh của bạn đi đâu?** Khi bấm Tạo mã QR, gói mặt đồng hồ kèm ảnh được gửi lên máy chủ Zepp để ra mã. Trước đó ảnh chỉ nằm trên máy bạn.

## Cài lên đồng hồ

1. App Zepp: **Profile → Settings → About**, bấm logo Zepp 7 lần để bật Developer Mode (chỉ làm một lần).
2. Mở trang Balance 2, kéo xuống cuối → **Developer Mode → Scan**, quét mã rồi bấm **Install**.
3. Trên đồng hồ: nhấn giữ mặt đồng hồ, vuốt ngang để chọn mặt mới.

Mã dùng được 7 ngày. Mặt có ảnh riêng được cài song song với mặt mặc định; mặt ảnh riêng tạo sau sẽ thay mặt ảnh riêng tạo trước. Mặt cài bằng QR không hiện trong mục "Của tôi" của cửa hàng Zepp.

## Xem và chỉnh layout

Mở `thiet-ke/xem-thu-layout.html` bằng trình duyệt để xem thử giờ, mức pin, trạng thái, ảnh nền và kéo dời vị trí. Trang này chỉ để xem: vị trí kéo ở đây không tự đưa vào mặt đồng hồ.

## Dành cho người sửa code

| Thư mục | Nội dung |
|---|---|
| `watchface/` | Code mặt đồng hồ. `index.js` là giao diện, `logic.js` là mốc pin, ngày/đêm, căn giữa. `kich-thuoc.js` tự sinh |
| `assets/balance-2/` | Ảnh cho đồng hồ, tự sinh từ `thiet-ke/`, đừng sửa tay |
| `trang-tao-qr/` | Trang thả ảnh và máy chủ nhỏ chạy trên máy (`127.0.0.1`) |
| `thiet-ke/` | Trang xem layout và công cụ tạo ảnh số, icon, nền |
| `thu-nghiem/` | Phép thử và đồng hồ giả lập đơn giản |
| `chia-se/` | Công cụ đóng bản gửi cho người khác |

```
npm install --ignore-scripts          # cài công cụ của Zepp
node thu-nghiem/logic.test.mjs        # thử phần tính toán
python -X utf8 thu-nghiem/chup-thu.py # chụp 17 tình huống trên đồng hồ giả lập (cần Edge hoặc Chrome)
npx zeus build                        # đóng gói .zab
```

**Tạo lại ảnh cho đồng hồ** (cần Python với `pillow`, `numpy`):

```
cd thiet-ke
python -X utf8 tools/build_preview.py font
python -X utf8 tools/xuat_anh_dong_ho.py
```

**Đổi hẳn ảnh mặc định, hoặc cài nhiều nền trong một mặt:** xem `python -X utf8 tools/them_anh.py --help` trong `thiet-ke/`. Trang tạo mã QR luôn dùng ảnh mặc định trong `trang-tao-qr/mac-dinh/`.

**Đóng bản gửi cho người khác**, giải nén là chạy, không cần cài Node.js:

```
python -X utf8 chia-se/dong-goi.py
```

Gửi cả file `chia-se/Tao-mat-dong-ho.zip`, đừng gửi riêng file `.bat`.

`make_backgrounds.py` và `make_aod.py` dùng để tách nền và vẽ nét cho riêng ảnh mặc định. Hai công cụ này cần ảnh gốc, không có trong repo.

## Giới hạn

- Chỉ dành cho Balance 2 (màn tròn 480×480).
- Nhiệt độ và UV là dữ liệu thời tiết từ app Zepp, không phải cảm biến đo tại chỗ.
- Mặt đồng hồ không biết số tin chưa đọc hay chế độ tiết kiệm pin. Đồng hồ tự hiện dấu cho các trạng thái này ở đỉnh màn hình.
- Mới thử kỹ trên giả lập, có thể còn chỗ lệch trên đồng hồ thật.

## Ghi công

- Công cụ đóng gói: [Zeus CLI](https://www.npmjs.com/package/@zeppos/zeus-cli) của Zepp.
- Phông chữ: [Nunito](https://fonts.google.com/specimen/Nunito), giấy phép SIL OFL 1.1.
- Icon: [Tabler Icons](https://tabler.io/icons) (MIT), hình bước chân từ [Lucide](https://lucide.dev) (ISC).

Ảnh mặc định là hình cá nhân, vui lòng không dùng lại cho mục đích khác. Dự án này không liên kết với Zepp hay Amazfit.
