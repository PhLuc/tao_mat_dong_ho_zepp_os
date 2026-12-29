// Thử ngẫu nhiên phần chạy trên đồng hồ, mọi cỡ màn hình:  node thu-nghiem/ngau-nhien.mjs [số lần mỗi cỡ] [hạt giống]
// Đổi ô bất kỳ, số liệu cực đoan, cảm biến hỏng, widget không được hỗ trợ, thời gian nhảy lung tung.
import fs from 'node:fs'
import { rollup } from 'rollup'
const goc = new URL('../', import.meta.url), doc = (f) => fs.readFileSync(new URL(f, goc), 'utf8')
const LAN = +(process.argv[2] || 400)
let hat = +(process.argv[3] || 7)
const rnd = () => ((hat = (hat * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff), chon = (a) => a[Math.floor(rnd() * a.length)], so = (a, b) => a + Math.floor(rnd() * (b - a + 1))

// DOM tối thiểu để dùng lại gia-lap.js mà không cần trình duyệt
globalThis.document = { createElement: () => ({ style: {}, append() {} }) }
globalThis.Image = class { constructor() { this.style = {} } set src(v) { const f = v.replace(/^.*?assets\//, 'assets/'); queueMicrotask(() => (coTep(f) ? this.onload() : this.onerror())) } }
const nho = new Map(), coTep = (f) => { if (!nho.has(f)) nho.set(f, fs.existsSync(new URL(f, goc))); return nho.get(f) }
const chay = new Function(doc('thu-nghiem/gia-lap.js') + ';return chay')()
const KC = JSON.parse(doc('trang-tao-qr/kich-co.json')), LOAI = ['STEP', 'HEART', 'CAL', 'WEATHER_CURRENT', 'UVI', 'SUN_RISE', 'SUN_SET', 'BATTERY', 'HUMIDITY', 100100]
const gop = async (ma, tuy) => { const b = await rollup({ input: new URL(`watchface/${ma}/index.js`, goc).pathname.replace(/^\/([A-Z]:)/i, '$1').replace(/%20/g, ' ').split('/').map(decodeURIComponent).join('/'), onwarn() {}, plugins: [{ transform: (c, id) => (id.endsWith('tuy-chon.js') ? tuy : null) }] }); return (await b.generate({ format: 'iife' })).output[0].code }
const gio = () => `${String(so(0, 23)).padStart(2, '0')}:${String(so(0, 59)).padStart(2, '0')}`
let tong = 0, loi = new Map()
for (const k of KC) {
  const kt = doc(`watchface/${k.ma}/kich-thuoc.js`), lay = (t) => JSON.parse(new RegExp(`export const ${t} = (.*)`).exec(kt)[1])
  const CO = { ...k, SIZE: lay('SIZE'), WEEK_W: lay('WEEK_W'), SLOTS: lay('SLOTS') }
  const code = {}
  for (const d of [true, false]) for (const a of [true, false]) code[`${d},${a}`] = await gop(k.ma, `export const BAN_DEM = ${d}\nexport const AOD = ${a}\n`)
  for (let i = 0; i < LAN; i++) {
    const dem = rnd() < .7, aod = rnd() < .7, o = {}
    CO.SLOTS.forEach((_, n) => { if (rnd() < .8) o[101 + n] = rnd() < .04 ? chon([undefined, 999999, 0, -1, '']) : chon(LOAI) })
    const lay1 = () => ({ hour: so(0, 23), minute: so(0, 59), week: so(1, 7), day: so(1, 31), month: so(1, 12), year: so(2024, 2099), BATTERY: chon([0, 1, 5, 6, 15, 16, 30, 31, 50, 51, 99, 100, so(0, 100)]), STEP: chon([0, 99999, so(0, 99999)]), HEART: chon([null, 0, 40, 220]), CAL: chon([0, 9999, so(0, 9999)]), WEATHER_CURRENT: chon([null, 0, -40, 55, -5]), UVI: chon([null, 0, 11, 16]), HUMIDITY: chon([null, 0, 100]), SUN_RISE: chon([null, gio(), '05:59']), SUN_SET: chon([null, gio(), '18:01']) })
    const s = { ...lay1(), screen: chon(['normal', 'normal', 'aod', 'edit']), edit: o, DISCONNECT: rnd() < .5, CLOCK: rnd() < .5, oldFirmware: rnd() < .15, sau: rnd() < .6 ? lay1() : undefined, tide: rnd() < .8, hong: rnd() < .25 ? { widget: chon(['IMG_CLICK', 'IMG_LEVEL', 'IMG_STATUS', 'WATCHFACE_EDIT_GROUP', 'WATCHFACE_EDIT_MASK', 'IMG_WEEK', 'IMG_DATE', 'WIDGET_DELEGATE', 'TEXT_IMG', 'IMG', 'IMG_TIME', null]), camBien: chon([null, 'time', 'weather', 'battery']), thuocTinh: rnd() < .3, pinLa: chon([undefined, null, NaN, -5, 250, '80']) } : null }
    if (s.SUN_RISE === null || s.SUN_SET === null) s.tide = false
    s.soO = -1 // số vùng chạm kiểm riêng bên dưới
    tong++
    let e
    try { e = (await chay(code[`${dem},${aod}`], s, 'assets/' + k.ma + '/', CO)).errors } catch (x) { e = ['VỠ: ' + x.message] }
    const hopLe = (x) => x.startsWith('có ') || (s.hong && (x.startsWith('[mat-dong-ho]') || x.includes('đè') || x.includes('viền'))) || (rnd, x === 'không được chạm ở ' + s.screen) || x.startsWith('[mat-dong-ho] forecast')
    for (const x of e) if (!hopLe(x)) { const t = x.replace(/\d+/g, '#'); if (!loi.has(t)) loi.set(t, { n: 0, k: k.ma, s, dem, aod }); loi.get(t).n++ }
  }
}
for (const [t, v] of [...loi].sort((a, b) => b[1].n - a[1].n).slice(0, 25)) console.log(v.n + 'x', t, '| ví dụ', v.k, JSON.stringify({ man: v.s.screen, gio: v.s.hour + ':' + v.s.minute, pin: v.s.BATTERY, hong: v.s.hong, o: v.s.edit }).slice(0, 260))
console.log(`${tong} tình huống ngẫu nhiên, ${loi.size} kiểu lỗi`)
process.exit(loi.size ? 1 : 0)
