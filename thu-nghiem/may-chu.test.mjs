// Thử máy chủ của trang tạo mã QR, không gửi gì lên Zepp:  node thu-nghiem/may-chu.test.mjs
import assert from 'node:assert/strict'
import fs from 'node:fs'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
const goc = fileURLToPath(new URL('../', import.meta.url))
const giuLai = path.join(os.tmpdir(), 'mdh-thu-' + process.pid + '.txt'), moc = path.join(os.tmpdir(), 'mdh-thu-' + process.pid + '.cjs')
// giữ lại thư mục tạm để xem bên trong gói có gì
fs.writeFileSync(moc, `const fs=require('fs'),o=fs.rmSync;fs.rmSync=(p,x)=>/mat-dong-ho-[^\\\\/]+$/.test(p)?fs.appendFileSync(${JSON.stringify(giuLai)},p+'\\n'):o(p,x)`)
const cu = path.join(os.tmpdir(), 'mat-dong-ho-CuCuCu'); fs.mkdirSync(cu, { recursive: true }); fs.utimesSync(cu, 1e9, 1e9)
const p = spawn(process.execPath, ['trang-tao-qr/may-chu.cjs'], { cwd: goc, env: { ...process.env, MDH_THU: '--khong-mo --local --host 127.0.0.1' } })
const cong = await new Promise((ok) => p.stdout.on('data', (d) => { const m = /127\.0\.0\.1:(\d+)/.exec(d); if (m) ok(+m[1]) }))
const p2 = spawn(process.execPath, ['-r', moc, 'trang-tao-qr/may-chu.cjs'], { cwd: goc, env: { ...process.env, MDH_THU: '--khong-mo --local --host 127.0.0.1' } })
const cong2 = await new Promise((ok) => p2.stdout.on('data', (d) => { const m = /127\.0\.0\.1:(\d+)/.exec(d); if (m) ok(+m[1]) }))
const goi = (method, url, { headers = {}, body, port = cong } = {}) => new Promise((ok) => {
  const r = http.request({ host: '127.0.0.1', port, method, path: url, headers: { Host: '127.0.0.1:' + port, ...(body !== undefined ? { 'Content-Length': Buffer.byteLength(body) } : {}), ...headers } }, (s) => { const c = []; s.on('data', (d) => c.push(d)); s.on('end', () => ok({ ma: s.statusCode, h: s.headers, t: Buffer.concat(c).toString() })) })
  r.on('error', (e) => ok({ ma: e.code })); r.end(body)
})
const X = { 'X-Trang': 'mat-dong-ho' }, tao = (d, port) => goi('POST', '/tao', { headers: X, body: typeof d === 'string' ? d : JSON.stringify(d), port })
let n = 0; const la = async (ten, mong, viec) => { const r = await viec; assert.equal(r.ma, mong, `${ten}: mong ${mong}, được ${r.ma} ${(r.t || '').slice(0, 200)}`); n++; return r }
try {
  assert.ok(!fs.existsSync(cu), 'chưa dọn thư mục tạm cũ')
  // --- web khác và máy khác
  await la('host lạ', 403, goi('GET', '/trang-thai', { headers: { Host: 'evil.com' } }))
  for (const s of ['cross-site', 'same-site']) for (const u of ['/', '/trang-thai', '/buoc']) await la('web khác gọi ' + u, 403, goi('GET', u, { headers: { 'Sec-Fetch-Site': s } }))
  await la('gõ thẳng địa chỉ', 200, goi('GET', '/', { headers: { 'Sec-Fetch-Site': 'none' } }))
  await la('thiếu thẻ riêng', 403, goi('POST', '/tao', { body: '{}' }))
  await la('có thẻ nhưng từ web khác', 403, goi('POST', '/tao', { body: '{}', headers: { ...X, 'Sec-Fetch-Site': 'cross-site' } }))
  const h = (await goi('GET', '/')).h; assert.equal(h['x-frame-options'], 'DENY'); assert.match(h['content-security-policy'], /frame-ancestors 'none'/); assert.ok(!h['access-control-allow-origin'])
  // --- đường dẫn lạ
  for (const u of ['/../app.json', '/%2e%2e/app.json', '/mac-dinh/..%2f..%2fapp.json', '/__proto__', '/constructor', '/may-chu.cjs', '/lop-phu/tron-480.png?x']) await la(u, 404, goi('GET', u))
  // --- dữ liệu sai
  const rgb = (w, h, c) => Buffer.alloc(w * h * 3, Buffer.from(c)).toString('base64'), png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=='
  for (const [t, d] of [['hỏng', '{hong'], ['null', 'null'], ['mảng', '[]'], ['số', '5'], ['cỡ lạ', { ma: '../..' }], ['cỡ __proto__', { ma: '__proto__' }], ['cỡ là mảng', { ma: ['tron-480'], toi: 'A' }], ['ảnh sai cỡ', { ma: 'tron-480', toi: 'AAAA' }], ['ảnh cỡ khác', { ma: 'tron-360', toi: rgb(480, 480, [1, 2, 3]) }], ['mặt nạ sai', { ma: 'tron-360', sang: rgb(360, 360, [1, 2, 3]), matna: 'x', daidien: png }], ['giả PNG', { ma: 'tron-360', sang: rgb(360, 360, [1, 2, 3]), matna: 'data:image/png;base64,AAAAAAAA', daidien: png }]]) await la('dữ liệu ' + t, 400, tao(d))
  await la('quá lớn', 413, goi('POST', '/tao', { headers: X, body: 'a'.repeat(20000001) }))
  // --- tạo thật, xem trong gói
  const [a, b] = await Promise.all([tao({}), tao({})]); assert.deepEqual([a.ma, b.ma].sort(), [200, 409], 'hai lệnh cùng lúc'); n++
  assert.equal(fs.readdirSync(os.tmpdir()).filter((t) => /^mat-dong-ho-\w{6}$/.test(t) && Date.now() - fs.statSync(path.join(os.tmpdir(), t)).mtimeMs < 6e4 && t !== 'x').length <= 1, true)
  for (const [ten, mong] of [['  Ảnh của tôi  ', 'Ảnh của tôi'], ['../../x"<script>|?*:', '....xscript'], ['', 'My Photo Face'], ['...', 'My Photo Face'], ['👨‍👩‍👧 gia đình', '👨‍👩‍👧 gia đình'], ['x'.repeat(500), 'x'.repeat(24)], [{ a: 1 }, '[object Object]']]) {
    await la('tên ' + JSON.stringify(ten).slice(0, 30), 200, tao({ ma: 'tron-360', ten, toi: rgb(360, 360, [9, 8, 7]), coAod: false }, cong2))
    const t = fs.readFileSync(giuLai, 'utf8').trim().split('\n').pop(), app = JSON.parse(fs.readFileSync(path.join(t, 'app.json'), 'utf8'))
    assert.equal(app.app.appName, mong); assert.equal(Object.keys(app.targets).join(), 'tron-360'); assert.equal(app.targets['tron-360'].module.watchface.lockscreen, 0)
    assert.ok(!fs.existsSync(path.join(t, 'thiet-ke'))); assert.ok(!fs.existsSync(path.join(t, 'assets/tron-360/images/nen/aod1.png')))
  }
  await la('còn sống', 200, goi('GET', '/'))
  console.log(`OK - máy chủ đạt ${n} phép thử`)
} finally {
  p.kill(); p2.kill()
  try { for (const t of fs.readFileSync(giuLai, 'utf8').trim().split('\n')) if (/mat-dong-ho-\w{6}$/.test(t)) fs.rmSync(t, { recursive: true, force: true }) } catch {}
  for (const f of [giuLai, moc]) fs.rmSync(f, { force: true })
}
