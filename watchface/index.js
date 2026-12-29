import { POS, SIZE, WEEK_W, BG_COUNT, AOD_ART } from './kich-thuoc'
import { batteryLevel, batterySteps, isDaytime, dateLayout } from './logic'

const R = 'images/'
const SLOT_W = 90
const SLOT_H = 60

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
    console.log('[hai-dua] ' + name + ': ' + e)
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
]
const SLOTS = [
  ['s1', 'temp'],
  ['s2', 'uv'],
  ['s3', 'step'],
  ['s4', 'heart'],
  ['s5', 'cal'],
  ['s6', 'rise'],
  ['s7', 'bat'],
  ['s8', 'set'],
]

WatchFace({
  onInit() {},

  build() {
    const LV = hmUI.show_level
    const NORMAL = LV.ONLY_NORMAL
    const AOD = LV.ONLY_AOD !== undefined ? LV.ONLY_AOD : LV.ONAL_AOD
    const EDIT = LV.ONLY_EDIT

    const time = guard('time', () => hmSensor.createSensor(hmSensor.id.TIME))
    const weather = guard('weather', () => hmSensor.createSensor(hmSensor.id.WEATHER))
    const battery = guard('battery', () => hmSensor.createSensor(hmSensor.id.BATTERY))

    // ---------- Ảnh nền ----------
    let bgId = 1
    if (BG_COUNT > 1) {
      const config = []
      for (let i = 1; i <= BG_COUNT; i++) {
        config.push({ id: i, preview: R + 'nen/ngay' + i + '.png', path: R + 'nen/ngay' + i + '.png' })
      }
      const editBg = make('editBg', 'WATCHFACE_EDIT_BG', {
        edit_id: 100,
        x: 0,
        y: 0,
        bg_config: config,
        count: BG_COUNT,
        default_id: 1,
        fg: R + 'sua/trongsuot.png',
        tips_x: 165,
        tips_y: 400,
        tips_bg: R + 'sua/nhan.png',
        show_level: NORMAL | EDIT,
      })
      const chosen = editBg && guard('bgType', () => editBg.getProperty(hmUI.prop.CURRENT_TYPE))
      if (chosen >= 1 && chosen <= BG_COUNT) bgId = chosen
    }

    function daytime() {
      if (!time) return true
      const forecast = weather && guard('forecast', () => weather.getForecastWeather())
      return isDaytime(time.hour, time.minute, forecast && forecast.tideData)
    }
    const bgPath = (day) => R + 'nen/' + (day ? 'ngay' : 'dem') + bgId + '.png'
    let dayNow = daytime()
    const bg = make('bg', 'IMG', { x: 0, y: 0, w: 480, h: 480, src: bgPath(dayNow), show_level: NORMAL })

    make('aodBlack', 'FILL_RECT', { x: 0, y: 0, w: 480, h: 480, color: 0x000000, show_level: AOD })
    // Nét vẽ chỉ có với ảnh mặc định. Ảnh khác thì AOD chỉ còn giờ, ngày và số liệu cơ bản.
    if (AOD_ART[bgId - 1]) {
      make('aodBg', 'IMG', { x: 0, y: 0, w: 480, h: 480, src: R + 'nen/aod' + bgId + '.png', show_level: AOD })
    }

    // ---------- Giờ ----------
    function clock(set, level) {
      const w = SIZE[set]['0'][0]
      const colon = SIZE[set].haicham[0]
      const y = POS.time[1] - SIZE[set]['0'][1] / 2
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
    clock('gioaod', AOD)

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
        const p = dateLayout(POS.date[0], WEEK_W[weekSet][today - 1], week[0] - 2, cell[0] - pad * 2, slashW, 9)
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
        for (const k in parts) {
          if (parts[k]) guard('moveDate', () => parts[k].setProperty(hmUI.prop.MORE, next[k]))
        }
      }
    }
    const moveNormalDate = dateLine('thu', 'ngay', NORMAL)
    const moveAodDate = dateLine('thuaod', 'ngayaod', AOD)

    // ---------- Pin: màu theo mức ----------
    const batteryWatchers = []
    function batteryIcon(folder, x, y, level) {
      const images = batterySteps().map((lv) => R + folder + '/pin' + lv + '.png')
      make('batIcon', 'IMG_LEVEL', {
        x: x,
        y: y,
        image_array: images,
        image_length: images.length,
        type: hmUI.data_type.BATTERY,
        show_level: level,
      })
    }
    function batteryNumbers(sets, option) {
      const views = sets.map((set) =>
        make('batText', 'TEXT_IMG', Object.assign({}, option, textFont(set, 'phantram')))
      )
      return (lv) => {
        const active = lv === 2 ? 1 : lv === 3 || (lv === 4 && sets[0] === 'aod') ? 2 : 0
        views.forEach((v, i) => show(v, i === active))
      }
    }

    // ---------- Ô thông tin ----------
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

    function drawData(type, cx, cy) {
      const iconSize = SIZE.icon[type.key === 'bat' ? 'pin0' : type.key]
      const iconX = Math.round(cx - iconSize[0] / 2)
      const iconY = Math.round(cy - 14.5 - iconSize[1] / 2)
      const text = {
        x: cx - 55,
        y: cy - 3,
        w: 110,
        h: SIZE.so['0'][1],
        align_h: hmUI.align.CENTER_H,
        type: hmUI.data_type[type.data],
        padding: !!type.clock,
        show_level: NORMAL,
      }
      if (type.key === 'bat') {
        const pill = make('batPill', 'IMG', {
          x: Math.round(cx - SIZE.nen.pindo[0] / 2),
          y: cy - 33,
          src: R + 'nen/pindo.png',
          show_level: NORMAL,
        })
        batteryIcon('icon', iconX, iconY, NORMAL)
        const recolor = batteryNumbers(['so', 'sovang', 'sodo'], text)
        batteryWatchers.push((lv) => {
          show(pill, lv === 4)
          recolor(lv)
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
      const id = hmUI.edit_type && hmUI.edit_type[t.edit]
      return {
        type: id !== undefined ? id : 100001 + i,
        preview: R + 'sua/' + t.key + '.png',
        title_sc: t.title,
        title_tc: t.title,
        title_en: t.title,
      }
    })
    const indexOf = (key) => TYPES.map((t) => t.key).indexOf(key)

    const chosenTypes = SLOTS.map((slot, i) => {
      const cx = POS[slot[0]][0]
      const cy = POS[slot[0]][1]
      const x = cx - SLOT_W / 2
      const y = cy - SLOT_H / 2
      const fallback = indexOf(slot[1])
      // nhãn tên nằm dưới 2 ô hai bên, nằm trên các ô phía dưới
      const tipX = Math.min(Math.max(cx - 75, 24), 480 - 24 - 150)
      const group = make('edit ' + slot[0], 'WATCHFACE_EDIT_GROUP', {
        edit_id: 101 + i,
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
        tips_BG: R + 'sua/nhan.png',
        tips_x: tipX - x,
        tips_y: i < 2 ? SLOT_H + 6 : -40,
        tips_width: 150,
        tips_margin: 8,
      })
      const current = group && guard('editType', () => group.getProperty(hmUI.prop.CURRENT_TYPE))
      for (let k = 0; k < editTypes.length; k++) {
        if (editTypes[k].type === current) return k
      }
      return fallback
    })
    if (BG_COUNT === 1) {
      make('mask100', 'WATCHFACE_EDIT_MASK', { x: 0, y: 0, w: 480, h: 480, src: R + 'sua/matna100.png', show_level: EDIT })
    } else {
      make('mask70', 'WATCHFACE_EDIT_FG_MASK', { x: 0, y: 0, w: 480, h: 480, src: R + 'sua/matna70.png', show_level: EDIT })
    }
    chosenTypes.forEach((k, i) => drawData(TYPES[k], POS[SLOTS[i][0]][0], POS[SLOTS[i][0]][1]))

    // ---------- Chạm để mở ứng dụng ----------
    // Tạo sau cùng để nằm trên hình và số. Ảnh trong suốt nên không đổi giao diện.
    chosenTypes.forEach((k, i) => {
      const at = POS[SLOTS[i][0]]
      make('tap ' + TYPES[k].key, 'IMG_CLICK', {
        x: at[0] - SLOT_W / 2,
        y: at[1] - SLOT_H / 2,
        w: SLOT_W,
        h: SLOT_H,
        src: R + 'sua/cham.png',
        type: hmUI.data_type[TYPES[k].tap],
        show_level: NORMAL,
      })
    })

    // ---------- Hàng số liệu của màn hình luôn bật ----------
    const aodY = POS.aodrow[1]
    const aodTextY = aodY - Math.floor(SIZE.aod['0'][1] / 2)
    const aodIconY = aodY - Math.floor(SIZE.iconaod.step[1] / 2)
    const aodText = (x, w, data) => ({
      x: x,
      y: aodTextY,
      w: w,
      h: SIZE.aod['0'][1],
      align_h: hmUI.align.LEFT,
      type: hmUI.data_type[data],
      show_level: AOD,
    })
    make('aodStepIcon', 'IMG', { x: 109, y: aodIconY, src: R + 'iconaod/step.png', show_level: AOD })
    make('aodStep', 'TEXT_IMG', Object.assign(aodText(135, 70, 'STEP'), textFont('aod')))
    make('aodHeartIcon', 'IMG', { x: 208, y: aodIconY, src: R + 'iconaod/heart.png', show_level: AOD })
    make('aodHeart', 'TEXT_IMG', Object.assign(aodText(234, 44, 'HEART'), textFont('aod'), { invalid_image: R + 'aod/trong.png' }))
    batteryIcon('iconaod', 284, aodIconY, AOD)
    batteryWatchers.push(batteryNumbers(['aod', 'aodvang', 'aoddo'], aodText(312, 64, 'BATTERY')))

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
    status('disconnectAod', 'DISCONNECT', ['iconaod', 'matketnoi'], POS.off, AOD)

    // ---------- Cập nhật ----------
    let lastLevel = -1
    function updateBattery() {
      const percent = battery ? battery.current : 100
      const lv = batteryLevel(typeof percent === 'number' ? percent : 100)
      if (lv === lastLevel) return
      lastLevel = lv
      batteryWatchers.forEach((fn) => fn(lv))
    }
    let lastDay = time ? time.day : 0
    function update() {
      const day = daytime()
      if (day !== dayNow && bg) {
        dayNow = day
        guard('bgSrc', () => bg.setProperty(hmUI.prop.MORE, { x: 0, y: 0, w: 480, h: 480, src: bgPath(day) }))
      }
      if (time && time.day !== lastDay) {
        lastDay = time.day
        moveNormalDate()
        moveAodDate()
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
})
