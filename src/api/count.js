import api, { call } from './client'

// 个人巡查计数。累加由后端在「标记已巡查」时自动完成（同一事务、按本轮新巡查
// 的站点数入账），前端只负责读取与清零，不存在单独的 +1 接口调用。
export async function fetchCount() {
  const body = await call(api.get('/count'))
  return body.data?.count ?? 0
}

export async function resetCount() {
  await call(api.post('/count/reset'))
}
