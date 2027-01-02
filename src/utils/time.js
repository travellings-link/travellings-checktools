// 后端时间是 'yyyy-MM-dd HH:mm:ss' 字符串（按 app.time-zone=Asia/Shanghai 生成，不带时区）。
// Safari 解析不了中间是空格的写法，这里显式补成 ISO 并带上 +08:00。
const BACKEND_TIME = /^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}:\d{2})$/

export function parseBackendTime(value) {
  if (!value) return null
  const match = BACKEND_TIME.exec(String(value).trim())
  const date = match ? new Date(`${match[1]}T${match[2]}+08:00`) : new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

export function formatTime(value, empty = '—') {
  const date = parseBackendTime(value)
  if (!date) return value || empty
  return date.toLocaleString('zh-CN', { hour12: false })
}

// 时长（毫秒）格式化为「X 天 Y 小时 / X 小时 Y 分钟 / X 分钟」；非法或负值返回 null。
export function formatDuration(ms) {
  if (!Number.isFinite(ms) || ms < 0) return null
  if (ms < 60_000) return '不足 1 分钟'
  const totalMinutes = Math.floor(ms / 60_000)
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  if (totalMinutes < 60) return `${totalMinutes} 分钟`
  if (hours < 24) return minutes ? `${hours} 小时 ${minutes} 分钟` : `${hours} 小时`
  const days = Math.floor(hours / 24)
  const restHours = hours % 24
  return restHours ? `${days} 天 ${restHours} 小时` : `${days} 天`
}

const DAY_MS = 24 * 60 * 60 * 1000

// 上次 Open 优先使用有效的 Reopen 时间，否则用创建时间。
export function getIssueOpenDuration({ lastReopenedAt, createdAt }, now) {
  const openDate = parseBackendTime(lastReopenedAt) ?? parseBackendTime(createdAt)
  if (!openDate) return null

  const elapsed = Math.max(0, now - openDate.getTime())
  const duration = formatDuration(elapsed)
  if (!duration) return null

  const overdueDays = elapsed > 30 * DAY_MS ? 30 : elapsed > 14 * DAY_MS ? 14 : null
  const label = overdueDays && duration === `${overdueDays} 天` ? `${duration}+` : duration
  return { openDate, label, overdueDays }
}
