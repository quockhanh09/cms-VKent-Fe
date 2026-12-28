import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { attendanceApi } from '../services/api'

const VN_TIME_ZONE = 'Asia/Ho_Chi_Minh'
const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']

function todayKey() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: VN_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date())
}

function toKey(date) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: VN_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date)
}

function parseKey(key) {
  const [year, month, day] = key.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, day))
}

function toMonthStart(key) {
  const [year, month] = key.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, 1))
}

function monthKey(date) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: VN_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
  }).format(date)
}

function formatTimeVN(iso) {
  if (!iso) return '--:--'
  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: VN_TIME_ZONE,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date(iso))
}

function formatDateVN(key) {
  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: VN_TIME_ZONE,
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(parseKey(key))
}

function formatMonthVN(date) {
  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'UTC',
    month: 'long',
    year: 'numeric',
  }).format(date)
}

export function AttendanceCalendar() {
  const [monthStart, setMonthStart] = useState(() => toMonthStart(todayKey()))
  const [selectedDate, setSelectedDate] = useState(todayKey())
  const [today, setToday] = useState(todayKey())
  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState(false)
  const [message, setMessage] = useState('')
  const firstLoad = useRef(true)

  const load = useCallback(async (month) => {
    setLoading(true)
    try {
      const data = await attendanceApi.list(month)
      const payload = data.data || {}
      setRecords(payload.records || [])
      if (payload.today) {
        setToday(payload.today)
        if (firstLoad.current) {
          firstLoad.current = false
          setSelectedDate(payload.today)
        }
      }
    } catch (err) {
      setMessage(err.message || 'Không tải được lịch chấm công')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load(monthKey(monthStart))
  }, [monthStart, load])

  useEffect(() => {
    const tick = () => {
      const now = todayKey()
      if (now === today) return
      const nextMonth = monthKey(parseKey(now))
      setToday(now)
      setSelectedDate(now)
      if (nextMonth === monthKey(monthStart)) {
        load(nextMonth)
      } else {
        setMonthStart(toMonthStart(nextMonth))
      }
    }

    const id = setInterval(tick, 30000)
    const onVisible = () => tick()
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('focus', onVisible)

    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('focus', onVisible)
    }
  }, [today, monthStart, load])

  const cells = useMemo(() => {
    const year = monthStart.getUTCFullYear()
    const month = monthStart.getUTCMonth()
    const offset = (new Date(Date.UTC(year, month, 1)).getUTCDay() + 6) % 7
    const first = new Date(Date.UTC(year, month, 1 - offset))
    return Array.from({ length: 42 }, (_, i) => new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth(), first.getUTCDate() + i)))
  }, [monthStart])

  const recordsByDate = useMemo(() => {
    const map = {}
    for (const record of records) map[record.work_date] = record
    return map
  }, [records])

  const selectedRecord = recordsByDate[selectedDate] || null
  const isToday = selectedDate === today
  const isPast = selectedDate < today

  const goMonth = (delta) => {
    const next = new Date(Date.UTC(monthStart.getUTCFullYear(), monthStart.getUTCMonth() + delta, 1))
    setMonthStart(next)
    const nextMonth = monthKey(next)
    setSelectedDate(today.startsWith(nextMonth) ? today : toKey(next))
  }

  const handleAction = async () => {
    if (actionLoading || !isToday) return
    setActionLoading(true)
    setMessage('')
    try {
      if (selectedRecord?.check_in) {
        await attendanceApi.checkOut()
        setMessage('Tan ca thành công')
      } else {
        await attendanceApi.checkIn()
        setMessage('Điểm danh thành công')
      }
      await load(monthKey(monthStart))
    } catch (err) {
      setMessage(err.message || 'Thao tác thất bại')
    } finally {
      setActionLoading(false)
    }
  }

  let actionLabel
  let actionDisabled = !isToday || actionLoading

  if (isToday) {
    if (selectedRecord?.check_out) actionLabel = 'Đã tan ca'
    else if (selectedRecord?.check_in) actionLabel = 'Tan ca'
    else actionLabel = 'Điểm danh'
  } else if (isPast) {
    actionLabel = selectedRecord?.check_in ? 'Đã điểm danh' : 'Không thể điểm danh'
  } else {
    actionLabel = 'Chưa đến ngày'
  }

  const statusLabel = selectedRecord?.check_in && selectedRecord?.check_out
    ? 'Đã hoàn tất'
    : selectedRecord?.check_in
      ? 'Đang làm việc'
      : 'Chưa điểm danh'
  const statusClass = selectedRecord?.check_out
    ? 'badge-success'
    : selectedRecord?.check_in
      ? 'badge-warning'
      : ''

  return (
    <div className="attendance-panel">
      <div className="attendance-head">
        <div>
          <div className="attendance-title">Điểm danh</div>
          <div className="attendance-subtitle">{formatDateVN(selectedDate)}</div>
        </div>
        <span className={`badge ${statusClass}`}>{statusLabel}</span>
      </div>

      <div className="attendance-calendar">
        <div className="calendar-header">
          <button type="button" className="calendar-nav" onClick={() => goMonth(-1)} aria-label="Tháng trước">
            ‹
          </button>
          <div className="calendar-month">{formatMonthVN(monthStart)}</div>
          <button type="button" className="calendar-nav" onClick={() => goMonth(1)} aria-label="Tháng sau">
            ›
          </button>
        </div>

        <div className="calendar-weekdays">
          {WEEKDAYS.map((day) => (
            <div key={day} className="calendar-weekday">{day}</div>
          ))}
        </div>

        <div className="calendar-grid">
          {cells.map((date) => {
            const key = toKey(date)
            const inMonth = date.getUTCMonth() === monthStart.getUTCMonth()
            const record = recordsByDate[key]
            const classes = ['calendar-day']
            if (!inMonth) classes.push('other-month')
            if (key === today) classes.push('today')
            if (key === selectedDate) classes.push('selected')
            if (record) classes.push('has-record')

            return (
              <button
                key={key}
                type="button"
                className={classes.join(' ')}
                disabled={!inMonth}
                onClick={() => setSelectedDate(key)}
              >
                <span>{date.getUTCDate()}</span>
                {record && <span className="calendar-day-dot" />}
              </button>
            )
          })}
        </div>
      </div>

      <div className="attendance-detail">
        <div className="attendance-times">
          <div>
            <span>Check-in</span>
            <strong>{formatTimeVN(selectedRecord?.check_in)}</strong>
          </div>
          <div>
            <span>Check-out</span>
            <strong>{formatTimeVN(selectedRecord?.check_out)}</strong>
          </div>
        </div>
        <button
          type="button"
          className="btn-primary attendance-action"
          onClick={handleAction}
          disabled={actionDisabled}
        >
          {actionLoading ? 'Đang xử lý...' : actionLabel}
        </button>
        {!isToday && (
          <div className="attendance-hint">
            {isPast ? 'Chỉ có thể điểm danh trong ngày hôm nay' : 'Chưa đến ngày này'}
          </div>
        )}
        {loading && <div className="attendance-hint">Đang tải...</div>}
      </div>

      {message && <div className="attendance-message">{message}</div>}
    </div>
  )
}