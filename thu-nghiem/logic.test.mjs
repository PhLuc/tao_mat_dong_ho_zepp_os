// node thu-nghiem/logic.test.mjs
import assert from 'node:assert/strict'
import fs from 'node:fs'
const goc = new URL('../', import.meta.url)
const load = (f) => import('data:text/javascript;base64,' + fs.readFileSync(new URL('watchface/' + f, goc)).toString('base64'))
const { batteryLevel, batteryStep, cleanPercent, isDaytime, dateLayout } = await load('logic.js')

// mốc pin và hình pin
assert.deepEqual([100, 51, 50, 31, 30, 16, 15, 6, 5, 0].map(batteryLevel), [0, 0, 1, 1, 2, 2, 3, 3, 4, 4])
assert.deepEqual([100, 96, 95, 51, 50, 5, 1, 0].map(batteryStep), [20, 20, 19, 11, 10, 1, 1, 1])

assert.deepEqual([80, '80', 0, -5, 250, 49.6, NaN, null, undefined, 'x', Infinity].map(cleanPercent), [80, 80, 0, 0, 100, 50, null, null, null, null, null])

// ngày / đêm
const tide = (rh, rm, sh, sm) => ({ count: 1, data: [{ sunrise: { hour: rh, minute: rm }, sunset: { hour: sh, minute: sm } }] })
const t = tide(6, 8, 17, 36)
assert.deepEqual([[6, 7], [6, 8], [17, 35], [17, 36], [0, 0], [23, 59]].map(([h, m]) => isDaytime(h, m, t)), [false, true, true, false, false, false])
for (const bad of [undefined, null, {}, { count: 0, data: [] }, { count: 1, data: [{}] }, tide(0, 0, 0, 0), tide(99, 0, 99, 0), tide(18, 0, 6, 0)]) {
  assert.deepEqual([[5, 59], [6, 0], [17, 59], [18, 0]].map(([h, m]) => isDaytime(h, m, bad)), [false, true, true, false])
}

// từng cỡ màn hình: dòng ngày nằm giữa, tên thứ không bị cắt, đủ ảnh, khớp app.json
const app = JSON.parse(fs.readFileSync(new URL('app.json', goc)))
const thietBi = JSON.parse(fs.readFileSync(new URL('trang-tao-qr/thiet-bi.json', goc)))
assert.deepEqual(Object.keys(app.targets), thietBi.map((x) => x.ma))
const ma = thietBi.flatMap((x) => x.nguon)
assert.equal(new Set(ma).size, ma.length, 'một mã thiết bị nằm ở hai cỡ')
for (const x of thietBi) {
  assert.ok(Object.keys(x.mau).length, x.ma + ' không có mẫu nào')
  for (const t in x.mau) assert.ok(x.mau[t].length && x.mau[t].every((n) => x.nguon.includes(n)), t + ': mã thiết bị sai cỡ')
  const { W, H, K, POS, SIZE, WEEK_W, SLOTS } = await load(x.ma + '/kich-thuoc.js')
  assert.deepEqual([W, H], [x.W, x.H])
  assert.deepEqual(app.targets[x.ma].platforms.map((p) => p.deviceSource), x.nguon)
  for (const [week, set, pad] of [['thu', 'ngay', 2], ['thuaod', 'ngayaod', 0]]) {
    const digit = SIZE[set]['0'][0] - pad * 2, slash = SIZE[set].gach[0] - pad * 2, gap = Math.round(9 * K)
    WEEK_W[week].forEach((w) => {
      assert.ok(w <= SIZE[week]['1'][0] - 2, x.ma + ': tên thứ bị cắt')
      const p = dateLayout(POS.date[0], w, SIZE[week]['1'][0] - 2, digit, slash, gap)
      assert.ok(Math.abs((p.day - gap - w + p.year + digit * 4) / 2 - W / 2) <= 1.5, x.ma + ': ngày lệch tâm')
    })
  }
  for (const [s] of SLOTS) assert.ok(POS[s])
  const anh = new URL(`assets/${x.ma}/images/`, goc)
  for (const set in SIZE) for (const n in SIZE[set]) assert.ok(fs.existsSync(new URL(`${set}/${n}.png`, anh)), x.ma + ' thiếu ' + set + '/' + n)
  for (const n of ['nen/ngay1', 'nen/dem1', 'nen/aod1', 'sua/matna100', 'sua/cham', 'preview']) assert.ok(fs.existsSync(new URL(n + '.png', anh)), x.ma + ' thiếu ' + n)
}
console.log(`OK - logic và ${thietBi.length} cỡ màn hình đều đạt`)
