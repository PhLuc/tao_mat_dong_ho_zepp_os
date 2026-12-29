// Trang tạo mã QR cho mặt đồng hồ. Bấm đúp "Mo trang tao QR.bat" để mở.
// Chỉ chạy trên máy này (127.0.0.1). Ảnh chỉ rời máy khi bấm "Tạo mã QR": gói mặt đồng hồ được gửi lên máy chủ Zepp.
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), zlib = require('zlib')
const { spawn } = require('child_process')
const GOC = path.resolve(__dirname, '..'), ZEUS = path.join(GOC, 'node_modules/@zeppos/zeus-cli/bin/main.js')
// MDH_THU: tham số chỉ dùng khi thử nghiệm, để chạy đúng tệp .bat thật mà không phải sửa nó
const doi = [...process.argv.slice(2), ...(process.env.MDH_THU || '').split(' ').filter(Boolean)], KHONG_MO = doi.includes('--khong-mo')
const THU = doi.filter((a) => a !== '--khong-mo') // tham số thêm cho "zeus preview", chỉ dùng khi thử nghiệm
const viec = { buoc: '' }
let ban = false
class Loi extends Error {}
// Công cụ Zepp tự gọi lệnh "node", nên phải cho nó thấy node.exe đi kèm khi máy chưa cài Node.js.
const MOI_TRUONG = { ...process.env }
const tenPath = Object.keys(MOI_TRUONG).find((k) => k.toUpperCase() === 'PATH') || 'PATH'
MOI_TRUONG[tenPath] = path.dirname(process.execPath) + path.delimiter + (MOI_TRUONG[tenPath] || '')

// Chạy lệnh, gom chữ in ra; quá giờ hoặc đã thấy thứ cần tìm thì dừng.
function chay(args, cwd, giay, dungKhi, theoDoi) {
  return new Promise((ok, hong) => {
    const p = spawn(process.execPath, args, { cwd, env: MOI_TRUONG, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true })
    let ra = ''
    const het = setTimeout(() => p.kill(), giay * 1000)
    const doc = (b) => { const s = b.toString('utf8'); ra += s; if (theoDoi) theoDoi(s); if (dungKhi && ra.includes(dungKhi)) p.kill() }
    p.stdout.on('data', doc); p.stderr.on('data', doc); p.on('error', hong)
    p.on('close', () => { clearTimeout(het); ok(ra.replace(/\x1b\[[0-9;]*m/g, '')) })
  })
}
// lần đầu trên máy mới, Windows quét hết các tệp vừa bung nên lệnh đầu tiên có thể mất cả phút
const zeus = (lenh, giay = 240) => chay([ZEUS, lenh], GOC, giay)

async function trangThai() {
  const t = await zeus('status')
  if (!t.includes('login status')) throw new Loi('Công cụ Zepp không chạy được:\n' + (t.trim().slice(0, 500) || 'Chạy quá lâu không thấy trả lời. Đóng cửa sổ lệnh rồi mở lại.'))
  const ten = /nickName:\s*(.+)/.exec(t)
  return { dangNhap: /login status:\s*logged\b/.test(t), ten: ten ? ten[1].trim() : '' }
}

// Trang gửi điểm ảnh RGB thô; ghi thành PNG không có kênh trong suốt để công cụ Zepp giữ màu 16 bit.
const N = 480
function pngRgb(b64) {
  const d = Buffer.from(String(b64), 'base64')
  if (d.length !== N * N * 3) throw new Loi('Ảnh gửi lên không đúng kích thước.')
  const hang = Buffer.alloc(N * (N * 3 + 1))
  for (let y = 0; y < N; y++) d.copy(hang, y * (N * 3 + 1) + 1, y * N * 3, (y + 1) * N * 3)
  const khuc = (ten, dl) => { const t = Buffer.concat([Buffer.from(ten), dl]), a = Buffer.alloc(4), c = Buffer.alloc(4); a.writeUInt32BE(dl.length); c.writeUInt32BE(zlib.crc32(t)); return Buffer.concat([a, t, c]) }
  const dau = Buffer.alloc(13); dau.writeUInt32BE(N, 0); dau.writeUInt32BE(N, 4); dau[8] = 8; dau[9] = 2
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), khuc('IHDR', dau), khuc('IDAT', zlib.deflateSync(hang)), khuc('IEND', Buffer.alloc(0))])
}
function pngAlpha(u) {
  const m = /^data:image\/png;base64,([A-Za-z0-9+/=]+)$/.exec(String(u))
  if (!m) throw new Loi('Ảnh gửi lên không đúng định dạng.')
  return Buffer.from(m[1], 'base64')
}

// Không dùng fs.cpSync: Node 24 trên Windows bị sập khi đường dẫn có dấu tiếng Việt.
function chep(tu, den) {
  fs.mkdirSync(den, { recursive: true })
  for (const e of fs.readdirSync(tu, { withFileTypes: true })) (e.isDirectory() ? chep : fs.copyFileSync)(path.join(tu, e.name), path.join(den, e.name))
}

async function tao(d) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mat-dong-ho-'))
  try {
    viec.buoc = 'Đang chuẩn bị ảnh…'
    // làm trên bản sao, bản gốc không bị đụng tới
    for (const t of ['watchface', 'assets/balance-2']) chep(path.join(GOC, t), path.join(tmp, t))
    fs.copyFileSync(path.join(GOC, 'app.js'), path.join(tmp, 'app.js'))
    const anh = path.join(tmp, 'assets/balance-2/images'), ghi = (f, b) => fs.writeFileSync(path.join(anh, f), b)
    const app = JSON.parse(fs.readFileSync(path.join(GOC, 'app.json'), 'utf8')), rieng = !!(d.sang || d.toi || d.aod)
    app.app.version.code = Math.floor(Date.now() / 60000) // luôn lớn hơn bản cài trước
    if (rieng) {
      if (d.sang) { ghi('nen/ngay1.png', pngRgb(d.sang)); ghi('sua/matna100.png', pngAlpha(d.matna)); ghi('preview.png', pngAlpha(d.daidien)) }
      if (d.toi) ghi('nen/dem1.png', pngRgb(d.toi))
      const hinhAod = d.aod ? pngRgb(d.aod) : null, f = path.join(anh, 'nen/aod1.png')
      if (hinhAod) fs.writeFileSync(f, hinhAod)
      else if (d.sang) fs.rmSync(f, { force: true }) // ảnh mới mà không có hình AOD: chỉ còn giờ và số liệu
      const k = path.join(tmp, 'watchface/kich-thuoc.js')
      fs.writeFileSync(k, fs.readFileSync(k, 'utf8').replace(/BG_COUNT = .*/, 'BG_COUNT = 1').replace(/AOD_ART = .*/, 'AOD_ART = [' + fs.existsSync(f) + ']'))
      // mã riêng để cài song song, không ghi đè mặt mặc định
      app.app.appId += 1; app.app.appName = 'My Photo'; app.i18n['en-US'].appName = 'My Photo'
    }
    fs.writeFileSync(path.join(tmp, 'app.json'), JSON.stringify(app))
    viec.buoc = 'Đang đóng gói và gửi lên Zepp…'
    const ra = await chay([path.join(__dirname, 'tao-qr.cjs'), GOC, ...THU], tmp, 300, '@@HET@@', (s) => {
      if (s.includes('login page has been opened')) viec.buoc = 'Cần đăng nhập Zepp. Đang chờ bạn đăng nhập ở trang Zepp vừa mở, xong sẽ tự làm tiếp…'
      else if (s.includes('building')) viec.buoc = 'Đang đóng gói và gửi lên Zepp…'
    })
    const m = /@@QR@@([\s\S]*?)@@HET@@/.exec(ra)
    if (!m) {
      if (/login page has been opened|login again|Login information/.test(ra)) throw new Loi('Chưa đăng nhập được Zepp. Bấm nút đăng nhập bên phải, đăng nhập xong rồi tạo lại mã.')
      if (/qrcode failed|network/i.test(ra)) throw new Loi('Không gửi được lên máy chủ Zepp. Kiểm tra mạng rồi thử lại.\n' + ra.slice(-400))
      throw new Loi('Công cụ Zepp báo lỗi:\n' + ra.slice(-700))
    }
    return { rows: JSON.parse(m[1]).rows, macDinh: !rieng }
  } finally {
    viec.buoc = ''
    try { fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 3 }) } catch {}
  }
}

const TEP = { '/': 'index.html', '/lop-phu.png': 'lop-phu.png', '/lop-phu-aod.png': 'lop-phu-aod.png', '/sang.png': 'mac-dinh/sang.png', '/toi.png': 'mac-dinh/toi.png', '/aod.png': 'mac-dinh/aod.png', '/matna.png': '../assets/balance-2/images/sua/matna100.png' }
const may = http.createServer(async (q, r) => {
  const gui = (ma, d, loai = 'application/json; charset=utf-8') => { r.writeHead(ma, { 'Content-Type': loai, 'Cache-Control': 'no-store' }); r.end(Buffer.isBuffer(d) ? d : JSON.stringify(d)) }
  // chỉ nhận lệnh từ chính trang này, web khác không gọi được
  if (q.headers.host !== '127.0.0.1:' + may.address().port) return gui(403, { loi: 'cấm' })
  try {
    if (q.method === 'GET') {
      if (q.url === '/trang-thai') return gui(200, await trangThai())
      if (q.url === '/buoc') return gui(200, viec)
      const f = TEP[q.url]
      return f ? gui(200, fs.readFileSync(path.join(__dirname, f)), f.endsWith('.html') ? 'text/html; charset=utf-8' : 'image/png') : gui(404, { loi: 'không có' })
    }
    if (q.headers['x-trang'] !== 'mat-dong-ho') return gui(403, { loi: 'cấm' })
    const phan = []; let n = 0
    for await (const p of q) { n += p.length; if (n > 2e7) return gui(413, { loi: 'Ảnh quá lớn.' }); phan.push(p) }
    if (ban) return gui(409, { loi: 'Đang làm việc trước đó, chờ một chút.' })
    ban = true
    try {
      if (q.url === '/tao') return gui(200, await tao(JSON.parse(Buffer.concat(phan).toString() || '{}')))
      if (q.url === '/dang-nhap') { await zeus('logout'); await zeus('login', 300); return gui(200, await trangThai()) }
      gui(404, { loi: 'không có' })
    } finally { ban = false }
  } catch (e) { gui(500, { loi: e instanceof Loi ? e.message : 'Lỗi không ngờ tới: ' + e.message }) }
})
may.listen(0, '127.0.0.1', () => {
  const u = `http://127.0.0.1:${may.address().port}/`
  console.log('Trang tạo mã QR đang chạy ở ' + u + '\nĐóng cửa sổ này khi dùng xong.')
  if (!KHONG_MO) spawn('cmd', ['/c', 'start', '', u], { windowsHide: true, stdio: 'ignore' })
})
