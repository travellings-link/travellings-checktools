import { Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, Tooltip, Typography } from '@mui/material'
import GavelRoundedIcon from '@mui/icons-material/GavelRounded'
import { useState } from 'react'
import AppealForm from './AppealForm'

// 申诉徽章：站点已有申诉时显示状态——站内申诉只展示状态（内容在「申诉处理」页），
// 历史 GitHub「反馈」Issue 仍可点击跳转（内容不公开，只给状态与链接）。
// 没有申诉、或原申诉已处理时提供发起入口——打开站内申诉表单（预填站点），提交后落库并发票据。
// 处理中（open）的申诉不再给发起入口，避免同一域名重复提交；已处理允许重新申诉。
// onAppealCreated(ticket) 把新票据交回父组件刷新申诉缓存，徽章随之变为「申诉中」。
// ready=false 表示申诉缓存还没加载完，此时不渲染入口，避免先闪一下「发起申诉」再变成徽章。
function AppealBadge({ appeal, site, ready = true, onAppealCreated }) {
  const [formOpen, setFormOpen] = useState(false)

  if (!site?.url) return null

  const open = appeal?.state === 'open'
  const canStart = ready && !open
  const isGithub = appeal?.source === 'github' && appeal?.htmlUrl
  const badgeLabel = open ? '申诉中' : '申诉已处理'
  const badgeTooltip = appeal
    ? isGithub
      ? `GitHub Issue #${appeal.number}（${open ? '处理中' : '已关闭'}），点击查看`
      : `站内申诉 #${appeal.number}（${open ? '处理中' : '已处理'}），维护组在申诉处理页跟进`
    : ''

  return (
    <Box className="inline-flex flex-wrap items-center gap-1">
      {appeal ? (
        <Tooltip title={badgeTooltip}>
          <Chip
            size="small"
            {...(isGithub
              ? { component: 'a', href: appeal.htmlUrl, target: '_blank', rel: 'noopener noreferrer', clickable: true }
              : {})}
            color={open ? 'warning' : 'default'}
            variant={open ? 'filled' : 'outlined'}
            icon={<GavelRoundedIcon />}
            label={badgeLabel}
          />
        </Tooltip>
      ) : null}
      {canStart ? (
        <Tooltip title={appeal ? '原申诉已处理，可重新发起一条申诉' : '在本站填写申诉表单，提交后生成申诉票据'}>
          <Button
            size="small"
            variant="outlined"
            onClick={() => setFormOpen(true)}
            startIcon={<GavelRoundedIcon />}
          >
            {appeal ? '重新申诉' : '发起申诉'}
          </Button>
        </Tooltip>
      ) : null}
      <Dialog open={formOpen} onClose={() => setFormOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>{appeal ? '重新申诉' : '发起申诉'}</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" className="mb-4">
            {site?.name || ''}（{site?.url}）
          </Typography>
          <AppealForm initialUrl={site?.url || ''} onSuccess={onAppealCreated} />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setFormOpen(false)}>关闭</Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}

export default AppealBadge