import assert from 'node:assert/strict'
import test from 'node:test'
import { formatDuration, getIssueOpenDuration } from '../src/utils/time.js'

const HOUR = 3_600_000
const DAY = 24 * HOUR
const createdAt = '2026-10-01T00:00:00Z'
const reopenedAt = '2026-10-02 08:00:00'
const start = Date.parse(createdAt)

test('formatDuration covers unit changes and invalid values', () => {
  const cases = [
    [0, '不足 1 分钟'],
    [59_999, '不足 1 分钟'],
    [60_000, '1 分钟'],
    [HOUR - 1, '59 分钟'],
    [HOUR, '1 小时'],
    [HOUR + 60_000, '1 小时 1 分钟'],
    [DAY - 1, '23 小时 59 分钟'],
    [DAY, '1 天'],
    [DAY + HOUR, '1 天 1 小时'],
    [-1, null],
    [NaN, null],
    [Infinity, null]
  ]
  for (const [input, expected] of cases) assert.equal(formatDuration(input), expected, String(input))
})

test('uses a valid reopen timestamp and falls back to creation time', () => {
  const now = start + 2 * DAY
  assert.deepEqual(getIssueOpenDuration({ createdAt, lastReopenedAt: reopenedAt }, now), {
    openDate: new Date(start + DAY), label: '1 天', overdueDays: null
  })
  for (const lastReopenedAt of [null, '', 'invalid']) {
    assert.deepEqual(getIssueOpenDuration({ createdAt, lastReopenedAt }, now), {
      openDate: new Date(start), label: '2 天', overdueDays: null
    })
  }
  assert.equal(getIssueOpenDuration({ createdAt: 'invalid', lastReopenedAt: 'invalid' }, now), null)
})

test('a timestamp ahead of the client clock displays zero elapsed time', () => {
  assert.deepEqual(getIssueOpenDuration({ createdAt }, start - 1), {
    openDate: new Date(start), label: '不足 1 分钟', overdueDays: null
  })
})

test('the 14-day and 30-day warnings start strictly after the threshold', () => {
  const cases = [
    [14 * DAY - 1, '13 天 23 小时', null],
    [14 * DAY, '14 天', null],
    [14 * DAY + 1, '14 天+', 14],
    [14 * DAY + HOUR, '14 天 1 小时', 14],
    [30 * DAY - 1, '29 天 23 小时', 14],
    [30 * DAY, '30 天', 14],
    [30 * DAY + 1, '30 天+', 30],
    [30 * DAY + HOUR, '30 天 1 小时', 30]
  ]
  for (const [elapsed, label, overdueDays] of cases) {
    assert.deepEqual(getIssueOpenDuration({ createdAt }, start + elapsed), {
      openDate: new Date(start), label, overdueDays
    })
  }
})
