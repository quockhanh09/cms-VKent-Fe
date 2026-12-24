import { useState } from 'react'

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
    </div>
  )
}

