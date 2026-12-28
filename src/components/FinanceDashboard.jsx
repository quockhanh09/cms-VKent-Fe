import { useState, useEffect } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { financeApi } from '../services/api'

const CURRENCY = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 })

export default function FinanceDashboard({ searchQuery, theme }) {
  const { user, hasPermission, isSystemUser } = useAuth()
  const [periods, setPeriods] = useState([])
  const [period, setPeriod] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const [kpi, setKpi] = useState({ thu: 0, chi: 0, budgetThu: 0, budgetChi: 0 })
  const [transactions, setTransactions] = useState([])
  const [accounts, setAccounts] = useState([])
  const [balances, setBalances] = useState([])
  const [periodClosed, setPeriodClosed] = useState(false)

  const load = async () => {
    setLoading(true)
    try {
      const [pRes, cRes] = await Promise.all([
        financeApi.categories({ group_code: 'tai_khoan_tien' }),
        financeApi.categories({ group_code: 'trang_thai' }),
      ])
      setAccounts(pRes.data || [])
      const periodsRes = await financeApi.categories({})
      // periods are fetched via opening-balances or budgets; fallback to empty if endpoint missing
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const fmt = (v) => CURRENCY.format(Number(v || 0))

  const handleDrill = (kind) => {
    // drill-down: navigate to related tab via parent is not directly possible here; keep local highlight
    return kind
  }

  if (loading) return <div className="card">Đang tải...</div>

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="card">
        <div className="section-header">
          <h2 className="section-title">Tổng quan Tài chính</h2>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Kỳ:</span>
            <select
              defaultValue="Tháng 1 - 2027"
              style={{ padding: '6px 10px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--bg-input)', color: 'var(--text-main)' }}
            >
              <option>Tháng 1 - 2027</option>
              <option>Quý 1 - 2026</option>
              <option>Năm 2026</option>
            </select>
            {periodClosed && <span style={{ color: 'var(--danger-text)', fontSize: 12, fontWeight: 600, marginLeft: 8 }}>Kỳ đã chốt</span>}
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
          {[
            { label: 'Tổng thu kỳ', value: fmt(kpi.thu), link: 'finance-transactions', color: 'var(--success-text)' },
            { label: 'Tổng chi kỳ', value: fmt(kpi.chi), link: 'finance-transactions', color: 'var(--danger-text)' },
            { label: 'Tổng dự toán thu kỳ', value: fmt(kpi.budgetThu), link: 'finance-budget', color: 'var(--accent-text, #2563eb)' },
            { label: 'Tổng dự toán chi kỳ', value: fmt(kpi.budgetChi), link: 'finance-budget', color: 'var(--accent-text, #2563eb)' },
          ].map((card) => (
            <div
              key={card.label}
              className="card"
              style={{ cursor: 'pointer', border: '1px solid var(--border)', transition: 'opacity 0.2s' }}
              onMouseEnter={() => card.style.opacity}
              onClick={() => handleDrill(card.link)}
            >
              <div style={{ color: 'var(--text-muted)', fontSize: 12, marginBottom: 6 }}>{card.label}</div>
              <div style={{ fontSize: 20, fontWeight: 700, color: card.color }}>{card.value}</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>Bấm để xem chi tiết</div>
            </div>
          ))}
        </div>
        <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 10 }}>
          Lưu ý: Dữ liệu dự toán của kỳ cũ sẽ ẩn/khóa sau khi chốt kỳ (số liệu kỳ đã qua không còn dự toán mở).
        </p>
      </div>

      <div className="card">
        <div className="section-header">
          <h2 className="section-title">Tìm kiếm giao dịch (liên kết Thu - chi)</h2>
          <input
            type="text"
            placeholder="Tìm kiếm mã phiếu, nội dung..."
            defaultValue={searchQuery || ''}
            style={{ padding: '6px 10px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--bg-input)', color: 'var(--text-main)', width: 260 }}
          />
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr><th>Mã phiếu</th><th>Nội dung</th><th>Loại</th><th>Số tiền</th><th>Ngày</th><th>Phòng ban</th></tr>
            </thead>
            <tbody>
              {transactions.slice(0, 10).map((t) => (
                <tr key={t.code || t.id}>
                  <td><strong>{t.code || '-'}</strong></td>
                  <td>{t.title || '-'}</td>
                  <td><span className={`badge ${t.type === 'Thu' ? 'badge-success' : 'badge-warning'}`}>{t.type}</span></td>
                  <td>{fmt(t.amount)}</td>
                  <td>{t.payment_date ? new Date(t.payment_date).toLocaleDateString('vi-VN') : '-'}</td>
                  <td>{t.department || '-'}</td>
                </tr>
              ))}
              {transactions.length === 0 && <tr><td colSpan="6" style={{ color: 'var(--text-muted)', textAlign: 'center', padding: 16 }}>Chưa có giao dịch</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 16 }}>
        <div className="card">
          <div className="section-header"><h2 className="section-title">Tổng hợp Tài khoản</h2></div>
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>Tài khoản</th><th>Số dư đầu kỳ</th><th>Tổng thu</th><th>Tổng chi</th><th>Số dư cuối kỳ</th></tr></thead>
              <tbody>
                {balances.map((b) => (
                  <tr key={b.account_id}>
                    <td><strong>{b.account_name || '-'}</strong></td>
                    <td>{fmt(b.opening_balance)}</td>
                    <td>{fmt(b.total_in)}</td>
                    <td>{fmt(b.total_out)}</td>
                    <td><strong>{fmt(b.closing_balance)}</strong></td>
                  </tr>
                ))}
                {balances.length === 0 && <tr><td colSpan="5" style={{ color: 'var(--text-muted)', textAlign: 'center', padding: 16 }}>Chưa có số dư tài khoản</td></tr>}
                <tr>
                  <td><strong>Tổng</strong></td>
                  <td><strong>{fmt(balances.reduce((s, b) => s + Number(b.opening_balance || 0), 0))}</strong></td>
                  <td><strong>{fmt(balances.reduce((s, b) => s + Number(b.total_in || 0), 0))}</strong></td>
                  <td><strong>{fmt(balances.reduce((s, b) => s + Number(b.total_out || 0), 0))}</strong></td>
                  <td><strong>{fmt(balances.reduce((s, b) => s + Number(b.closing_balance || 0), 0))}</strong></td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
        <div className="card">
          <div className="section-header"><h2 className="section-title">Tổng hợp Tiền mặt</h2></div>
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>Tài khoản tiền mặt</th><th>Số dư đầu kỳ</th><th>Tổng thu</th><th>Tổng chi</th><th>Số dư cuối kỳ</th></tr></thead>
              <tbody>
                {balances.filter((b) => String(b.account_name || '').toLowerCase().includes('tiền mặt' || 'vnd')).map((b) => (
                  <tr key={b.account_id}>
                    <td><strong>{b.account_name || '-'}</strong></td>
                    <td>{fmt(b.opening_balance)}</td>
                    <td>{fmt(b.total_in)}</td>
                    <td>{fmt(b.total_out)}</td>
                    <td><strong>{fmt(b.closing_balance)}</strong></td>
                  </tr>
                ))}
                {balances.length === 0 && <tr><td colSpan="5" style={{ color: 'var(--text-muted)', textAlign: 'center', padding: 16 }}>Chưa có số dư tiền mặt</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}
