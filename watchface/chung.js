// Phần dùng chung cho mọi cỡ màn hình. Mỗi cỡ có thư mục riêng chứa toạ độ và kích thước ảnh.
import { batteryLevel, batteryStep, cleanPercent, isDaytime, dateLayout } from './logic'
import { BAN_DEM, AOD as CO_AOD } from './tuy-chon'

const R = 'images/'
const TAT = 100100 // loại ô tự đặt: "Off", không hiện gì

function digits(set) {
  const out = []
  for (let i = 0; i < 10; i++) out.push(R + set + '/' + i + '.png')
  return out
}

function weeks(set) {
  const out = []
  for (let i = 1; i <= 7; i++) out.push(R + set + '/' + i + '.png')
  return out
}

// Một widget lỗi thì chỉ mất đúng widget đó, không làm đen cả mặt đồng hồ.
function guard(name, fn) {
  try {
    return fn()
  } catch (e) {
    console.log('[mat-dong-ho] ' + name + ': ' + e)
    return null
  }
}

function make(name, widget, option) {
  return guard(name, () => hmUI.createWidget(hmUI.widget[widget], option))
}

function show(widget, visible) {
  if (widget) guard('visible', () => widget.setProperty(hmUI.prop.VISIBLE, visible))
}

// Thứ tự ở đây là thứ tự trong danh sách chọn trên đồng hồ.
// edit = loại ô có sẵn của Zepp, data = nguồn số liệu của hệ thống, tap = ứng dụng mở ra khi chạm vào ô.
const TYPES = [
  { key: 'step', tap: 'STEP', edit: 'STEP', data: 'STEP', title: 'Steps' },
  { key: 'heart', tap: 'HEART', edit: 'HEART', data: 'HEART', title: 'Heart rate', empty: 'trong' },
  { key: 'cal', tap: 'CAL', edit: 'CAL', data: 'CAL', title: 'Calories' },
  { key: 'temp', tap: 'WEATHER_CURRENT', edit: 'WEATHER_CURRENT', data: 'WEATHER_CURRENT', title: 'Temperature', unit: 'do', empty: 'trong' },
  { key: 'uv', tap: 'WEATHER_CURRENT', edit: 'UVI', data: 'UVI', title: 'UV index', empty: 'trong' },
  { key: 'rise', tap: 'SUN_CURRENT', edit: 'SUN_RISE', data: 'SUN_RISE', title: 'Sunrise', clock: true, empty: 'tronggio' },
  { key: 'set', tap: 'SUN_CURRENT', edit: 'SUN_SET', data: 'SUN_SET', title: 'Sunset', clock: true, empty: 'tronggio' },
  { key: 'bat', tap: 'BATTERY', edit: 'BATTERY', data: 'BATTERY', title: 'Battery', unit: 'phantram' },
  { key: 'hum', tap: 'WEATHER_CURRENT', edit: 'HUMIDITY', data: 'HUMIDITY', title: 'Humidity', unit: 'phantram', empty: 'trong' },
  { key: 'tat', title: 'Off' },
]

export function taoMat(co) {
  const { W, H, K, POS, SLOTS, SIZE, WEEK_W } = co
  const SLOT_W = SIZE.sua.khung[0]
  const SLOT_H = SIZE.sua.khung[1]
  const k = (v) => Math.round(v * K)
  // Bộ ô tự chọn lúc tạo mã có dãy mã riêng, để đồng hồ không áp lại lựa chọn đã nhớ của bản cài trước.
  const EDIT_ID = co.EDIT_ID || 101

  return {
    onInit() {},

    build() {
      const LV = hmUI.show_level
      const NORMAL = LV.ONLY_NORMAL
      const AOD = LV.ONLY_AOD !== undefined ? LV.ONLY_AOD : LV.ONAL_AOD
      const EDIT = LV.ONLY_EDIT

      const time = guard('time', () => hmSensor.createSensor(hmSensor.id.TIME))
      const weather = guard('weather', () => hmSensor.createSensor(hmSensor.id.WEATHER))
      const battery = guard('battery', () => hmSensor.createSensor(hmSensor.id.BATTERY))
      let goodPercent = 100
      const readBattery = () => {
        const percent = battery && guard('batRead', () => cleanPercent(battery.current))
        if (percent !== null && percent !== undefined) goodPercent = percent
        return goodPercent // không đọc được thì giữ số đọc được lần trước
      }

      // ---------- Ảnh nền ----------
      function daytime() {
        if (!BAN_DEM || !time) return true
        const forecast = weather && guard('forecast', () => weather.getForecastWeather())
        return isDaytime(time.hour, time.minute, forecast && forecast.tideData)
      }
      const bgOption = (day) => ({ x: 0, y: 0, w: W, h: H, src: R + 'nen/' + (day ? 'ngay' : 'dem') + '1.png' })
      let dayNow = daytime()
      const bg = make('bg', 'IMG', Object.assign(bgOption(dayNow), { show_level: NORMAL }))

      if (CO_AOD) {
        make('aodBlack', 'FILL_RECT', { x: 0, y: 0, w: W, h: H, color: 0x000000, show_level: AOD })
        // Không có hình AOD thì chỉ còn giờ, ngày và số liệu cơ bản.
        if (co.AOD_ART !== false) {
          make('aodBg', 'IMG', { x: 0, y: 0, w: W, h: H, src: R + 'nen/aod1.png', show_level: AOD })
        }
      }

      // ---------- Giờ ----------
      function clock(set, level) {
        const w = SIZE[set]['0'][0]
        const colon = SIZE[set].haicham[0]
        const y = Math.round(POS.time[1] - SIZE[set]['0'][1] / 2)
        const x = Math.round(POS.time[0] - (w * 4 + colon) / 2)
        const font = digits(set)
        make('time', 'IMG_TIME', {
          hour_zero: 1,
          hour_startX: x,
          hour_startY: y,
          hour_array: font,
          hour_space: 0,
          hour_align: hmUI.align.LEFT,
          minute_zero: 1,
          minute_startX: x + w * 2 + colon,
          minute_startY: y,
          minute_array: font,
          minute_space: 0,
          minute_follow: 0,
          minute_align: hmUI.align.LEFT,
          show_level: level,
        })
        make('colon', 'IMG', { x: x + w * 2, y: y, src: R + set + '/haicham.png', show_level: level })
      }
      clock('gio', NORMAL)
      if (CO_AOD) clock('gioaod', AOD)

      // ---------- Thứ + ngày ----------
      function dateLine(weekSet, set, level) {
        const cell = SIZE[set]['0']
        const pad = set === 'ngay' ? 2 : 0 // viền chừa cho bóng đổ
        const slashW = SIZE[set].gach[0] - pad * 2
        const week = SIZE[weekSet]['1']
        const y = POS.date[1] - Math.floor(cell[1] / 2)
        const font = digits(set)
        const options = () => {
          const today = time && time.week >= 1 && time.week <= 7 ? time.week : 1
          const p = dateLayout(POS.date[0], WEEK_W[weekSet][today - 1], week[0] - 2, cell[0] - pad * 2, slashW, k(9))
          const date = { show_level: level }
          const part = (name, x) => {
            date[name + '_startX'] = x - pad
            date[name + '_startY'] = y
            date[name + '_sc_array'] = font
            date[name + '_tc_array'] = font
            date[name + '_en_array'] = font
            date[name + '_zero'] = 1
            date[name + '_space'] = -2 * pad
            date[name + '_follow'] = 0
            date[name + '_align'] = hmUI.align.LEFT
            date[name + '_is_character'] = false
          }
          part('day', p.day)
          part('month', p.month)
          part('year', p.year)
          const names = weeks(weekSet)
          return {
            date: date,
            week: { x: p.week, y: y, week_en: names, week_tc: names, week_sc: names, show_level: level },
            slash1: { x: p.slash1 - pad, y: y, src: R + set + '/gach.png', show_level: level },
            slash2: { x: p.slash2 - pad, y: y, src: R + set + '/gach.png', show_level: level },
          }
        }
        const o = options()
        const parts = {
          week: make('week', 'IMG_WEEK', o.week),
          slash1: make('slash', 'IMG', o.slash1),
          slash2: make('slash', 'IMG', o.slash2),
          date: make('date', 'IMG_DATE', o.date),
        }
        // Tên thứ dài ngắn khác nhau nên sang ngày mới phải căn giữa lại.
        return () => {
          const next = options()
          for (const n in parts) {
            if (parts[n]) guard('moveDate', () => parts[n].setProperty(hmUI.prop.MORE, next[n]))
          }
        }
      }
      const moveDates = [dateLine('thu', 'ngay', NORMAL)]
      if (CO_AOD) moveDates.push(dateLine('thuaod', 'ngayaod', AOD))

      // ---------- Pin: hình đầy theo phần trăm, màu theo mức ----------
      const batteryWatchers = []
      function textFont(set, unit) {
        const pad = set.indexOf('aod') === 0 ? 0 : 2
        const font = { font_array: digits(set), h_space: -2 * pad }
        if (unit) {
          const img = R + set + '/' + unit + '.png'
          font.unit_sc = img
          font.unit_tc = img
          font.unit_en = img
        }
        return font
      }
      function batteryNumbers(sets, option) {
        const views = sets.map((set) => make('batText', 'TEXT_IMG', Object.assign({}, option, textFont(set, 'phantram'))))
        return (percent) => {
          const lv = batteryLevel(percent)
          const active = lv === 2 ? 1 : lv === 3 || (lv === 4 && sets[0] === 'aod') ? 2 : 0
          views.forEach((v, i) => show(v, i === active))
        }
      }

      // ---------- Ô thông tin ----------
      function drawData(type, cx, cy) {
        const iconSize = SIZE.icon[type.key === 'bat' ? 'pin20' : type.key]
        const iconX = Math.round(cx - iconSize[0] / 2)
        const iconY = Math.round(cy - 14.5 * K - iconSize[1] / 2)
        const text = {
          x: cx - k(55),
          y: cy - 3,
          w: k(55) * 2,
          h: SIZE.so['0'][1],
          align_h: hmUI.align.CENTER_H,
          type: hmUI.data_type[type.data],
          padding: !!type.clock,
          show_level: NORMAL,
        }
        if (type.key === 'bat') {
          const pill = make('batPill', 'IMG', {
            x: Math.round(cx - SIZE.nen.pindo[0] / 2),
            y: cy - SLOT_H / 2 - 3,
            src: R + 'nen/pindo.png',
            show_level: NORMAL,
          })
          const iconOption = (percent) => ({
            x: iconX,
            y: iconY,
            w: iconSize[0],
            h: iconSize[1],
            src: R + 'icon/pin' + batteryStep(percent) + '.png',
          })
          const icon = make('batIcon', 'IMG', Object.assign(iconOption(readBattery()), { show_level: NORMAL }))
          const recolor = batteryNumbers(['so', 'sovang', 'sodo'], text)
          batteryWatchers.push((percent) => {
            show(pill, batteryLevel(percent) === 4)
            if (icon) guard('batSrc', () => icon.setProperty(hmUI.prop.MORE, iconOption(percent)))
            recolor(percent)
          })
          return
        }
        make('icon', 'IMG', { x: iconX, y: iconY, src: R + 'icon/' + type.key + '.png', show_level: NORMAL })
        const option = Object.assign(text, textFont('so', type.unit))
        option.negative_image = R + 'so/am.png'
        if (type.clock) option.dot_image = R + 'so/haicham.png'
        if (type.empty) option.invalid_image = R + 'so/' + type.empty + '.png'
        make('text ' + type.key, 'TEXT_IMG', option)
      }

      const editTypes = TYPES.map((t, i) => {
        const id = t.edit && hmUI.edit_type ? hmUI.edit_type[t.edit] : undefined
        return {
          type: t.key === 'tat' ? TAT : id !== undefined ? id : 100001 + i,
          preview: R + 'sua/' + t.key + '.png',
          title_sc: t.title,
          title_tc: t.title,
          title_en: t.title,
        }
      })
      const indexOf = (key) => TYPES.map((t) => t.key).indexOf(key)
      const label = SIZE.sua.nhan

      const chosen = SLOTS.map((slot, i) => {
        const cx = POS[slot[0]][0]
        const cy = POS[slot[0]][1]
        const x = cx - SLOT_W / 2
        const y = cy - SLOT_H / 2
        const fallback = indexOf(slot[1])
        const tipX = Math.min(Math.max(Math.round(cx - label[0] / 2), k(24)), W - k(24) - label[0])
        const group = make('edit ' + slot[0], 'WATCHFACE_EDIT_GROUP', {
          edit_id: EDIT_ID + i,
          x: x,
          y: y,
          w: SLOT_W,
          h: SLOT_H,
          select_image: R + 'sua/khungchon.png',
          un_select_image: R + 'sua/khung.png',
          default_type: editTypes[fallback].type,
          optional_types: editTypes,
          count: editTypes.length,
          select_list: {
            title_font_size: 34,
            title_align_h: hmUI.align.CENTER_H,
            list_item_vspace: 8,
            list_tips_text_font_size: 32,
            list_tips_text_align_h: hmUI.align.LEFT,
          },
          // Đồng hồ viết tên ô bằng chữ đen, nên ảnh nhãn phải có nền sáng.
          tips_BG: R + 'sua/nhan.png',
          tips_x: tipX - x,
          // nhãn nằm dưới các ô ở nửa trên, nằm trên các ô ở nửa dưới
          tips_y: cy < H / 2 ? SLOT_H + 6 : -label[1] - 6,
          tips_width: label[0],
          tips_margin: 8,
        })
        const current = group && guard('editType', () => group.getProperty(hmUI.prop.CURRENT_TYPE))
        for (let n = 0; n < editTypes.length; n++) {
          if (editTypes[n].type === current) return n
        }
        return fallback
      })
      make('mask', 'WATCHFACE_EDIT_MASK', { x: 0, y: 0, w: W, h: H, src: R + 'sua/matna100.png', show_level: EDIT })

      const shown = []
      chosen.forEach((n, i) => {
        if (TYPES[n].key !== 'tat') shown.push([TYPES[n], POS[SLOTS[i][0]]])
      })
      shown.forEach((s) => drawData(s[0], s[1][0], s[1][1]))

      // ---------- Chạm để mở ứng dụng ----------
      // Tạo sau cùng để nằm trên hình và số. Ảnh trong suốt nên không đổi giao diện.
      shown.forEach((s) => {
        make('tap ' + s[0].key, 'IMG_CLICK', {
          x: s[1][0] - SLOT_W / 2,
          y: s[1][1] - SLOT_H / 2,
          w: SLOT_W,
          h: SLOT_H,
          src: R + 'sua/cham.png',
          type: hmUI.data_type[s[0].tap],
          show_level: NORMAL,
        })
      })

      // ---------- Hàng số liệu của màn hình luôn bật ----------
      if (CO_AOD) {
        const cx = POS.aodrow[0]
        const cy = POS.aodrow[1]
        const iconY = cy - Math.floor(SIZE.iconaod.step[1] / 2)
        const text = (x, w, data) => ({
          x: cx + k(x),
          y: cy - Math.floor(SIZE.aod['0'][1] / 2),
          w: k(w),
          h: SIZE.aod['0'][1],
          align_h: hmUI.align.LEFT,
          type: hmUI.data_type[data],
          show_level: AOD,
        })
        make('aodStepIcon', 'IMG', { x: cx - k(131), y: iconY, src: R + 'iconaod/step.png', show_level: AOD })
        make('aodStep', 'TEXT_IMG', Object.assign(text(-105, 72, 'STEP'), textFont('aod')))
        make('aodHeartIcon', 'IMG', { x: cx - k(32), y: iconY, src: R + 'iconaod/heart.png', show_level: AOD })
        make('aodHeart', 'TEXT_IMG', Object.assign(text(-6, 48, 'HEART'), textFont('aod'), { invalid_image: R + 'aod/trong.png' }))
        const images = []
        for (let i = 1; i <= 20; i++) images.push(R + 'iconaod/pin' + i + '.png')
        // Ở AOD để hệ thống tự đổi hình, vì code có thể không chạy khi màn hình nghỉ.
        make('aodBatIcon', 'IMG_LEVEL', {
          x: cx + k(44),
          y: iconY,
          image_array: images,
          image_length: images.length,
          type: hmUI.data_type.BATTERY,
          show_level: AOD,
        })
        batteryWatchers.push(batteryNumbers(['aod', 'aodvang', 'aoddo'], text(72, 68, 'BATTERY')))
      }

      // ---------- Trạng thái ----------
      function status(name, type, file, at, level) {
        const s = SIZE[file[0]][file[1]]
        make(name, 'IMG_STATUS', {
          x: Math.round(at[0] - s[0] / 2),
          y: Math.round(at[1] - s[1] / 2),
          type: hmUI.system_status[type],
          src: R + file[0] + '/' + file[1] + '.png',
          show_level: level,
        })
      }
      status('disconnect', 'DISCONNECT', ['icon', 'matketnoi'], POS.off, NORMAL)
      status('alarm', 'CLOCK', ['icon', 'baothuc'], POS.alarm, NORMAL)
      if (CO_AOD) status('disconnectAod', 'DISCONNECT', ['iconaod', 'matketnoi'], POS.off, AOD)

      // ---------- Cập nhật ----------
      let lastPercent = -1
      function updateBattery() {
        const percent = readBattery()
        if (percent === lastPercent) return
        lastPercent = percent
        batteryWatchers.forEach((fn) => fn(percent))
      }
      const today = () => (time ? time.day + '/' + time.week : '')
      let lastDay = today()
      function update() {
        const day = daytime()
        if (day !== dayNow && bg) {
          dayNow = day
          guard('bgSrc', () => bg.setProperty(hmUI.prop.MORE, bgOption(day)))
        }
        if (today() !== lastDay) {
          lastDay = today()
          moveDates.forEach((fn) => fn())
        }
        updateBattery()
      }
      update()

      if (time) {
        guard('minute', () => time.addEventListener(time.event.MINUTEEND, update))
        guard('dayChange', () => time.addEventListener(time.event.DAYCHANGE, update))
      }
      if (battery) guard('batEvent', () => battery.addEventListener(hmSensor.event.CHANGE, updateBattery))
      make('delegate', 'WIDGET_DELEGATE', { resume_call: update })
    },

    onDestroy() {},
  }
}
