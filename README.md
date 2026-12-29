# Tạo mặt đồng hồ Zepp OS từ ảnh của bạn

Mặt đồng hồ cho **đồng hồ Amazfit chạy Zepp OS**, kèm một trang chạy trên máy tính: chọn đồng hồ, thả ảnh vào, xem thử, bấm nút là ra mã QR để cài bằng app Zepp. Không cần biết lập trình.

### [⬇ Tải về cho Windows](https://github.com/PhLuc/tao_mat_dong_ho_zepp_os/releases/latest/download/Tao-mat-dong-ho.zip)

Khoảng 75 MB, giải nén là chạy, không phải cài thêm gì. Xem [cách dùng](#bắt-đầu) · [các bản đã phát hành](https://github.com/PhLuc/tao_mat_dong_ho_zepp_os/releases/latest).

![Ban ngày, ban đêm, chỉnh sửa và màn hình luôn bật](docs/xem-truoc.jpg)

## Có gì

- **10 cỡ màn hình:** tròn, vuông và Band 7. Xem danh sách bên dưới.
- **Nền đổi theo giờ:** ảnh ban ngày và ban đêm tự đổi theo giờ mặt trời mọc, lặn. Chưa có dữ liệu thời tiết thì đổi lúc 06:00 và 18:00.
- **Màn hình luôn bật (AOD):** nét vẽ trên nền đen, phần sáng khoảng 10% màn hình.
- **Xem thử trước khi cài** ngay trên trang: ban ngày, ban đêm, chỉnh sửa, AOD, các mức pin.
- **Tự chọn khi tạo mã:** bật/tắt ban đêm và AOD, chọn hoặc ẩn từng ô thông tin, đặt tên riêng cho mặt đồng hồ.
- **8 ô thông tin (Band 7: 4 ô), đổi được cả sau khi cài:** bước chân, nhịp tim, kcal, nhiệt độ, UV, mặt trời mọc, mặt trời lặn, pin, độ ẩm. Trên đồng hồ chọn **Off** để ẩn ô.
- **Chạm vào ô** để mở ứng dụng tương ứng.
- **Icon pin** đầy theo phần trăm và đổi màu theo mức: xanh, vàng cam (từ 30%), đỏ (từ 15%), nền đỏ (từ 5%).
- **Icon trạng thái:** mất kết nối điện thoại, có đặt báo thức.
- Thứ bằng tiếng Anh, ngày dạng `dd/mm/yyyy`.

## Đồng hồ hỗ trợ

| Màn hình | Đồng hồ |
|---|---|
| Tròn 480×480 | Active Max, Balance, Balance 2, Balance 2 XT, Balance 3, Balance Ultra, Cheetah 2 Ultra, Cheetah Pro, GTR 3 Pro, T-Rex 3, T-Rex 3 Pro (48mm), T-Rex Ultra 2 |
| Tròn 466×466 | Active 2 (Round), Active 3 Premium, Cheetah 2 Pro, GTR 4, T-Rex 3 Pro (44mm), T-Rex Dual Solar |
| Tròn 454×454 | Cheetah (Round), GTR 3, T-Rex 2, T-Rex Ultra |
| Tròn 416×416 | Falcon, GTR Mini |
| Tròn 360×360 | Active Edge |
| Vuông 432×514 | Bip Max |
| Vuông 390×450 | Active, Active 2 (Square), Bip 6, Cheetah (Square), GTS 3, GTS 4 |
| Vuông 336×384 | GTS 4 mini |
| Vuông 320×380 | Bip 5 |
| Vòng đeo tay 194×368 | Band 7 |

Bản đầu đã chạy trên Balance 2 thật. Các cỡ khác và những phần thêm sau (ẩn ô, icon pin mới, nhãn chỉnh sửa) mới thử trên đồng hồ giả lập. Ai có máy thật vui lòng báo lại ở mục [Issues](https://github.com/PhLuc/tao_mat_dong_ho_zepp_os/issues), kèm tên đồng hồ và ảnh chụp.

## Bắt đầu

Cần Windows 10/11 64-bit, có mạng và tài khoản Zepp.

1. [Tải `Tao-mat-dong-ho.zip`](https://github.com/PhLuc/tao_mat_dong_ho_zepp_os/releases/latest/download/Tao-mat-dong-ho.zip), bấm chuột phải → **Extract All**. Đừng mở thẳng từ trong file nén.
2. Bấm đúp **`Mo trang tao QR.bat`**. Nếu Windows cảnh báo: **More info → Run anyway**. Lần đầu đợi 1–2 phút.
3. Bấm **Đăng nhập Zepp**, dùng đúng tài khoản đang dùng trong app Zepp trên điện thoại.
4. Chọn đúng đồng hồ của bạn, thả ảnh vào các ô, kéo và phóng to để số không che mặt người.
5. Lăn xuống **Xem thử layout** để xem trước. Muốn đổi hay ẩn ô nào thì bấm **Chỉnh sửa**.
6. Bấm **Tạo mã QR**. Dùng xong thì đóng cửa sổ màu đen.

<details>
<summary>Chạy từ source thay vì file zip</summary>

Cần thêm [Node.js](https://nodejs.org) 20.19, 22.12 hoặc mới hơn (đã thử với 20.19, 22.12 và 24).

```
git clone https://github.com/PhLuc/tao_mat_dong_ho_zepp_os.git
```

Bấm đúp **`Mo trang tao QR.bat`**. Lần đầu nó tự tải thư viện, đợi vài phút.

</details>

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
2. Mở trang đồng hồ của bạn, kéo xuống cuối → **Developer Mode → Scan**, quét mã rồi bấm **Install**.
3. Trên đồng hồ: nhấn giữ mặt đồng hồ, vuốt ngang để chọn mặt mới.

Mã dùng được 7 ngày. Mặt có ảnh riêng được cài song song với mặt mặc định; mặt ảnh riêng tạo sau sẽ thay mặt ảnh riêng tạo trước. Mặt cài bằng QR không hiện trong mục "Của tôi" của cửa hàng Zepp.

## Xem thử layout

Phần **Xem thử layout** ở cuối trang tạo mã QR chạy chính code trong `watchface/`, với đúng ảnh, đồng hồ và lựa chọn ở phía trên, nên hiện giống khi cài.

- Kéo **Giờ** để xem nền đổi lúc mặt trời mọc, lặn. Kéo **Pin** để xem icon đầy dần và đổi màu.
- Bấm **Chỉnh sửa**, bấm một ô rồi chọn thông tin khác hoặc **Tắt ô này**. Các ô đã chọn đi theo mã QR.

## Dành cho người sửa code

| Thư mục | Nội dung |
|---|---|
| `watchface/` | Code mặt đồng hồ. `chung.js` là giao diện dùng chung, `logic.js` là phần tính toán, `tuy-chon.js` là bật/tắt. Mỗi cỡ có thư mục riêng, tự sinh |
| `assets/` | Ảnh cho từng cỡ, tự sinh từ `thiet-ke/`, đừng sửa tay |
| `trang-tao-qr/` | Trang thả ảnh và máy chủ nhỏ chạy trên máy (`127.0.0.1`) |
| `thiet-ke/` | Công cụ tạo ảnh số, icon, nền. `xem-thu-layout.html` để thử kéo dời vị trí các ô, chỉ để xem |
| `thu-nghiem/` | Phép thử và đồng hồ giả lập đơn giản |
| `chia-se/` | Công cụ đóng bản gửi cho người khác, ghi chú phát hành |
| `.github/workflows/` | Tự đóng gói và đăng lên Releases |

```
npm ci --ignore-scripts               # cài công cụ của Zepp
node thu-nghiem/logic.test.mjs        # thử phần tính toán
node thu-nghiem/ngau-nhien.mjs        # hàng nghìn tình huống ngẫu nhiên, cảm biến hỏng, widget lỗi
node thu-nghiem/may-chu.test.mjs      # thử máy chủ với dữ liệu xấu, không gửi gì lên Zepp
python -X utf8 thu-nghiem/chup-thu.py # chụp 104 tình huống trên 10 cỡ (cần Edge hoặc Chrome)
npx zeus build                        # đóng gói .zab, chọn cỡ khi được hỏi
```

**Tạo lại ảnh cho đồng hồ** (cần Python với `pillow`, `numpy`):

```
cd thiet-ke
python -X utf8 tools/build_preview.py font
python -X utf8 tools/xuat_anh_dong_ho.py
```

Bố cục từng cỡ nằm ở `thiet-ke/tools/bo_cuc.py`. Có đồng hồ mới thì chạy `npx zeus cache`, rồi `python -X utf8 tools/lay_thiet_bi.py` trong `thiet-ke/`.

**Đổi ảnh mặc định:** thay `sang.png`, `toi.png`, `aod.png` của từng cỡ trong `trang-tao-qr/mac-dinh/`, rồi chạy lại `xuat_anh_dong_ho.py`.

**Đóng bản gửi cho người khác**, giải nén là chạy, không cần cài Node.js:

```
python -X utf8 chia-se/dong-goi.py
```

Gửi cả file `chia-se/Tao-mat-dong-ho.zip`, đừng gửi riêng file `.bat`. Thử file đó như trên máy chưa cài gì, không gửi gì lên Zepp:

```
python -X utf8 thu-nghiem/ban-chia-se.py
```

**Phát hành bản mới:** sửa `chia-se/GHI-CHU.md`, rồi đẩy một tag. GitHub tự chạy phép thử, đóng gói và đăng lên Releases.

```
git tag v2.0.1
git push origin v2.0.1
```

`make_backgrounds.py` và `make_aod.py` dùng để tách nền và vẽ nét cho riêng ảnh mặc định. Hai công cụ này cần ảnh gốc, không có trong repo.

## Giới hạn

- Nhiệt độ và UV là dữ liệu thời tiết từ app Zepp, không phải cảm biến đo tại chỗ.
- Mặt đồng hồ không biết số tin chưa đọc hay chế độ tiết kiệm pin. Đồng hồ tự hiện dấu cho các trạng thái này ở đỉnh màn hình.
- Mặt cài bằng QR cần tài khoản tạo mã trùng với tài khoản trong app Zepp. Phiên đăng nhập có thể hết hạn sau khoảng một ngày, khi đó đăng nhập lại trên trang.
- Đồng hồ để kiểu 12 giờ sẽ không hiện AM/PM.
- Công cụ của Zepp dùng một số thư viện cũ nên `npm audit` có cảnh báo. Trang chỉ chạy trên máy bạn và chỉ xử lý gói do chính nó tạo ra.

## Ghi công

- Công cụ đóng gói: [Zeus CLI](https://www.npmjs.com/package/@zeppos/zeus-cli) của Zepp.
- Phông chữ: [Nunito](https://fonts.google.com/specimen/Nunito), giấy phép SIL OFL 1.1.
- Icon: [Tabler Icons](https://tabler.io/icons) (MIT), hình bước chân từ [Lucide](https://lucide.dev) (ISC).

Ảnh mặc định là hình cá nhân, vui lòng không dùng lại cho mục đích khác. Dự án này không liên kết với Zepp hay Amazfit.
