import {
  Alert,
  Box,
  Button,
  CircularProgress,
  FormControl,
  FormControlLabel,
  InputLabel,
  MenuItem,
  Select,
  Switch,
  TextField,
  Typography
} from '@mui/material'
import GavelRoundedIcon from '@mui/icons-material/GavelRounded'
import { useId, useState } from 'react'
import { submitAppeal } from '../api/appeals'
import { errorMessage } from '../api/client'
import { OTHER_REASON, REMOVAL_REASONS } from '../api/reasons'

// 公开申诉表单：登录页模块与站点行「发起申诉」弹窗共用。
// 提交后后端落库站内申诉台账，这里展示本地票据编号；维护组在「申诉处理」页跟进。
// onSuccess(ticket) 供父组件即时刷新申诉缓存（徽章状态），登录页无缓存可不传。
// 实名提交为可选开关：开启后必须留联系方式，仅维护组可见，不公开。
const MAX_CONTACT_LENGTH = 200 // 与后端 AppealFormRules.MAX_CONTACT_LENGTH 一致

function AppealForm({ initialUrl = '', onSuccess }) {
  const reasonLabelId = useId()
  const [url, setUrl] = useState(initialUrl)
  const [reason, setReason] = useState(REMOVAL_REASONS[0])
  const [detail, setDetail] = useState('')
  const [realName, setRealName] = useState(false)
  const [contact, setContact] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [ticket, setTicket] = useState(null)

  const needsDetail = reason === OTHER_REASON

  async function handleSubmit(event) {
    event.preventDefault()
    if (submitting) return
    setError('')
    if (!url.trim()) {
      setError('请填写站点地址')
      return
    }
    if (needsDetail && !detail.trim()) {
      setError('选择「其他」时必须写明具体原因')
      return
    }
    if (realName && !contact.trim()) {
      setError('同意实名提交后请留下联系方式')
      return
    }
    setSubmitting(true)
    try {
      const created = await submitAppeal({
        url: url.trim(),
        reason,
        detail: detail.trim(),
        contact: realName ? contact.trim() : null
      })
      setTicket(created)
      onSuccess?.(created)
    } catch (e) {
      setError(errorMessage(e, '申诉提交失败，请稍后重试'))
    } finally {
      setSubmitting(false)
    }
  }

  function reset() {
    setTicket(null)
    setUrl(initialUrl)
    setDetail('')
    setRealName(false)
    setContact('')
    setError('')
  }

  if (ticket) {
    return (
      <Box className="flex flex-col gap-3">
        <Alert severity="success">
          申诉已提交，票据 #{ticket.id}。维护组会尽快跟进处理，请留意站点状态。
        </Alert>
        <Button variant="text" onClick={reset}>
          再提交一条
        </Button>
      </Box>
    )
  }

  return (
    <Box component="form" onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <TextField
        fullWidth
        size="small"
        label="站点地址"
        required
        value={url}
        onChange={(event) => setUrl(event.target.value)}
        helperText="被巡查判定异常的站点域名或链接，如 https://example.com"
      />
      <FormControl fullWidth size="small">
        <InputLabel id={reasonLabelId}>申诉原因</InputLabel>
        <Select
          labelId={reasonLabelId}
          label="申诉原因"
          value={reason}
          onChange={(event) => setReason(event.target.value)}
        >
          {REMOVAL_REASONS.map((option) => (
            <MenuItem key={option} value={option}>
              {option}
            </MenuItem>
          ))}
        </Select>
      </FormControl>
      <TextField
        fullWidth
        size="small"
        multiline
        minRows={2}
        label={needsDetail ? '具体原因（必填）' : '补充说明（选填）'}
        required={needsDetail}
        value={detail}
        onChange={(event) => setDetail(event.target.value)}
        helperText={needsDetail ? '选择「其他」时必须说明具体原因。' : '可留空；建议说明站点当前实际情况。'}
      />
      {/* 实名提交开关：默认匿名；开启后联系方式仅维护组可见，需明确告知 */}
      <Box>
        <FormControlLabel
          control={
            <Switch
              checked={realName}
              onChange={(event) => {
                setRealName(event.target.checked)
                setError('')
              }}
            />
          }
          label="同意实名提交"
        />
        <Typography variant="caption" color="text.secondary" className="block">
          {realName
            ? '联系方式仅维护组可见，用于联系你，不会公开显示。'
            : '默认匿名提交。开启后可留下邮箱或其他联系方式，便于维护组联系你。'}
        </Typography>
        {realName ? (
          <TextField
            fullWidth
            size="small"
            className="mt-3"
            label="联系方式（邮箱或其他）"
            required
            value={contact}
            onChange={(event) => setContact(event.target.value)}
            helperText="邮箱、Telegram 等均可；仅维护组可见，不会公开。"
            slotProps={{ htmlInput: { maxLength: MAX_CONTACT_LENGTH } }}
          />
        ) : null}
      </Box>
      {error ? <Alert severity="error">{error}</Alert> : null}
      <Button
        type="submit"
        variant="contained"
        disabled={submitting}
        startIcon={submitting ? <CircularProgress size={16} color="inherit" /> : <GavelRoundedIcon />}
      >
        提交申诉
      </Button>
    </Box>
  )
}

export default AppealForm