// Giả lập tối thiểu phần hmUI/hmSensor của Zepp OS để chạy đúng code mặt đồng hồ trong trình duyệt.
// Đây KHÔNG phải trình giả lập chính thức: chỉ dùng để kiểm tra vị trí, số liệu và logic.
function chay(code, tinhHuong, root, CO) {
  const { W: RONG, H: CAO, bo: BO, SIZE } = CO, cx = RONG / 2, cy = CAO / 2
  const s = Object.assign({ screen: 'normal', hour: 10, minute: 9, day: 28, month: 12, year: 2026, week: 1, STEP: 8670, HEART: 86, CAL: 280, WEATHER_CURRENT: 31, UVI: 4, BATTERY: 75, HUMIDITY: 42, SUN_RISE: '06:08', SUN_SET: '17:36', DISCONNECT: false, CLOCK: false, edit: {}, tide: true }, tinhHuong)
  const errors = [], widgets = [], listeners = {}
  const LV = { ONLY_NORMAL: 1, ONAL_AOD: 2, ONLY_AOD: 2, ONLY_EDIT: 4 }
  const names = (list) => Object.fromEntries(list.split(' ').map((n) => [n, n]))
  const strict = (o, label) => new Proxy(o, { get: (t, k) => { if (typeof k === 'string' && !(k in t)) errors.push(label + '.' + k + ' không có'); return t[k] } })
  const types = 'STEP HEART CAL BATTERY UVI WEATHER_CURRENT SUN_RISE SUN_SET HUMIDITY', taps = []
  const mk = (type, o) => {
    if (type === undefined) throw new Error('widget không tồn tại')
    if (s.hong && s.hong.widget === type) throw new Error('đồng hồ không hỗ trợ ' + type)
    const w = { type, o: Object.assign({}, o), visible: true, setProperty(p, v) { if (s.hong && s.hong.thuocTinh) throw new Error('setProperty hỏng'); if (p === 'VISIBLE') this.visible = v; else if (p === 'MORE') Object.assign(this.o, v); else errors.push('setProperty ' + p) }, getProperty(p) { if (type === 'WATCHFACE_EDIT_BG') return s.edit.bg || o.default_id; return s.edit[o.edit_id] !== undefined ? s.edit[o.edit_id] : o.default_type } }
    widgets.push(w); return w
  }
  const hmUI = { show_level: LV, widget: strict(names('IMG IMG_CLICK FILL_RECT IMG_TIME IMG_DATE IMG_WEEK TEXT_IMG IMG_LEVEL IMG_STATUS WATCHFACE_EDIT_GROUP WATCHFACE_EDIT_BG WATCHFACE_EDIT_MASK WATCHFACE_EDIT_FG_MASK WIDGET_DELEGATE'), 'widget'), align: { LEFT: 'L', CENTER_H: 'C', RIGHT: 'R' }, prop: strict(names('VISIBLE MORE CURRENT_TYPE'), 'prop'), data_type: strict(names(types + ' SUN_CURRENT'), 'data_type'), edit_type: s.oldFirmware ? names('STEP HEART CAL BATTERY UVI HUMIDITY') : names(types), system_status: strict(names('CLOCK DISCONNECT DISTURB LOCK'), 'system_status'), createWidget: mk }
  const time = { get hour() { return s.hour }, get minute() { return s.minute }, get day() { return s.day }, get week() { return s.week }, event: { MINUTEEND: 'min', DAYCHANGE: 'day' }, addEventListener: (e, f) => (listeners[e] = f) }
  const hm = (t) => ({ hour: +t.slice(0, 2), minute: +t.slice(3) })
  const weather = { getForecastWeather() { if (s.weatherCrash) throw new Error('chưa có thời tiết'); return s.tide ? { tideData: { count: 1, data: [{ sunrise: hm(s.SUN_RISE), sunset: hm(s.SUN_SET) }] } } : { tideData: { count: 0, data: [] } } } }
  const battery = { get current() { return s.hong && 'pinLa' in s.hong ? s.hong.pinLa : s.BATTERY }, addEventListener: (e, f) => (listeners.bat = f) }
  const hmSensor = { id: { TIME: 1, WEATHER: 2, BATTERY: 3 }, event: { CHANGE: 'c' }, createSensor: (i) => { if (s.hong && s.hong.camBien === [0, 'time', 'weather', 'battery'][i]) throw new Error('cảm biến hỏng'); return [0, time, weather, battery][i] } }
  let face
  const log = { log: (m) => errors.push(String(m)) }
  new Function('hmUI', 'hmSensor', 'WatchFace', 'console', code)(hmUI, hmSensor, (f) => (face = f), log)
  face.onInit(); face.build()
  if (tinhHuong.sau) { Object.assign(s, tinhHuong.sau); listeners.min && listeners.min(); listeners.bat && listeners.bat() }   // thời gian trôi sau khi đã dựng xong

  const box = document.createElement('div'); box.style.cssText = `position:relative;width:${RONG}px;height:${CAO}px;border-radius:${BO}px;overflow:hidden;background:#000`
  const jobs = [], rects = []
  const im = (src, x, y, z) => { const e = new Image(); e.style.cssText = `position:absolute;left:${x}px;top:${y}px`; e.src = root + src; jobs.push(new Promise((ok) => { e.onload = ok; e.onerror = () => { errors.push('thiếu ảnh ' + src); ok() } })); box.append(e); return e }
  const need = LV[{ normal: 'ONLY_NORMAL', aod: 'ONLY_AOD', edit: 'ONLY_EDIT' }[s.screen]]
  const W = (src) => { const [, set, n] = src.match(/images\/(.+)\/(.+)\.png/); return SIZE[set][n][0] }
  const run = (list, x, y, space, name) => { const x0 = x; for (const p of list) { im(p, x, y); x += W(p) + space } if (name) { const [, set, n] = list[0].match(/images\/(.+)\/(.+)\.png/), h = SIZE[set][n][1], l = Math.max(4, h * .16); rects.push({ name, x: x0 - space / 2, y: y + l, r: x - space / 2, b: y + h - l }) } }
  const len = (list, space) => list.reduce((n, p) => n + W(p), 0) + space * (list.length - 1)
  const pad2 = (n) => String(n).padStart(2, '0')
  const editing = s.screen === 'edit'
  const later = []
  for (const w of widgets) {
    const o = w.o, edit = w.type.startsWith('WATCHFACE_EDIT')
    if (w.type === 'WIDGET_DELEGATE') continue
    if (edit) {
      if (!editing) continue
      if (w.type === 'WATCHFACE_EDIT_BG') im(o.bg_config[w.getProperty() - 1].preview, 0, 0)
      else if (w.type === 'WATCHFACE_EDIT_GROUP') later.push(() => { const t = o.optional_types.find((t) => t.type === w.getProperty()) || o.optional_types.find((t) => t.type === o.default_type); im(t.preview, o.x, o.y); const on = o.edit_id === (s.selected || 103); im(on ? o.select_image : o.un_select_image, o.x, o.y); if (on) { im(o.tips_BG, o.x + o.tips_x, o.y + o.tips_y); const d = document.createElement('div'); d.textContent = t.title_en; d.style.cssText = `position:absolute;left:${o.x + o.tips_x}px;top:${o.y + o.tips_y}px;width:${o.tips_width}px;text-align:center;color:#000;font:600 18px/36px sans-serif`; box.append(d) } })
      else later.unshift(() => im(o.src, 0, 0))
      continue
    }
    if (o.show_level === undefined) errors.push(w.type + ' thiếu show_level')
    if (!(o.show_level & need) || !w.visible) continue
    if (w.type === 'IMG_CLICK') { im(o.src, o.x, o.y); taps.push(o); if (s.hienChamVao) { const d = document.createElement('div'); d.textContent = o.type; d.style.cssText = `position:absolute;left:${o.x}px;top:${o.y}px;width:${o.w}px;height:${o.h}px;box-sizing:border-box;border:2px solid #4cf;border-radius:12px;background:rgba(0,60,90,.75);color:#fff;font:700 10px/60px sans-serif;text-align:center`; later.push(() => box.append(d)) } }
    else if (w.type === 'IMG') im(o.src, o.x, o.y)
    else if (w.type === 'IMG_STATUS') { if (s[o.type]) im(o.src, o.x, o.y) }
    else if (w.type === 'IMG_LEVEL') im(o.image_array[Math.min(19, Math.max(0, Math.ceil(s[o.type] / 5) - 1))], o.x, o.y)
    else if (w.type === 'IMG_WEEK') { im(o.week_en[s.week - 1], o.x, o.y); const set = o.week_en[0].match(/images\/(.+)\//)[1]; rects.push({ name: 'thứ', x: o.x + W(o.week_en[0]) - 2 - CO.WEEK_W[set][s.week - 1], y: o.y + 4, r: o.x + W(o.week_en[0]) - 2, b: o.y + SIZE[set]['1'][1] - 4 }) }
    else if (w.type === 'IMG_TIME') { const t = pad2(s.hour) + pad2(s.minute); run([...t.slice(0, 2)].map((c) => o.hour_array[c]), o.hour_startX, o.hour_startY, o.hour_space, 'giờ'); run([...t.slice(2)].map((c) => o.minute_array[c]), o.minute_startX, o.minute_startY, o.minute_space, 'phút') }
    else if (w.type === 'IMG_DATE') for (const [k, v] of [['day', pad2(s.day)], ['month', pad2(s.month)], ['year', String(s.year)]]) run([...v].map((c) => o[k + '_en_array'][c]), o[k + '_startX'], o[k + '_startY'], o[k + '_space'], 'ngày ' + k)
    else if (w.type === 'TEXT_IMG') {
      const v = s[o.type]; let list
      if (v === null) list = o.invalid_image ? [o.invalid_image] : []
      else { list = [...String(v)].map((c) => (c === '-' ? o.negative_image : c === ':' ? o.dot_image : o.font_array[c])); if (o.unit_en) list.push(o.unit_en) }
      const n = len(list, o.h_space); if (n > o.w) errors.push(`${o.type} rộng ${n} > ${o.w}`)
      run(list, o.align_h === 'C' ? Math.round(o.x + (o.w - n) / 2) : o.x, o.y, o.h_space, o.type)
    }
  }
  later.forEach((f) => f())
  // số liệu không được đè nhau, không ra ngoài phần màn hình bo tròn
  const ngoai = (x, y) => { const dx = Math.max(0, Math.abs(x - cx) - (cx - BO)), dy = Math.max(0, Math.abs(y - cy) - (cy - BO)); return Math.hypot(dx, dy) > BO - 2 || Math.abs(x - cx) > cx - 1 || Math.abs(y - cy) > cy - 1 }
  for (const a of rects) { if ([[a.x, a.y], [a.r, a.y], [a.x, a.b], [a.r, a.b]].some(([x, y]) => ngoai(x, y))) errors.push(a.name + ' chạm viền'); for (const b of rects) if (a !== b && a.x < b.r - .5 && b.x < a.r - .5 && a.y < b.b && b.y < a.b) errors.push(a.name + ' đè ' + b.name) }
  if (s.screen === 'normal') {
    if (s.soO !== -1 && taps.length !== (s.soO === undefined ? CO.SLOTS.length : s.soO)) errors.push('có ' + taps.length + ' vùng chạm')
    for (const a of taps) for (const b of taps) if (a !== b && a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h) errors.push('vùng chạm đè nhau')
    if (s.tapMong && taps.map((t) => t.type).join() !== s.tapMong) errors.push('chạm sai: ' + taps.map((t) => t.type).join())
    if (s.nenMong && !widgets.some((w) => w.type === 'IMG' && w.o.show_level === 1 && w.o.src.includes('nen/' + s.nenMong))) errors.push('sai nền')
    if (s.pinMong && !widgets.some((w) => w.visible && w.type === 'IMG' && w.o.src === 'images/icon/' + s.pinMong + '.png')) errors.push('sai icon pin')
  } else if (taps.length) errors.push('không được chạm ở ' + s.screen)
  if (s.khongAod && widgets.some((w) => w.o.show_level & 2)) errors.push('vẫn còn hình ở AOD')
  return Promise.all(jobs).then(() => ({ box, errors }))
}
