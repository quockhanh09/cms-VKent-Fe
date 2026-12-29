import { useState, useEffect } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { financeApi } from '../services/api'
import { moneyFmt, moneyParse } from '../utils/money'

const CURRENCY = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 })

export default function FinanceBalance({ searchQuery, theme }) {
  const { user, hasPermission, isSystemUser } = useAuth()
  const canSet = hasPermission('balance.set')
  const canClose = hasPermission('period.close')

  const [periods, setPeriods] = useState([])
  const [period, setPeriod] = useState(null)
  const [balances, setBalances] = useState([])
  const [summary, setSummary] = useState({ opening: 0, totalIn: 0, totalOut: 0, closing: 0 })
  const [loading, setLoading] = useState(true)
  const [openSet, setOpenSet] = useState(false)
  const [form, setForm] = useState({ period_id: '', account_id: '', opening_amount: '', reason: '' })
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)

  const fmt = (v) => CURRENCY.format(Number(v || 0))

  const load = async () => {
    setLoading(true)
    try {
      const [bRes, oRes] = await Promise.all([
        financeApi.categories({ group_code: 'tai_khoan_tien' }),
        financeApi.openingBalances(),
      ])
      setBalances(oRes.data || [])
      const opening = bRes.data.reduce((s, b) => s + Number(b.opening_amount || 0), 0)
      const totalIn = bRes.data.reduce((s, b) => s + Number(b.total_in || 0), 0)
      const totalOut = bRes.data.reduce((s, b) => s + Number(b.total_out || 0), 0)
      setSummary({ opening, totalIn, totalOut, closing: opening + totalIn - totalOut })
    } catch (e) { console.error(e) } finally { setLoading(false) }
  }

  useEffect(() => { load() }, [])

  const handleSet = () => {
    setOpenSet(true)
    setForm({ period_id: '', account_id: '', opening_amount: '', reason: '' })
    setMessage('')
  }

  const handleSaveSet = async (e) => {
    e.preventDefault()
    setMessage('')
    setSaving(true)
    try {
      await financeApi.setOpeningBalance({ ...form, reason: form.reason || 'Thiết lập số dư đầu kỳ' })
      setOpenSet(false)
      setMessage('Đã thiết lập số dư đầu kỳ')
      load()
    } catch (err) {
      setMessage(err.message || 'Thiết lập thất bại')
    } finally { setSaving(false) }
  }

  const handleClosePeriod = async () => {
    if (!confirm('Chốt kỳ sẽ khóa sửa/xóa trực tiếp trên dữ liệu kỳ này. Bạn chắc chắn?')) return
    try {
      await financeApi.closePeriod(period?.id || '', { reason: 'Chốt kỳ kế toán' })
      setMessage('Đã chốt kỳ')
      load()
    } catch (err) { alert(err.message || 'Chốt kỳ thất bại') }
  }

  if (loading) return <div className="card">Đang tải...</div>

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="card">
        <div className="section-header">
          <div>
            <h2 className="section-title">Số dư đầu kỳ - cuối kỳ</h2>
            <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: 0 }}>Quản lý số dư tài khoản tiền theo kỳ</p>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <select defaultValue="Tháng 1 - 2027" style={{ padding: '6px 10px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--bg-input)', color: 'var(--text-main)' }}>
              <option>Tháng 1 - 2027</option>
              <option>Khoảng ngày 15/01/2027 - 31/01/2027</option>
            </select>
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12, marginBottom: 12 }}>
          {[
            { label: 'Số dư đầu kỳ', value: fmt(summary.opening) },
            { label: 'Tổng thu trong kỳ', value: fmt(summary.totalIn), link: 'finance-transactions' },
            { label: 'Tổng chi trong kỳ', value: fmt(summary.totalOut), link: 'finance-transactions' },
            { label: 'Số dư cuối kỳ', value: fmt(summary.closing) },
          ].map((card, i) => (
            <div key={i} className="card" style={{ padding: 14, border: '1px solid var(--border)' }}>
              <div style={{ color: 'var(--text-muted)', fontSize: 12, marginBottom: 4 }}>{card.label}</div>
              <div style={{ fontSize: 20, fontWeight: 700 }}>{card.value}</div>
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {canSet && <button type="button" className="btn-primary" onClick={handleSet}>Thiết lập số dư đầu kỳ</button>}
          {canClose && period && <button type="button" className="btn-secondary" onClick={handleClosePeriod}>Chốt kỳ</button>}
        </div>
        {message && <div style={{ fontSize: 13, color: message.includes('thành công') || message.includes('Đã') ? 'var(--success-text)' : 'var(--danger-text)', marginTop: 8 }}>{message}</div>}
      </div>

      <div className="card">
        <div className="section-header"><h2 className="section-title">Chi tiết theo tài khoản tiền</h2></div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Tài khoản tiền</th><th>Số dư đầu kỳ</th><th>Tổng thu</th><th>Tổng chi</th><th>Số dư cuối kỳ</th><th></th>
              </tr>
            </thead>
            <tbody>
              {balances.map((b) => (
                <tr key={b.account_id} style={{ cursor: 'pointer' }}>
                  <td><strong>{b.account_name || '-'}</strong></td>
                  <td>{fmt(b.opening_balance)}</td>
                  <td>{fmt(b.total_in)}</td>
                  <td>{fmt(b.total_out)}</td>
                  <td><strong>{fmt(b.closing_balance)}</strong></td>
                  <td><button type="button" className="btn-secondary" style={{ padding: '4px 8px', fontSize: 12 }}>Xem giao dịch</button></td>
                </tr>
              ))}
              <tr>
                <td><strong>Tổng</strong></td>
                <td><strong>{fmt(summary.opening)}</strong></td>
                <td><strong>{fmt(summary.totalIn)}</strong></td>
                <td><strong>{fmt(summary.totalOut)}</strong></td>
                <td><strong>{fmt(summary.closing)}</strong></td>
                <td></td>
              </tr>
              {balances.length === 0 && <tr><td colSpan="6" style={{ color: 'var(--text-muted)', textAlign: 'center', padding: 16 }}>Chưa có số dư tài khoản</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {openSet && (
        <div className="modal-overlay" onClick={() => setOpenSet(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 520 }}>
            <div className="section-header" style={{ marginBottom: 12 }}>
              <h2 className="section-title" style={{ margin: 0 }}>Thiết lập số dư đầu kỳ</h2>
            </div>
            <form onSubmit={handleSaveSet}>
              <div className="form-group">
                <label>Kỳ</label>
                <select required value={form.period_id} onChange={(e) => setForm({ ...form, period_id: e.target.value })}>
                  <option value="">Chọn kỳ</option>
                  <option>Tháng 1 - 2027</option>
                </select>
              </div>
              <div className="form-group">
                <label>Tài khoản tiền</label>
                <select required value={form.account_id} onChange={(e) => setForm({ ...form, account_id: e.target.value })}>
                  <option value="">Chọn tài khoản</option>
                  <option>Quỹ tiền mặt</option>
                  <option>Vietcombank</option>
                  <option>MB Bank</option>
                </select>
              </div>
              <div className="form-group">
                <label>Số dư đầu kỳ (VND)</label>
                <input type="text" required value={moneyFmt(form.opening_amount)} onChange={(e) => setForm({ ...form, opening_amount: moneyParse(e.target.value) })} />
              </div>
              <div className="form-group">
                <label>Lý do (bắt buộc)</label>
                <input required value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} />
              </div>
              <div className="form-actions" style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 14 }}>
                <button type="button" className="btn-secondary" onClick={() => setOpenSet(false)}>Hủy</button>
                <button type="submit" className="btn-primary" disabled={saving}>
                  {saving ? 'Đang lưu...' : 'Lưu số dư'}
                </button>
              </div>
              {message && <div style={{ marginTop: 8, fontSize: 13, color: 'var(--danger-text)' }}>{message}</div>}
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
