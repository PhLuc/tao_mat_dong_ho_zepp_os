// Phần tính toán thuần, không đụng tới đồng hồ nên thử được trên máy tính.

// Mức pin: 0 = trên 50, 1 = 31-50, 2 = 16-30, 3 = 6-15, 4 = từ 5 trở xuống
export function batteryLevel(percent) {
  if (percent > 50) return 0
  if (percent > 30) return 1
  if (percent > 15) return 2
  if (percent > 5) return 3
  return 4
}

// IMG_LEVEL chia 0-100% thành 20 nấc 5%. Trả về mức pin của từng nấc.
export function batterySteps() {
  const out = []
  for (let i = 1; i <= 20; i++) out.push(batteryLevel(i * 5))
  return out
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
