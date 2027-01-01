import api, { call, listOf } from './client'

// 主仓库 open Issue 及最后一条评论（后端 GraphQL 聚合，前端不直接访问 GitHub）
export async function fetchIssueLastReplies() {
  return listOf(await call(api.get('/issues/last-replies')))
}
