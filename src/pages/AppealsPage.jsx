import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Link,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography
} from '@mui/material'
import OpenInNewRoundedIcon from '@mui/icons-material/OpenInNewRounded'
import SyncRoundedIcon from '@mui/icons-material/SyncRounded'
import { useCallback, useEffect, useState } from 'react'
import { fetchAppeals, setAppealState, sortAppeals, syncAppeals } from '../api/appeals'
import { errorMessage } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { formatTime } from '../utils/time'

// 申诉处理：站内申诉台账（公开表单提交落库）＋ GitHub 主仓库历史「反馈」Issue 的拉取缓存。
// 站内申诉在本页查看详情，维护组可标记已处理/重新打开；历史 GitHub Issue 仍跳转 GitHub 处理。
// 巡查组与维护组均可见；「同步 GitHub Issue」仅维护组可触发。
function AppealsPage() {
  const { isAdmin } = useAuth()
  const [appeals, setAppeals] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [syncing, setSyncing] = useState(false)
  const [notice, setNotice] = useState('')
  const [detail, setDetail] = useState(null)
  const [busyId, setBusyId] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setAppeals(sortAppeals(await fetchAppeals()))
    } catch (e) {
      setError(errorMessage(e, '申诉列表加载失败'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  async function handleSync() {
    setSyncing(true)
    setNotice('')
    setError('')
    try {
      const data = await syncAppeals()
      setNotice(`同步完成，共 ${data.synced} 条 GitHub 申诉 Issue。`)
      await load()
    } catch (e) {
      setError(errorMessage(e, 'GitHub 同步失败，请稍后重试'))
    } finally {
      setSyncing(false)
    }
  }

  async function handleSetState(appeal, state) {
    setBusyId(appeal.number)
    setNotice('')
    setError('')
    try {
      const updated = await setAppealState(appeal.number, state)
      setAppeals((prev) => sortAppeals(prev.map((item) => (item.source === 'local' && item.number === updated.number ? updated : item))))
      setNotice(state === 'closed' ? `申诉 #${appeal.number} 已标记为已处理。` : `申诉 #${appeal.number} 已重新打开。`)
    } catch (e) {
      setError(errorMessage(e, '申诉状态更新失败，请稍后重试'))
    } finally {
      setBusyId(null)
    }
  }

  return (
    <Box className="flex flex-col gap-4">
      <Box className="flex flex-wrap items-center gap-3">
        <Box className="mr-auto">
          <Typography variant="h5" className="font-semibold text-slate-900">
            申诉处理
          </Typography>
          <Typography variant="body2" color="text.secondary" className="mt-1">
            站内申诉在此查看详情并处理；历史 GitHub「反馈」Issue 仍会定时同步，跳转 GitHub 处理。
          </Typography>
        </Box>
        {isAdmin ? (
          <Button
            variant="outlined"
            onClick={handleSync}
            disabled={syncing}
            startIcon={syncing ? <CircularProgress size={16} color="inherit" /> : <SyncRoundedIcon />}
          >
            同步 GitHub Issue
          </Button>
        ) : null}
      </Box>

      {notice ? <Alert severity="success">{notice}</Alert> : null}
      {error ? <Alert severity="error">{error}</Alert> : null}

      {loading ? (
        <Box className="flex justify-center py-10">
          <CircularProgress />
        </Box>
      ) : appeals.length === 0 ? (
        <Paper className="rounded-2xl p-8 text-center">
          <Typography color="text.secondary">暂无申诉。</Typography>
        </Paper>
      ) : (
        <TableContainer component={Paper} className="rounded-2xl">
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>申诉</TableCell>
                <TableCell>域名</TableCell>
                <TableCell>状态</TableCell>
                <TableCell>更新时间</TableCell>
                <TableCell align="right">操作</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {appeals.map((appeal) => {
                const open = appeal.state === 'open'
                const isLocal = appeal.source === 'local'
                const busy = busyId === appeal.number
                return (
                  <TableRow key={`${appeal.source}-${appeal.number}`} hover>
                    <TableCell>
                      <Box className="flex items-center gap-2">
                        <Chip
                          size="small"
                          variant="outlined"
                          color={isLocal ? 'primary' : 'default'}
                          label={isLocal ? '站内' : 'GitHub'}
                        />
                        {isLocal ? (
                          <Typography variant="body2">#{appeal.number}</Typography>
                        ) : (
                          <Link href={appeal.htmlUrl} target="_blank" rel="noopener noreferrer" underline="hover">
                            #{appeal.number}
                          </Link>
                        )}
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Box className="flex flex-wrap gap-1">
                        {(appeal.domains || []).map((domain) => (
                          <Chip key={domain} size="small" variant="outlined" label={domain} />
                        ))}
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        color={open ? 'warning' : 'default'}
                        variant={open ? 'filled' : 'outlined'}
                        label={open ? '申诉中' : '申诉已处理'}
                      />
                    </TableCell>
                    <TableCell>{formatTime(appeal.updatedAt)}</TableCell>
                    <TableCell align="right">
                      {isLocal ? (
                        <Box className="inline-flex flex-wrap items-center justify-end gap-1">
                          <Button size="small" onClick={() => setDetail(appeal)}>
                            详情
                          </Button>
                          {isAdmin ? (
                            <Button
                              size="small"
                              color={open ? 'success' : 'warning'}
                              disabled={busy}
                              onClick={() => handleSetState(appeal, open ? 'closed' : 'open')}
                              startIcon={busy ? <CircularProgress size={14} color="inherit" /> : null}
                            >
                              {open ? '标记已处理' : '重新打开'}
                            </Button>
                          ) : null}
                        </Box>
                      ) : (
                        <Button
                          size="small"
                          component="a"
                          href={appeal.htmlUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          startIcon={<OpenInNewRoundedIcon />}
                        >
                          去 GitHub 处理
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      <Dialog open={Boolean(detail)} onClose={() => setDetail(null)} fullWidth maxWidth="sm">
        <DialogTitle>站内申诉 #{detail?.number}</DialogTitle>
        <DialogContent>
          <Box className="flex flex-col gap-3">
            <DetailField label="站点地址">
              <Link href={detail?.url} target="_blank" rel="noopener noreferrer" underline="hover" className="break-all">
                {detail?.url}
              </Link>
            </DetailField>
            <DetailField label="申诉原因">{detail?.reason}</DetailField>
            <DetailField label="补充说明">{detail?.detail || '无'}</DetailField>
            <DetailField label="联系方式">{detail?.contact || '匿名提交'}</DetailField>
            <DetailField label="提交时间">{formatTime(detail?.createdAt)}</DetailField>
            <DetailField label="当前状态">{detail?.state === 'open' ? '申诉中' : '申诉已处理'}</DetailField>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDetail(null)}>关闭</Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}

function DetailField({ label, children }) {
  return (
    <Box>
      <Typography variant="caption" color="text.secondary" className="block">
        {label}
      </Typography>
      <Typography variant="body2" className="break-all">
        {children}
      </Typography>
    </Box>
  )
}

export default AppealsPage