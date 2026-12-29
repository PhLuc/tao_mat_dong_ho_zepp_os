// Xem thử layout ngay trên trang: chạy đúng code của mặt đồng hồ (watchface/chung.js) với một "đồng hồ" tối giản vẽ lên canvas.
// layAnh(tệp) trả về ảnh người dùng đã chọn thay cho ảnh mẫu, hoặc null để dùng ảnh mẫu.
const LV = { ONLY_NORMAL: 1, ONLY_AOD: 2, ONLY_EDIT: 4 }
const ten = (chuoi) => Object.fromEntries(chuoi.split(' ').map((n) => [n, n]))
const LOAI = 'STEP HEART CAL WEATHER_CURRENT UVI SUN_RISE SUN_SET BATTERY HUMIDITY'
const khoAnh = new Map()
const taiAnh = (u) => {
  if (!khoAnh.has(u)) khoAnh.set(u, new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { khoAnh.delete(u); ok(null) }; i.src = u }))
  return khoAnh.get(u)
}
const hai = (n) => String(n).padStart(2, '0')

export const SO_LIEU = {
  thuong: { STEP: 8670, HEART: 86, CAL: 280, WEATHER_CURRENT: 31, UVI: 4, HUMIDITY: 42, SUN_RISE: '06:08', SUN_SET: '17:36' },
  dai: { STEP: 99999, HEART: 188, CAL: 9999, WEATHER_CURRENT: -12, UVI: 11, HUMIDITY: 100, SUN_RISE: '05:48', SUN_SET: '18:58' },
  trong: { STEP: 0, HEART: null, CAL: 0, WEATHER_CURRENT: null, UVI: null, HUMIDITY: null, SUN_RISE: null, SUN_SET: null },
}

const luotVe = new WeakMap()
// chiLop: chỉ vẽ giờ và số liệu trên nền trong suốt.
// Trả về danh sách ô { ma, x, y, w, h, loai, chon: [{ type, ten, khoa }] } để trang xử lý bấm chọn, hoặc null nếu đã có lượt vẽ mới hơn.
export async function ve(canvas, { ma, dem, coAod, s, chon, layAnh, chiLop }) {
  const l = (luotVe.get(canvas) || 0) + 1
  luotVe.set(canvas, l)
  const goc = `/mat/${dem ? 1 : 0}${coAod ? 1 : 0}`
  const [{ taoMat }, co] = await Promise.all([import(`${goc}/chung`), import(`${goc}/${ma}/kich-thuoc`)])
  const widgets = []
  const tao = (type, o) => {
    const w = { type, o: { ...o }, hien: true, setProperty(p, v) { if (p === 'VISIBLE') this.hien = v; else Object.assign(this.o, v) }, getProperty: () => (s.edit[o.edit_id] === undefined ? o.default_type : s.edit[o.edit_id]) }
    widgets.push(w)
    return w
  }
  const gio = (t) => ({ hour: +t.slice(0, 2), minute: +t.slice(3) })
  const nghe = { event: {}, addEventListener() {} }
  const camBien = {
    1: { ...nghe, hour: s.hour, minute: s.minute, day: s.day, week: s.week },
    2: { getForecastWeather: () => ({ tideData: s.SUN_RISE ? { count: 1, data: [{ sunrise: gio(s.SUN_RISE), sunset: gio(s.SUN_SET) }] } : { count: 0, data: [] } }) },
    3: { ...nghe, current: s.BATTERY },
  }
  globalThis.hmUI = {
    show_level: LV, align: { LEFT: 'L', CENTER_H: 'C', RIGHT: 'R' }, prop: ten('VISIBLE MORE CURRENT_TYPE'), createWidget: tao,
    widget: ten('IMG IMG_CLICK FILL_RECT IMG_TIME IMG_DATE IMG_WEEK TEXT_IMG IMG_LEVEL IMG_STATUS WATCHFACE_EDIT_GROUP WATCHFACE_EDIT_MASK WIDGET_DELEGATE'),
    data_type: ten(LOAI + ' SUN_CURRENT'), edit_type: ten(LOAI), system_status: ten('CLOCK DISCONNECT'),
  }
  globalThis.hmSensor = { id: { TIME: 1, WEATHER: 2, BATTERY: 3 }, event: {}, createSensor: (i) => camBien[i] }
  // build() chạy liền một mạch, không chờ gì, nên không bị lượt vẽ khác chen vào
  taoMat({ ...co, AOD_ART: !!layAnh('nen/aod1.png') }).build()

  const { W, H, SIZE } = co, can = LV[{ thuong: 'ONLY_NORMAL', aod: 'ONLY_AOD', sua: 'ONLY_EDIT' }[s.man]], viec = [], o = []
  const rong = (p) => { const [, bo, n] = /^images\/(.+)\/(.+)\.png$/.exec(p); return SIZE[bo][n][0] }
  const dat = (p, x, y) => viec.push([p, x, y])
  const day = (ds, x, y, cach) => { for (const p of ds) { dat(p, x, y); x += rong(p) + cach } }
  let nhan = null, mat = null
  for (const { type, o: w, hien, getProperty } of widgets) {
    if (type === 'WATCHFACE_EDIT_MASK') { mat = w.src; continue }
    if (type === 'WATCHFACE_EDIT_GROUP') {
      const loai = getProperty(), t = w.optional_types.find((q) => q.type === loai) || w.optional_types.find((q) => q.type === w.default_type), dangChon = chon === w.edit_id
      o.push({ ma: w.edit_id, x: w.x, y: w.y, w: w.w, h: w.h, loai: t.type, chon: w.optional_types.map((q) => ({ type: q.type, ten: q.title_en, khoa: /(\w+)\.png$/.exec(q.preview)[1] })) })
      if (s.man !== 'sua') continue
      dat(t.preview, w.x, w.y); dat(dangChon ? w.select_image : w.un_select_image, w.x, w.y)
      if (dangChon) nhan = { p: w.tips_BG, x: w.x + w.tips_x, y: w.y + w.tips_y, chu: t.title_en }
      continue
    }
    if (type === 'IMG_CLICK' || type === 'WIDGET_DELEGATE' || !hien || !(w.show_level & can)) continue
    if (type === 'IMG') dat(w.src, w.x, w.y)
    else if (type === 'IMG_STATUS') { if (s[w.type]) dat(w.src, w.x, w.y) }
    else if (type === 'IMG_LEVEL') dat(w.image_array[Math.min(19, Math.max(0, Math.ceil(s[w.type] / 5) - 1))], w.x, w.y)
    else if (type === 'IMG_WEEK') dat(w.week_en[s.week - 1], w.x, w.y)
    else if (type === 'IMG_TIME') { day([...hai(s.hour)].map((c) => w.hour_array[c]), w.hour_startX, w.hour_startY, w.hour_space); day([...hai(s.minute)].map((c) => w.minute_array[c]), w.minute_startX, w.minute_startY, w.minute_space) }
    else if (type === 'IMG_DATE') for (const [n, v] of [['day', hai(s.day)], ['month', hai(s.month)], ['year', String(s.year)]]) day([...v].map((c) => w[n + '_en_array'][c]), w[n + '_startX'], w[n + '_startY'], w[n + '_space'])
    else if (type === 'TEXT_IMG') {
      const v = s[w.type], ds = v === null ? (w.invalid_image ? [w.invalid_image] : []) : [...String(v)].map((c) => (c === '-' ? w.negative_image : c === ':' ? w.dot_image : w.font_array[c]))
      if (v !== null && w.unit_en) ds.push(w.unit_en)
      const n = ds.reduce((a, p) => a + rong(p), 0) + w.h_space * (ds.length - 1)
      day(ds, w.align_h === 'C' ? Math.round(w.x + (w.w - n) / 2) : w.x, w.y, w.h_space)
    }
  }
  if (s.man === 'sua') viec.unshift([mat, 0, 0])
  if (nhan) dat(nhan.p, nhan.x, nhan.y)
  if (chiLop) for (let i = viec.length; i--; ) if (/nen\/(ngay|dem|aod)1/.test(viec[i][0])) viec.splice(i, 1)
  const anh = await Promise.all(viec.map(([p]) => layAnh(p.slice(7)) || taiAnh(`/mat/anh/${ma}/${p.slice(7)}`)))
  if (l !== luotVe.get(canvas)) return null
  canvas.width = W; canvas.height = H
  const g = canvas.getContext('2d')
  if (!chiLop) { g.fillStyle = '#000'; g.fillRect(0, 0, W, H) }
  viec.forEach(([, x, y], i) => anh[i] && g.drawImage(anh[i], x, y))
  if (nhan) { const [nw, nh] = SIZE.sua.nhan; g.fillStyle = '#000'; g.font = '600 18px "Segoe UI",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(nhan.chu, nhan.x + nw / 2, nhan.y + nh / 2) }
  canvas.dataset.loi = anh.filter((a) => !a).length
  return o
}
