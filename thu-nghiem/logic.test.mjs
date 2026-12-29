// node thu-nghiem/logic.test.mjs
import assert from 'node:assert/strict'
import fs from 'node:fs'
// nạp file ESM của mặt đồng hồ mà không cần cấu hình thêm
const load = (f) => import('data:text/javascript;base64,' + fs.readFileSync(new URL('../watchface/' + f, import.meta.url)).toString('base64'))
const { batteryLevel, batterySteps, isDaytime, dateLayout } = await load('logic.js')
const { POS, SIZE, WEEK_W, BG_COUNT, AOD_ART } = await load('kich-thuoc.js')

// mốc pin
assert.deepEqual([100, 51, 50, 31, 30, 16, 15, 6, 5, 0].map(batteryLevel), [0, 0, 1, 1, 2, 2, 3, 3, 4, 4])
assert.deepEqual(batterySteps(), [4, 3, 3, 2, 2, 2, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0])

// ngày / đêm
const tide = (rh, rm, sh, sm) => ({ count: 1, data: [{ sunrise: { hour: rh, minute: rm }, sunset: { hour: sh, minute: sm } }] })
const t = tide(6, 8, 17, 36)
assert.deepEqual([[6, 7], [6, 8], [17, 35], [17, 36], [0, 0], [23, 59]].map(([h, m]) => isDaytime(h, m, t)), [false, true, true, false, false, false])
for (const bad of [undefined, null, {}, { count: 0, data: [] }, { count: 1, data: [{}] }, tide(0, 0, 0, 0), tide(99, 0, 99, 0), tide(18, 0, 6, 0)]) {
  assert.deepEqual([[5, 59], [6, 0], [17, 59], [18, 0]].map(([h, m]) => isDaytime(h, m, bad)), [false, true, true, false])
}

// dòng ngày nằm giữa và không chạm viền tròn, đủ 7 thứ
for (const [week, set, pad] of [['thu', 'ngay', 2], ['thuaod', 'ngayaod', 0]]) {
  const digit = SIZE[set]['0'][0] - pad * 2, slash = SIZE[set].gach[0] - pad * 2
  WEEK_W[week].forEach((w, i) => {
    assert.ok(w <= SIZE[week]['1'][0] - 2, 'tên thứ bị cắt: ' + i)
    const p = dateLayout(POS.date[0], w, SIZE[week]['1'][0] - 2, digit, slash, 9)
    const left = p.day - 9 - w, right = p.year + digit * 4
    assert.ok(Math.abs((left + right) / 2 - 240) <= 1, 'lệch tâm')
    for (const x of [left, right]) assert.ok(Math.hypot(x - 240, POS.date[1] - 7 - 240) < 236, 'sát viền ' + i)
  })
}

// mọi ảnh mà code nhắc tới đều tồn tại
const root = new URL('../assets/balance-2/', import.meta.url)
for (const set of Object.keys(SIZE)) for (const n of Object.keys(SIZE[set])) assert.ok(fs.existsSync(new URL(`images/${set}/${n}.png`, root)), set + '/' + n)
for (let i = 1; i <= BG_COUNT; i++) {
  for (const n of ['ngay', 'dem']) assert.ok(fs.existsSync(new URL(`images/nen/${n}${i}.png`, root)))
  assert.equal(fs.existsSync(new URL(`images/nen/aod${i}.png`, root)), AOD_ART[i - 1], 'hình AOD không khớp ảnh ' + i)
}
assert.equal(AOD_ART.length, BG_COUNT)
console.log('OK - tất cả phép thử logic đều đạt')
