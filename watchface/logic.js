// Phần tính toán thuần, không đụng tới đồng hồ nên thử được trên máy tính.

// Mức pin: 0 = trên 50, 1 = 31-50, 2 = 16-30, 3 = 6-15, 4 = từ 5 trở xuống
export function batteryLevel(percent) {
  if (percent > 50) return 0
  if (percent > 30) return 1
  if (percent > 15) return 2
  if (percent > 5) return 3
  return 4
}

// Cảm biến có thể trả về giá trị lạ (NaN, null, ngoài 0-100). Không đọc được thì trả về null.
export function cleanPercent(value) {
  const n = typeof value === 'string' ? parseFloat(value) : value
  if (typeof n !== 'number' || !isFinite(n)) return null
  return Math.min(100, Math.max(0, Math.round(n)))
}

// Icon pin có 20 nấc, mỗi nấc 5%. 100% là nấc 20: viên pin đầy kín.
export function batteryStep(percent) {
  return Math.min(20, Math.max(1, Math.ceil(percent / 5)))
}

function minutes(t) {
  if (!t || typeof t.hour !== 'number' || typeof t.minute !== 'number') return -1
  if (t.hour < 0 || t.hour > 23 || t.minute < 0 || t.minute > 59) return -1
  return t.hour * 60 + t.minute
}

// Ban ngày = từ lúc mặt trời mọc tới trước lúc lặn. Chưa có thời tiết thì dùng 06:00-18:00.
export function isDaytime(hour, minute, tideData) {
  const today = tideData && tideData.count > 0 && tideData.data ? tideData.data[0] : null
  let rise = minutes(today && today.sunrise)
  let set = minutes(today && today.sunset)
  if (rise < 0 || set < 0 || rise >= set) {
    rise = 360
    set = 1080
  }
  const now = hour * 60 + minute
  return now >= rise && now < set
}

// Căn giữa cụm "THỨ dd/mm/yyyy": trả về toạ độ x của từng phần
export function dateLayout(center, weekWidth, weekImage, digit, slash, gap) {
  const dateWidth = digit * 8 + slash * 2
  const left = Math.round(center - (weekWidth + gap + dateWidth) / 2)
  const day = left + weekWidth + gap
  return {
    week: left + weekWidth - weekImage,
    day: day,
    slash1: day + digit * 2,
    month: day + digit * 2 + slash,
    slash2: day + digit * 4 + slash,
    year: day + digit * 4 + slash * 2,
  }
}
