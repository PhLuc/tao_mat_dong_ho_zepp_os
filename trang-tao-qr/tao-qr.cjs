// Gọi "zeus preview" của Zepp rồi lấy nội dung mã QR dưới dạng dữ liệu, thay vì vẽ ký tự ra cửa sổ lệnh.
// Dùng: node tao-qr.cjs <thư mục dự án có node_modules> [tham số thêm cho zeus preview]   (chạy trong thư mục cần đóng gói)
const path = require('path')
const root = process.argv[2]
const zeus = path.join(root, 'node_modules/@zeppos/zeus-cli/bin/main.js')
const lib = path.dirname(require.resolve('qrcode-terminal', { paths: [path.dirname(zeus)] }))
const QRCode = require(path.join(lib, '../vendor/QRCode'))
const Level = require(path.join(lib, '../vendor/QRCode/QRErrorCorrectLevel'))
require(path.join(lib, 'main.js')).generate = (url) => {
  const qr = new QRCode(-1, Level.M)
  qr.addData(url)
  qr.make()
  const rows = qr.modules.map((r) => r.map((v) => (v ? 1 : 0)).join(''))
  console.log('\n@@QR@@' + JSON.stringify({ url, rows }) + '@@HET@@')
}
process.argv = [process.argv[0], zeus, 'preview', ...process.argv.slice(3)]
require(zeus)
