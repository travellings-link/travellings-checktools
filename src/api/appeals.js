import api, { call, listOf } from './client'

// 与后端 AppealBodyParser.normalizeDomain 同一口径：小写、去 www. 前缀，只保留 host。
// 站点链接与申诉 Issue 解析出的域名都按这个口径对齐，才能匹配上。
export function normalizeDomain(value) {
  if (!value) return null
  const raw = String(value).trim()
  if (!raw) return null
  try {
    const url = new URL(raw.includes('://') ? raw : `https://${raw}`)
    if (!['http:', 'https:'].includes(url.protocol)) return null
    const host = url.hostname.toLowerCase().replace(/^www\./, '')
    return host.includes('.') ? host : null
  } catch {
    return null
  }
}

// 同一域名可能有多条申诉：优先仍在处理中（open）的；否则取更新时间最新的。
function preferAppeal(candidate, current) {
  if ((candidate.state === 'open') !== (current.state === 'open')) return candidate.state === 'open'
  return String(candidate.updatedAt || '') > String(current.updatedAt || '')
}

// 统一申诉列表（登录后可读）：站内申诉台账 + 定时拉取的 GitHub 历史「反馈」Issue 缓存。
// 每条记录形如 { source: 'local'|'github', number, state, htmlUrl, domains, updatedAt, ... }。
export async function fetchAppeals() {
  return listOf(await call(api.get('/appeals')))
}

// 拉取公开申诉缓存，返回 域名 → 申诉 的 Map。
// 后端未升级/接口失败时由调用方降级为无徽章，不影响主流程。
export async function fetchAppealMap() {
  const map = new Map()
  for (const appeal of await fetchAppeals()) {
    for (const domain of appeal.domains || []) {
      const key = normalizeDomain(domain)
      if (!key) continue
      const prev = map.get(key)
      if (!prev || preferAppeal(appeal, prev)) map.set(key, appeal)
    }
  }
  return map
}

// 提交成功后把票据立即写入本地申诉缓存：后端虽已落库，但等下一次拉取
// 会让徽章停留在「发起申诉」，可能诱导重复提交。这里构造与 AppealDto 同形的 open 站内记录。
export function appealFromTicket(ticket, url) {
  const domain = normalizeDomain(url)
  return {
    source: 'local',
    number: ticket.id,
    state: 'open',
    htmlUrl: null,
    domains: domain ? [domain] : [],
    updatedAt: new Date().toISOString()
  }
}

// 返回合并了新票据的新 Map（不改原 Map）：同域名已有记录时按 preferAppeal 口径取舍，
// 新票据是 open 且更新时间最新，正常都会胜出（覆盖已关闭的旧申诉）。
export function mergeAppealTicket(map, ticket, url) {
  const key = normalizeDomain(url)
  if (!key || !ticket) return map
  const appeal = appealFromTicket(ticket, url)
  const prev = map.get(key)
  if (prev && !preferAppeal(appeal, prev)) return map
  const next = new Map(map)
  next.set(key, appeal)
  return next
}

// 列表展示顺序：处理中（open）在前，其余按更新时间倒序
export function sortAppeals(list) {
  return [...list].sort((a, b) => {
    const openDiff = (b.state === 'open') - (a.state === 'open')
    if (openDiff !== 0) return openDiff
    return String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''))
  })
}

// 公开申诉提交（无需登录）：后端落库站内申诉台账，返回票据 { id }。
// contact 为可选联系方式（实名提交开关开启时必填），仅维护组可见；匿名时传 null。
export async function submitAppeal({ url, reason, detail, contact = null }) {
  const body = await call(api.post('/appeals', { url, reason, detail, contact }))
  return body.data
}

// 维护组标记站内申诉状态（open/closed），返回更新后的记录
export async function setAppealState(number, state) {
  const body = await call(api.post(`/appeals/${number}/state`, { state }))
  return body.data
}

// 手动拉取 GitHub 历史「反馈」Issue：仅维护组（后端门禁）
export async function syncAppeals() {
  const body = await call(api.post('/appeals/sync'))
  return body.data
}