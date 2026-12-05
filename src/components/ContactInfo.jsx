import { useState } from 'react'
import { Box, Button, Snackbar, Alert, Tooltip, Typography } from '@mui/material'
import ContentCopyRoundedIcon from '@mui/icons-material/ContentCopyRounded'

// 站点在开往仓库里对应的「申请加入」Issue 编号，由上游接口随站点数据返回。
const ISSUE_BASE_URL = 'https://github.com/travellings-link/travellings/issues'

// 联系方式表：Issue 与 email 两行。Issue 点击跳转，email 点击复制。
// 值为空时显示占位符而不是隐藏整行——「没登记」本身也是需要看见的信息。
function ContactInfo({ issue, email }) {
  const [toast, setToast] = useState({ open: false, message: '', severity: 'success' })

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(email)
      setToast({ open: true, message: '邮箱已复制', severity: 'success' })
    } catch {
      // 非 HTTPS 或浏览器拒绝授权时只能提示手动复制。
      setToast({ open: true, message: '复制失败，请手动选择邮箱文本', severity: 'warning' })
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
            <td className="whitespace-nowrap py-1 pr-4 text-sm text-slate-500">邮箱</td>
            <td className="py-1">
              {email ? (
                <Tooltip title="点击复制">
                  <Button
                    size="small"
                    variant="text"
                    onClick={copyEmail}
                    startIcon={<ContentCopyRoundedIcon fontSize="small" />}
                    sx={{ textTransform: 'none', wordBreak: 'break-all', textAlign: 'left' }}
                  >
                    {email}
                  </Button>
                </Tooltip>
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
