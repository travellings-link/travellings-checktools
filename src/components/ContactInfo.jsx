import { useState } from 'react'
import { Box, Button, IconButton, Snackbar, Alert, Tooltip, Typography } from '@mui/material'
import ContentCopyRoundedIcon from '@mui/icons-material/ContentCopyRounded'

// 站点在开往仓库里对应的 Issue 编号，由上游接口随站点数据返回。
const ISSUE_BASE_URL = 'https://github.com/travellings-link/travellings/issues'

// 联系方式表：Issue 与 email 两行。Issue 点击跳转，email 一键复制。
// 值为空时显示占位符而不是隐藏整行——「没登记」本身也是需要看见的信息。
// 邮箱文本刻意不用 Button 承载：ButtonBase 默认 userSelect: none，
// 剪贴板被浏览器拒绝时用户连手动选中都做不到，等于把人堵死。
function ContactInfo({ issue, email }) {
  const [toast, setToast] = useState({ open: false, message: '', severity: 'success' })

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(email)
      setToast({ open: true, message: '邮箱已复制', severity: 'success' })
    } catch {
      // 非 HTTPS 或浏览器拒绝授权时，用户仍可手动选中上面的邮箱文本。
      setToast({ open: true, message: '复制失败，请手动选中邮箱文本复制', severity: 'warning' })
    }
  }

  return (
    <Box>
      <table aria-label="联系方式" className="w-full border-collapse">
        <tbody>
          <tr>
            <td className="whitespace-nowrap py-1 pr-4 text-sm text-slate-500">Issue</td>
            <td className="py-1">
              {issue ? (
                <Button
                  size="small"
                  variant="outlined"
                  href={`${ISSUE_BASE_URL}/${issue}`}
                  target="_blank"
                  rel="noreferrer"
                  sx={{ whiteSpace: 'nowrap' }}
                >
                  #{issue}
                </Button>
              ) : (
                <Typography variant="body2" color="text.secondary">—</Typography>
              )}
            </td>
          </tr>
          <tr>
            <td className="whitespace-nowrap py-1 pr-4 align-top text-sm text-slate-500">邮箱</td>
            <td className="py-1">
              {email ? (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                  <Typography
                    variant="body2"
                    sx={{ userSelect: 'text', wordBreak: 'break-all', cursor: 'text' }}
                  >
                    {email}
                  </Typography>
                  <Tooltip title="复制邮箱">
                    <IconButton size="small" onClick={copyEmail} aria-label="复制邮箱">
                      <ContentCopyRoundedIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                </Box>
              ) : (
                <Typography variant="body2" color="text.secondary">—</Typography>
              )}
            </td>
          </tr>
        </tbody>
      </table>
      <Snackbar
        open={toast.open}
        autoHideDuration={2200}
        onClose={() => setToast((value) => ({ ...value, open: false }))}
      >
        <Alert severity={toast.severity} variant="filled" onClose={() => setToast((value) => ({ ...value, open: false }))}>
          {toast.message}
        </Alert>
      </Snackbar>
    </Box>
  )
}

export default ContactInfo
