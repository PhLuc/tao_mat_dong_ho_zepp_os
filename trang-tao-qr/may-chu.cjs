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
class LoiGui extends Loi {} // dữ liệu trang gửi lên bị sai
// Công cụ của Zepp dùng require() với gói ESM, chỉ chạy từ Node 20.19 hoặc 22.12.
if (!process.features.require_module) {
  console.error('Cần Node.js 20.19, 22.12 hoặc mới hơn. Máy này đang có ' + process.version + '. Tải tại https://nodejs.org')
  process.exit(1)
}
// Công cụ Zepp tự gọi lệnh "node", nên phải cho nó thấy node.exe đi kèm khi máy chưa cài Node.js.
const MOI_TRUONG = { ...process.env }
const tenPath = Object.keys(MOI_TRUONG).find((k) => k.toUpperCase() === 'PATH') || 'PATH'
const noiNode = path.dirname(process.execPath)
MOI_TRUONG[tenPath] = (noiNode.includes(';') ? `"${noiNode}"` : noiNode) + path.delimiter + (MOI_TRUONG[tenPath] || '')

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
const BANG_CRC = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0 })
const crc32 = (b) => { let c = 0xffffffff; for (const v of b) c = BANG_CRC[(c ^ v) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0 }
function pngRgb(b64, W, H) {
  const d = Buffer.from(String(b64), 'base64')
  if (d.length !== W * H * 3) throw new LoiGui('Ảnh gửi lên không đúng kích thước.')
  const hang = Buffer.alloc(H * (W * 3 + 1))
  for (let y = 0; y < H; y++) d.copy(hang, y * (W * 3 + 1) + 1, y * W * 3, (y + 1) * W * 3)
  const khuc = (ten, dl) => { const t = Buffer.concat([Buffer.from(ten), dl]), a = Buffer.alloc(4), c = Buffer.alloc(4); a.writeUInt32BE(dl.length); c.writeUInt32BE(crc32(t)); return Buffer.concat([a, t, c]) }
  const dau = Buffer.alloc(13); dau.writeUInt32BE(W, 0); dau.writeUInt32BE(H, 4); dau[8] = 8; dau[9] = 2
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), khuc('IHDR', dau), khuc('IDAT', zlib.deflateSync(hang)), khuc('IEND', Buffer.alloc(0))])
}
function pngAlpha(u) {
  const m = /^data:image\/png;base64,([A-Za-z0-9+/=]+)$/.exec(String(u))
  const b = m && Buffer.from(m[1], 'base64')
  if (!b || b.readUInt32BE(0) !== 0x89504e47) throw new LoiGui('Ảnh gửi lên không đúng định dạng.')
  return b
}

// Không dùng fs.cpSync: Node 24 trên Windows bị sập khi đường dẫn có dấu tiếng Việt.
function chep(tu, den) {
  fs.mkdirSync(den, { recursive: true })
  for (const e of fs.readdirSync(tu, { withFileTypes: true })) (e.isDirectory() ? chep : fs.copyFileSync)(path.join(tu, e.name), path.join(den, e.name))
}

async function tao(d) {
  if (!d || typeof d !== 'object' || Array.isArray(d)) throw new LoiGui('Dữ liệu gửi lên không hợp lệ.')
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mat-dong-ho-'))
  try {
    viec.buoc = 'Đang chuẩn bị ảnh…'
    // làm trên bản sao, bản gốc không bị đụng tới
    const co = KICH_CO.find((k) => k.ma === (d.ma || 'tron-480'))
    if (!co) throw new LoiGui('Không có cỡ màn hình này.')
    const ma = co.ma, dem = d.dem !== false, coAod = d.coAod !== false
    for (const t of ['watchface/' + ma, 'assets/' + ma]) chep(path.join(GOC, t), path.join(tmp, t))
    for (const f of ['app.js', 'watchface/chung.js', 'watchface/logic.js']) fs.copyFileSync(path.join(GOC, f), path.join(tmp, f))
    fs.writeFileSync(path.join(tmp, 'watchface/tuy-chon.js'), `export const BAN_DEM = ${dem}\nexport const AOD = ${coAod}\n`)
    const anh = path.join(tmp, 'assets', ma, 'images'), ghi = (f, b) => fs.writeFileSync(path.join(anh, f), b), xoa = (f) => fs.rmSync(path.join(anh, f), { force: true })
    const rgb = (b) => pngRgb(b, co.W, co.H), rieng = !!(d.sang || d.toi || d.aod)
    if (d.sang) { ghi('nen/ngay1.png', rgb(d.sang)); ghi('sua/matna100.png', pngAlpha(d.matna)); ghi('preview.png', pngAlpha(d.daidien)) }
    if (!dem) xoa('nen/dem1.png')
    else if (d.toi) ghi('nen/dem1.png', rgb(d.toi))
    if (coAod && d.aod) ghi('nen/aod1.png', rgb(d.aod))
    else if (!coAod || d.sang) {
      // tắt AOD, hoặc ảnh mới mà không có hình AOD: không còn nét vẽ mặc định
      xoa('nen/aod1.png')
      fs.appendFileSync(path.join(tmp, 'watchface', ma, 'kich-thuoc.js'), 'export const AOD_ART = false\n')
    }
    if (d.o !== undefined && d.o !== null) {
      // các ô thông tin người dùng đã chọn ở phần xem thử
      const k = path.join(tmp, 'watchface', ma, 'kich-thuoc.js'), nd = fs.readFileSync(k, 'utf8'), slots = JSON.parse(/export const SLOTS = (.*)/.exec(nd)[1])
      if (!Array.isArray(d.o) || d.o.length !== slots.length || !d.o.every((x) => O_HOP_LE.includes(x))) throw new LoiGui('Lựa chọn ô không hợp lệ.')
      if (d.o.some((x, i) => x !== slots[i][1])) {
        d.o.forEach((x, i) => (slots[i][1] = x))
        fs.writeFileSync(k, nd.replace(/export const SLOTS = .*/, () => 'export const SLOTS = ' + JSON.stringify(slots)) + `export const EDIT_ID = ${1000 + (crc32(Buffer.from(d.o.join())) % 9000) * 10}\n`)
      }
    }
    const app = JSON.parse(fs.readFileSync(path.join(GOC, 'app.json'), 'utf8'))
    app.targets = { [ma]: app.targets[ma] }
    app.targets[ma].module.watchface.lockscreen = coAod ? 1 : 0
    // chỉ đóng gói cho đúng mẫu đồng hồ đã chọn
    const mau = THIET_BI.find((t) => t.ma === ma).mau, nguon = Object.hasOwn(mau, String(d.mau)) ? mau[d.mau] : null
    if (nguon) app.targets[ma].platforms = app.targets[ma].platforms.filter((p) => nguon.includes(p.deviceSource))
    // chế độ thử không gửi đi (--local) chỉ nhận gói cho một loại chip
    if (process.env.MDH_THU) app.targets[ma].platforms = app.targets[ma].platforms.slice(-1)
    app.app.version.code = Math.floor(Date.now() / 60000) // luôn lớn hơn bản cài trước
    const tenSach = String(d.ten || '').replace(/[\u0000-\u001f\\/:*?"<>|]/g, '').normalize('NFC').trim(); const ten = [...tenSach].slice(0, 24).join('').replace(/[. ]+$/, '') || (rieng ? 'My Photo Face' : app.app.appName)
    app.app.appName = app.i18n['en-US'].appName = ten
    if (rieng) app.app.appId += 1 // mã riêng để cài song song, không ghi đè mặt mặc định
    fs.writeFileSync(path.join(tmp, 'app.json'), JSON.stringify(app))
    viec.buoc = 'Đang đóng gói và gửi lên Zepp…'
    const ra = await chay([path.join(__dirname, 'tao-qr.cjs'), GOC, ...THU], tmp, 300, '@@HET@@', (s) => {
      if (s.includes('login page has been opened')) viec.buoc = 'Cần đăng nhập Zepp. Đang chờ bạn đăng nhập ở trang Zepp vừa mở, xong sẽ tự làm tiếp…'
      else if (s.includes('building')) viec.buoc = 'Đang đóng gói và gửi lên Zepp…'
    })
    const m = /@@QR@@([\s\S]*?)@@HET@@/.exec(ra)
    if (!m) {
      if (/login page has been opened|login again|Login information/.test(ra)) throw new Loi('Chưa đăng nhập được Zepp. Bấm nút đăng nhập bên phải, đăng nhập xong rồi tạo lại mã.')
      if (/Generating preview qrcode failed/i.test(ra)) throw new Loi('Không gửi được lên máy chủ Zepp. Kiểm tra mạng rồi thử lại.\n' + ra.slice(-400))
      throw new Loi('Công cụ Zepp báo lỗi:\n' + ra.slice(-700))
    }
    return { rows: JSON.parse(m[1]).rows, macDinh: !rieng }
  } finally {
    viec.buoc = ''
    try { fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 3 }) } catch {}
  }
}

const O_HOP_LE = ['step', 'heart', 'cal', 'temp', 'uv', 'rise', 'set', 'bat', 'hum', 'tat']
const THIET_BI = JSON.parse(fs.readFileSync(path.join(__dirname, 'thiet-bi.json'), 'utf8'))
const KICH_CO = JSON.parse(fs.readFileSync(path.join(__dirname, 'kich-co.json'), 'utf8'))
const TEP = { '/': 'index.html', '/xem-thu.js': 'xem-thu.js', '/kich-co.json': 'kich-co.json', '/thiet-bi.json': 'thiet-bi.json' }
for (const { ma } of KICH_CO) {
  for (const t of ['sang', 'toi', 'aod']) TEP[`/mac-dinh/${ma}/${t}.png`] = `mac-dinh/${ma}/${t}.png`
  for (const t of ['', '-aod']) TEP[`/lop-phu/${ma}${t}.png`] = `lop-phu/${ma}${t}.png`
  TEP[`/matna/${ma}.png`] = `../assets/${ma}/images/sua/matna100.png`
  // cho phần xem thử: ảnh và code thật của mặt đồng hồ
  for (const bo of fs.readdirSync(path.join(GOC, 'assets', ma, 'images'), { withFileTypes: true })) {
    if (bo.isDirectory()) for (const f of fs.readdirSync(path.join(GOC, 'assets', ma, 'images', bo.name))) if (/^\w+\.png$/.test(f)) TEP[`/mat/anh/${ma}/${bo.name}/${f}`] = `../assets/${ma}/images/${bo.name}/${f}`
  }
  for (const b of ['00', '01', '10', '11']) TEP[`/mat/${b}/${ma}/kich-thuoc`] = `../watchface/${ma}/kich-thuoc.js`
}
for (const b of ['00', '01', '10', '11']) for (const f of ['chung', 'logic']) TEP[`/mat/${b}/${f}`] = `../watchface/${f}.js`
const may = http.createServer(async (q, r) => {
  const gui = (ma, d, loai = 'application/json; charset=utf-8') => { r.writeHead(ma, { 'Content-Type': loai, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'no-referrer', 'Content-Security-Policy': "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'" }); r.end(Buffer.isBuffer(d) ? d : JSON.stringify(d)) }
  // chỉ nhận lệnh từ chính trang này, web khác không gọi được
  const tu = q.headers['sec-fetch-site']
  if (q.headers.host !== '127.0.0.1:' + may.address().port || (tu && tu !== 'same-origin' && !(tu === 'none' && q.method === 'GET'))) return gui(403, { loi: 'cấm' })
  try {
    if (q.method === 'GET') {
      if (q.url === '/trang-thai') return gui(200, await trangThai())
      if (q.url === '/buoc') return gui(200, viec)
      const tuy = /^\/mat\/([01])([01])\/tuy-chon$/.exec(q.url)
      if (tuy) return gui(200, Buffer.from(`export const BAN_DEM = ${tuy[1] === '1'}\nexport const AOD = ${tuy[2] === '1'}\n`), 'text/javascript; charset=utf-8')
      const f = TEP[q.url]
      return f ? gui(200, fs.readFileSync(path.join(__dirname, f)), { html: 'text/html; charset=utf-8', json: 'application/json; charset=utf-8', js: 'text/javascript; charset=utf-8' }[f.split('.').pop()] || 'image/png') : gui(404, { loi: 'không có' })
    }
    if (q.headers['x-trang'] !== 'mat-dong-ho') return gui(403, { loi: 'cấm' })
    const phan = []; let n = 0
    for await (const p of q) { n += p.length; if (n > 2e7) return gui(413, { loi: 'Ảnh quá lớn.' }); phan.push(p) }
    if (ban) return gui(409, { loi: 'Đang làm việc trước đó, chờ một chút.' })
    ban = true
    try {
      if (q.url === '/tao') {
        let d
        try { d = JSON.parse(Buffer.concat(phan).toString() || '{}') } catch { throw new LoiGui('Dữ liệu gửi lên không hợp lệ.') }
        return gui(200, await tao(d))
      }
      if (q.url === '/dang-nhap') { await zeus('logout'); await zeus('login', 300); return gui(200, await trangThai()) }
      gui(404, { loi: 'không có' })
    } finally { ban = false }
  } catch (e) { gui(e instanceof LoiGui ? 400 : 500, { loi: e instanceof Loi ? e.message : 'Lỗi không ngờ tới: ' + e.message }) }
})
// Cửa sổ bị tắt giữa chừng thì ảnh tạm có thể còn sót. Dọn những thư mục cũ hơn 1 giờ.
try {
  for (const t of fs.readdirSync(os.tmpdir())) {
    const p = path.join(os.tmpdir(), t)
    if (/^mat-dong-ho-[A-Za-z0-9]{6}$/.test(t) && Date.now() - fs.statSync(p).mtimeMs > 36e5) fs.rmSync(p, { recursive: true, force: true })
  }
} catch {}
may.listen(0, '127.0.0.1', () => {
  const u = `http://127.0.0.1:${may.address().port}/`
  console.log('Trang tạo mã QR đang chạy ở ' + u + '\nĐóng cửa sổ này khi dùng xong.')
  if (!KHONG_MO) spawn('cmd', ['/c', 'start', '', u], { windowsHide: true, stdio: 'ignore' })
})
