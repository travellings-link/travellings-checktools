import {
  Alert,
  Avatar,
  Box,
  Button,
  Chip,
  CircularProgress,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  Typography
} from '@mui/material'
import ExpandMoreRoundedIcon from '@mui/icons-material/ExpandMoreRounded'
import OpenInNewRoundedIcon from '@mui/icons-material/OpenInNewRounded'
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded'
import rehypeRaw from 'rehype-raw'
import rehypeSanitize, { defaultSchema } from 'rehype-sanitize'
import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { Fragment, useCallback, useEffect, useState } from 'react'
import { errorMessage } from '../api/client'
import { fetchIssueLastReplies } from '../api/issues'
import { githubAvatar } from '../utils/avatar'
import { formatDuration, formatTime, parseBackendTime } from '../utils/time'

const MARKDOWN_COMPONENTS = {
  a: ({ node: _node, ...props }) => <a {...props} target="_blank" rel="noopener noreferrer" />,
  img: ({ node: _node, ...props }) => <img {...props} loading="lazy" />
}

// GitHub 上传的图片在评论里是原始 <img> HTML（带 width/height/alt），
// react-markdown 默认不解析 HTML，需要 rehype-raw，再用白名单清洗掉危险标签和属性。
const MARKDOWN_SCHEMA = {
  ...defaultSchema,
  attributes: {
    ...defaultSchema.attributes,
    img: [...(defaultSchema.attributes?.img || []), 'alt', 'title', 'width', 'height'],
  }
}

const REMARK_PLUGINS = [remarkGfm]
const REHYPE_PLUGINS = [rehypeRaw, [rehypeSanitize, MARKDOWN_SCHEMA]]

// Issue 最新回复：列出 travellings 主仓库的 open Issue，展开看最后一条回复并跳转 GitHub。
function IssueRepliesPage() {
  const [issues, setIssues] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [expanded, setExpanded] = useState(null)
  const [page, setPage] = useState(0)
  const [rowsPerPage, setRowsPerPage] = useState(10)
  const [now, setNow] = useState(() => Date.now())

  // 相对时长随时间走，每 30 秒刷新一次显示
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000)
    return () => window.clearInterval(timer)
  }, [])

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setIssues(await fetchIssueLastReplies())
    } catch (e) {
      setError(errorMessage(e, 'Issue 列表加载失败'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const toggle = (number) => setExpanded((current) => (current === number ? null : number))
  const pageCount = Math.max(1, Math.ceil(issues.length / rowsPerPage))
  const currentPage = Math.min(page, pageCount - 1)
  const visibleIssues = issues.slice(currentPage * rowsPerPage, currentPage * rowsPerPage + rowsPerPage)

  const handlePageChange = (_, nextPage) => {
    setPage(nextPage)
    setExpanded(null)
  }

  const handleRowsPerPageChange = (event) => {
    setRowsPerPage(Number(event.target.value))
    setPage(0)
    setExpanded(null)
  }

  // 曾被 Reopen 的 Issue 显示「已 Reopen 多久」（自最后一次 Reopen 起算），否则显示自首次创建起算的开启时长。
  const renderOpenDuration = (issue) => {
    const reopenedDate = issue.lastReopenedAt ? parseBackendTime(issue.lastReopenedAt) : null
    if (reopenedDate) {
      const duration = formatDuration(now - reopenedDate.getTime())
      if (!duration) return '—'
      return (
        <Box>
          <Typography variant="body2" color="warning.main" className="font-medium">
            已 Reopen {duration}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {formatTime(issue.lastReopenedAt)} 重新开启
          </Typography>
        </Box>
      )
    }
    const createdDate = issue.createdAt ? parseBackendTime(issue.createdAt) : null
    if (!createdDate) return '—'
    const duration = formatDuration(now - createdDate.getTime())
    if (!duration) return '—'
    return (
      <Box>
        <Typography variant="body2">已开启 {duration}</Typography>
        <Typography variant="caption" color="text.secondary">
          创建于 {formatTime(issue.createdAt)}
        </Typography>
      </Box>
    )
  }

  return (
    <Box className="flex flex-col gap-4">
      <Box className="flex flex-wrap items-center gap-3">
        <Box className="mr-auto">
          <Typography variant="h5" className="font-semibold text-slate-900">
            Issue 最新回复
          </Typography>
          <Typography variant="body2" color="text.secondary" className="mt-1">
            列出 travellings 主仓库当前开放的 Issue，点击行可查看最后一条回复；回复与处理请跳转 GitHub。
          </Typography>
        </Box>
        <Button
          variant="outlined"
          onClick={load}
          disabled={loading}
          startIcon={loading ? <CircularProgress size={16} color="inherit" /> : <RefreshRoundedIcon />}
        >
          刷新
        </Button>
      </Box>

      {error ? <Alert severity="error">{error}</Alert> : null}

      {loading ? (
        <Box className="flex justify-center py-10">
          <CircularProgress />
        </Box>
      ) : issues.length === 0 ? (
        <Paper className="rounded-2xl p-8 text-center">
          <Typography color="text.secondary">暂无开放的 Issue。</Typography>
        </Paper>
      ) : (
        <TableContainer component={Paper} className="rounded-2xl">
          <Table size="small" sx={{ minWidth: 920 }}>
            <TableHead>
              <TableRow>
                <TableCell>Issue 标题</TableCell>
                <TableCell>标签</TableCell>
                <TableCell>最后回复者</TableCell>
                <TableCell>Reopen / 开启时长</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {visibleIssues.map((issue) => {
                const open = expanded === issue.number
                const reply = issue.lastReply
                return (
                  <Fragment key={issue.number}>
                    <TableRow
                      hover
                      selected={open}
                      aria-expanded={open}
                      onClick={() => toggle(issue.number)}
                      tabIndex={0}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault()
                          toggle(issue.number)
                        }
                      }}
                      sx={{
                        cursor: 'pointer',
                        '&:focus-visible': { outline: '2px solid', outlineOffset: -2, outlineColor: 'primary.main' }
                      }}
                    >
                      <TableCell>
                        <Box className="flex items-start gap-1">
                          <ExpandMoreRoundedIcon
                            fontSize="small"
                            aria-hidden="true"
                            className="mt-0.5 shrink-0 text-slate-400"
                            sx={{ transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 150ms' }}
                          />
                          <Typography variant="body2" className="font-medium text-slate-900">
                            #{issue.number} {issue.title}
                          </Typography>
                        </Box>
                      </TableCell>
                      <TableCell>
                        {issue.labels?.length ? (
                          <Box className="flex flex-wrap gap-1">
                            {issue.labels.map((label) => (
                              <Chip key={label} size="small" variant="outlined" label={label} />
                            ))}
                          </Box>
                        ) : (
                          <Typography variant="body2" color="text.secondary">—</Typography>
                        )}
                      </TableCell>
                      <TableCell>
                        {reply ? (
                          <Box className="flex items-center gap-2">
                            <Avatar
                              src={githubAvatar(reply.author || '')}
                              className="h-6 w-6 text-xs"
                              sx={{ bgcolor: '#CEB0A1' }}
                            >
                              {(reply.author || '?').slice(0, 1).toUpperCase()}
                            </Avatar>
                            <Typography variant="body2">{reply.author || '未知用户'}</Typography>
                          </Box>
                        ) : (
                          <Typography variant="body2" color="text.secondary">暂无回复</Typography>
                        )}
                      </TableCell>
                      <TableCell>{renderOpenDuration(issue)}</TableCell>
                    </TableRow>
                    {open ? (
                      <TableRow className="bg-slate-50">
                        <TableCell colSpan={4}>
                          <Box className="flex flex-col gap-3 py-2">
                            {reply ? (
                              <Box className="issue-markdown max-h-80 overflow-auto text-sm leading-6 text-slate-700">
                                {reply.body?.trim() ? (
                                  <Markdown
                                    remarkPlugins={REMARK_PLUGINS}
                                    rehypePlugins={REHYPE_PLUGINS}
                                    components={MARKDOWN_COMPONENTS}
                                  >
                                    {reply.body}
                                  </Markdown>
                                ) : (
                                  '（空内容）'
                                )}
                              </Box>
                            ) : (
                              <Typography variant="body2" color="text.secondary">该 Issue 还没有评论。</Typography>
                            )}
                            <Box className="flex flex-wrap items-center gap-3">
                              {reply ? (
                                <Typography variant="caption" color="text.secondary">
                                  最后回复于 {formatTime(reply.createdAt)}
                                </Typography>
                              ) : null}
                              <Button
                                size="small"
                                variant="outlined"
                                component="a"
                                href={issue.htmlUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                startIcon={<OpenInNewRoundedIcon />}
                                onClick={(event) => event.stopPropagation()}
                              >
                                在 GitHub 打开 Issue
                              </Button>
                            </Box>
                          </Box>
                        </TableCell>
                      </TableRow>
                    ) : null}
                  </Fragment>
                )
              })}
            </TableBody>
          </Table>
          <TablePagination
            component="div"
            count={issues.length}
            page={currentPage}
            onPageChange={handlePageChange}
            rowsPerPage={rowsPerPage}
            onRowsPerPageChange={handleRowsPerPageChange}
            rowsPerPageOptions={[10, 20, 50]}
            labelRowsPerPage="每页条数"
            labelDisplayedRows={({ from, to, count }) => `${from}–${to} / 共 ${count} 条`}
          />
        </TableContainer>
      )}
    </Box>
  )
}

export default IssueRepliesPage
