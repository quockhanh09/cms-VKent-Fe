import { useState, useEffect } from 'react'
import { auditApi, notificationsApi } from '../services/api'

const TRANSACTIONS = [
  { id: 'TC-101', title: 'Thu phí bản quyền quý IV', type: 'Thu', amount: '420.000.000 ₫', date: '20/12/2026', status: 'Hoàn tất' },
  { id: 'TC-102', title: 'Chi lương nhân sự tháng 12', type: 'Chi', amount: '215.000.000 ₫', date: '18/12/2026', status: 'Hoàn tất' },
  { id: 'TC-103', title: 'Tài trợ sự kiện âm nhạc cuối năm', type: 'Thu', amount: '180.000.000 ₫', date: '15/12/2026', status: 'Đang xử lý' },
  { id: 'TC-104', title: 'Chi phí vận hành máy chủ & hạ tầng', type: 'Chi', amount: '18.500.000 ₫', date: '12/12/2026', status: 'Hoàn tất' },
]

const MONTHLY_DATA = [
  { month: 'T7', val: 62 },
  { month: 'T8', val: 75 },
  { month: 'T9', val: 68 },
  { month: 'T10', val: 84 },
  { month: 'T11', val: 92 },
  { month: 'T12', val: 100 },
]

export default function FinanceView({ searchQuery, theme }) {
  const [filter, setFilter] = useState('all')
  const [history, setHistory] = useState([])
  const [notifications, setNotifications] = useState([])
  const [notifLoading, setNotifLoading] = useState(false)
  const [unreadCount, setUnreadCount] = useState(0)
  const [showNotifForm, setShowNotifForm] = useState(false)
  const [notifForm, setNotifForm] = useState({ title: '', content: '', type: 'info' })
  const [notifMessage, setNotifMessage] = useState('')

  const loadNotifications = async () => {
    setNotifLoading(true)
    try {
      const data = await notificationsApi.list({ limit: 10 })
      const items = data.data || []
      setNotifications(items)
      setUnreadCount(items.filter((n) => !n.is_read).length)
    } catch (err) {
      console.error(err)
    } finally {
      setNotifLoading(false)
    }
  }

  useEffect(() => {
    auditApi.list({ resource: 'finance', limit: 5 }).then((r) => setHistory(r.data || [])).catch(() => {})
    loadNotifications()
  }, [])

  const handleMarkRead = async (id) => {
    try {
      await notificationsApi.markAsRead(id)
      await loadNotifications()
    } catch (err) {
      console.error(err)
    }
  }

  const handleMarkAllRead = async () => {
    try {
      await notificationsApi.markAllAsRead()
      await loadNotifications()
    } catch (err) {
      console.error(err)
    }
  }

  const handleSaveNotif = async (e) => {
    e.preventDefault()
    setNotifMessage('')
    try {
      await notificationsApi.create(notifForm)
      setShowNotifForm(false)
      setNotifForm({ title: '', content: '', type: 'info' })
      await loadNotifications()
    } catch (err) {
      setNotifMessage(err.message || 'Tạo thông báo thất bại')
    }
  }

  const filtered = TRANSACTIONS.filter((t) => {
    const matchFilter = filter === 'all' || t.type === filter
    const matchSearch =
      !searchQuery ||
      t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.id.toLowerCase().includes(searchQuery.toLowerCase())
    return matchFilter && matchSearch
  })

  const barStart = theme === 'neon' ? '#38bdf8' : '#f97316'
  const barEnd = theme === 'neon' ? '#818cf8' : '#6366f1'

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="card">
        <div className="section-header">
          <h2 className="section-title">Biểu đồ doanh thu 6 tháng gần nhất</h2>
        </div>
        <div className="chart-container">
          <svg viewBox="0 0 600 200" width="100%" height="100%">
            <defs>
              <linearGradient id="vkBarGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={barStart} />
                <stop offset="100%" stopColor={barEnd} />
              </linearGradient>
            </defs>
            {MONTHLY_DATA.map((d, i) => {
              const barH = d.val * 1.4
              const x = 45 + i * 90
              const y = 165 - barH
              return (
                <g key={d.month}>
                  <rect x={x} y={y} width="46" height={barH} rx="8" fill="url(#vkBarGrad)" />
                  <text x={x + 23} y="188" textAnchor="middle" fill="var(--text-muted)" fontSize="13">
                    {d.month}
                  </text>
                  <text x={x + 23} y={y - 6} textAnchor="middle" fill="var(--text-main)" fontSize="11" fontWeight="600">
                    {d.val}%
                  </text>
                </g>
              )
            })}
          </svg>
        </div>
      </div>

      <div className="card">
        <div className="section-header">
          <h2 className="section-title">Giao dịch tài chính</h2>
          <div style={{ display: 'flex', gap: 8 }}>
            {['all', 'Thu', 'Chi'].map((f) => (
              <button
                key={f}
                type="button"
                className={filter === f ? 'btn-primary' : 'btn-secondary'}
                onClick={() => setFilter(f)}
              >
                {f === 'all' ? 'Tất cả' : f}
              </button>
            ))}
          </div>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Mã GD</th>
                <th>Nội dung</th>
                <th>Loại</th>
                <th>Số tiền</th>
                <th>Ngày</th>
                <th>Trạng thái</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((t) => (
                <tr key={t.id}>
                  <td><strong>{t.id}</strong></td>
                  <td>{t.title}</td>
                  <td>
                    <span className={`badge ${t.type === 'Thu' ? 'badge-success' : 'badge-warning'}`}>
                      {t.type}
                    </span>
                  </td>
                  <td><strong>{t.amount}</strong></td>
                  <td>{t.date}</td>
                  <td>
                    <span className={`badge ${t.status === 'Hoàn tất' ? 'badge-success' : 'badge-warning'}`}>
                      {t.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <div className="section-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 className="section-title">Thông báo tài chính ({unreadCount} chưa đọc)</h2>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn-secondary" onClick={handleMarkAllRead} disabled={notifLoading}>
              Đánh dấu tất cả đã đọc
            </button>
            <button type="button" className="btn-primary" onClick={() => setShowNotifForm(true)}>
              + Thêm thông báo
            </button>
          </div>
        </div>
        {notifLoading ? (
          <div style={{ padding: 16, color: 'var(--text-muted)', textAlign: 'center' }}>Đang tải...</div>
        ) : (
          <div className="notif-list" style={{ maxHeight: 300, overflowY: 'auto', border: '1px solid var(--border)', borderRadius: 8, background: 'var(--bg-app)' }}>
            {notifications.length === 0 ? (
              <div style={{ padding: 16, color: 'var(--text-muted)', textAlign: 'center' }}>Chưa có thông báo</div>
            ) : (
              notifications.map((n) => (
                <div key={n.id} className="notif-row" style={{ cursor: 'pointer', borderBottom: '1px solid var(--border)', padding: 10 }} onClick={() => handleMarkRead(n.id)}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', gap: 8 }}>
                    <div style={{ flex: 1 }}>
                      <div className="notif-title" style={{ fontWeight: 600, color: 'var(--text-main)' }}>{n.title}</div>
                      <div className="notif-desc" style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>{n.content || ''}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
                        {new Date(n.created_at).toLocaleString('vi-VN')} {n.type && <span style={{ marginLeft: 6, textTransform: 'uppercase', fontSize: 10 }}>{n.type}</span>}
                      </div>
                    </div>
                    {!n.is_read && <span className="badge badge-warning" style={{ fontSize: 11, padding: '2px 6px' }}>Chưa đọc</span>}
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {showNotifForm && (
        <div className="modal-overlay" onClick={() => setShowNotifForm(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 560 }}>
            <h3 style={{ marginTop: 0 }}>Thêm thông báo</h3>
            <form onSubmit={handleSaveNotif}>
              <div className="form-group">
                <label>Tiêu đề</label>
                <input required value={notifForm.title} onChange={(e) => setNotifForm({ ...notifForm, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Nội dung</label>
                <textarea value={notifForm.content} onChange={(e) => setNotifForm({ ...notifForm, content: e.target.value })} rows={3} />
              </div>
              <div className="form-group">
                <label>Loại</label>
                <select value={notifForm.type} onChange={(e) => setNotifForm({ ...notifForm, type: e.target.value })}>
                  <option value="info">Thông tin</option>
                  <option value="warning">Cảnh báo</option>
                  <option value="success">Thành công</option>
                  <option value="error">Lỗi</option>
                </select>
              </div>
              <div className="form-actions">
                <button type="button" className="btn-secondary" onClick={() => setShowNotifForm(false)}>Hủy</button>
                <button type="submit" className="btn-primary" disabled={notifLoading}>
                  {notifLoading ? 'Đang lưu...' : 'Tạo'}
                </button>
              </div>
              {notifMessage && <div style={{ marginTop: 8, color: 'var(--danger-text)', fontSize: 13 }}>{notifMessage}</div>}
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
