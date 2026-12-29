import { useCallback, useEffect, useState } from 'react'
import { loansApi } from '../services/api'
import { moneyFmt, moneyParse } from '../utils/money'

const toISO = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const todayISO = () => toISO(new Date())
const addYears = (iso, years) => {
  const d = new Date(`${iso}T00:00:00`)
  d.setFullYear(d.getFullYear() + years)
  return toISO(d)
}
const fmtDate = (iso) => {
  if (!iso) return '-'
  const [y, m, d] = String(iso).slice(0, 10).split('-')
  return y && m && d ? `${d}/${m}/${y}` : iso
}
const money = (v) => `${Number(v || 0).toLocaleString('vi-VN')} ₫`

const LOAN_DISBURSEMENT_TYPES = [
  { value: 'invoice_request', label: 'Yêu cầu hóa đơn' },
  { value: 'overdraft', label: 'Thấu chi' },
]

const REPAYMENT_TYPES = [
  { value: 'principal', label: 'Trả nợ gốc' },
  { value: 'interest', label: 'Trả lãi' },
  { value: 'fee', label: 'Trả phí vay' },
]

const STATUS = {
  active: { label: 'Đang hoạt động', className: 'badge-success' },
  due_soon: { label: 'Sắp đáo hạn', className: 'badge-warning' },
  matured: { label: 'Đã đáo hạn', className: 'badge-danger' },
  completed: { label: 'Đã giải ngân hết', className: 'badge-success' },
}

const emptyLoanForm = () => {
  const t = todayISO()
  return {
    bank_name: '',
    total_limit: '',
    purpose: '',
    start_date: t,
    end_date: addYears(t, 1),
    maturity_date: addYears(t, 1),
    disbursement_type: 'normal',
    note: '',
    disbursements: [],
  }
}

const entryLabel = (e) => {
  if (e.entry_type === 'disbursement') return e.subtype === 'overdraft' ? 'Giải ngân (thấu chi)' : 'Giải ngân (yêu cầu hóa đơn)'
  if (e.entry_type === 'repayment') return ({ principal: 'Trả nợ gốc', interest: 'Trả lãi', fee: 'Trả phí vay' })[e.subtype] || 'Trả nợ'
  if (e.entry_type === 'maturity') return 'Đáo hạn khoản vay'
  if (e.entry_type === 'due') return 'Khoản vay đến hạn'
  return 'Giao dịch'
}

export default function Loans({ onOpenTransaction }) {
  const [loans, setLoans] = useState([])
  const [summary, setSummary] = useState({ total_limit: 0, disbursed: 0, remaining: 0, active: 0 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(emptyLoanForm)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [historyLoan, setHistoryLoan] = useState(null)
  const [history, setHistory] = useState(null)
  const [historyLoading, setHistoryLoading] = useState(false)
  const [disbForm, setDisbForm] = useState({ date: todayISO(), amount: '', disbursement_type: 'invoice_request', note: '' })
  const [repayForm, setRepayForm] = useState({ date: todayISO(), type: 'principal', amount: '', note: '' })
  const [savingHistory, setSavingHistory] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await loansApi.list()
      setLoans(res.data || [])
      setSummary(res.summary || { total_limit: 0, disbursed: 0, remaining: 0, active: 0 })
    } catch (e) {
      setError(e.message || 'Không tải được danh sách khoản vay')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  const openCreate = () => {
    setEditing(null)
    setForm(emptyLoanForm())
    setMessage('')
    setFormOpen(true)
  }

  const openEdit = (loan) => {
    setEditing(loan)
    setForm({
      bank_name: loan.bank_name,
      total_limit: String(loan.total_limit),
      purpose: loan.purpose || '',
      start_date: loan.start_date,
      end_date: loan.end_date,
      maturity_date: loan.maturity_date,
      disbursement_type: loan.disbursement_type || 'normal',
      note: loan.note || '',
      disbursements: [],
    })
    setMessage('')
    setFormOpen(true)
  }

  const addDisb = () => {
    setForm((prev) => ({
      ...prev,
      disbursements: [
        ...(prev.disbursements || []),
        { date: todayISO(), amount: '', disbursement_type: prev.disbursement_type || 'invoice_request', note: '' },
      ],
    }))
  }

  const updateDisb = (idx, patch) => {
    setForm((prev) => ({
      ...prev,
      disbursements: (prev.disbursements || []).map((d, i) => (i === idx ? { ...d, ...patch } : d)),
    }))
  }

  const removeDisb = (idx) => {
    setForm((prev) => ({ ...prev, disbursements: (prev.disbursements || []).filter((_, i) => i !== idx) }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setMessage('')
    const totalLimit = Number(form.total_limit)
    const disbursed = (form.disbursements || []).reduce((s, d) => s + Number(d.amount || 0), 0)
    if (!form.bank_name || !Number.isFinite(totalLimit) || totalLimit <= 0) {
      setMessage('Vui lòng nhập ngân hàng và tổng hạn mức lớn hơn 0')
      return
    }
    if (disbursed > totalLimit + 0.01) {
      setMessage('Tổng giải ngân vượt hạn mức vay')
      return
    }
    if (form.end_date < form.start_date || form.maturity_date < form.end_date) {
      setMessage('Ngày kỳ hạn/đáo hạn không hợp lệ')
      return
    }
    setSaving(true)
    try {
      const payload = {
        bank_name: form.bank_name,
        total_limit: totalLimit,
        purpose: form.purpose || null,
        start_date: form.start_date,
        end_date: form.end_date,
        maturity_date: form.maturity_date,
        disbursement_type: form.disbursement_type,
        note: form.note || null,
        disbursements: editing ? [] : (form.disbursements || []).map((d) => ({
          date: d.date,
          amount: Number(d.amount),
          disbursement_type: d.disbursement_type || form.disbursement_type,
          note: d.note || null,
        })),
      }
      if (editing) await loansApi.update(editing.id, payload)
      else await loansApi.create(payload)
      setFormOpen(false)
      setEditing(null)
      setForm(emptyLoanForm())
      load()
    } catch (err) {
      setMessage(err.message || 'Lưu thất bại')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (loan) => {
    if (!confirm(`Xóa khoản vay ${loan.code}?`)) return
    try {
      await loansApi.remove(loan.id)
      load()
    } catch (e) { alert(e.message) }
  }

  const openHistory = async (loan) => {
    setHistoryLoan(loan)
    setHistory(null)
    setHistoryLoading(true)
    try {
      const res = await loansApi.history(loan.id)
      setHistory(res.data)
    } catch (e) { alert(e.message) }
    finally { setHistoryLoading(false) }
  }

  const closeHistory = () => {
    if (savingHistory) return
    setHistoryLoan(null)
    setHistory(null)
  }

  const reloadHistory = async () => {
    if (!historyLoan) return
    try {
      const res = await loansApi.history(historyLoan.id)
      setHistory(res.data)
      load()
    } catch (e) { alert(e.message) }
  }

  const submitDisbursement = async (e) => {
    e.preventDefault()
    setSavingHistory(true)
    try {
      await loansApi.addDisbursement(historyLoan.id, {
        date: disbForm.date,
        amount: Number(disbForm.amount),
        disbursement_type: disbForm.disbursement_type,
        note: disbForm.note || null,
      })
      setDisbForm({ date: todayISO(), amount: '', disbursement_type: 'invoice_request', note: '' })
      await reloadHistory()
    } catch (err) { alert(err.message || 'Thêm giải ngân thất bại') }
    finally { setSavingHistory(false) }
  }

  const submitRepayment = async (e) => {
    e.preventDefault()
    setSavingHistory(true)
    try {
      await loansApi.addRepayment(historyLoan.id, {
        date: repayForm.date,
        type: repayForm.type,
        amount: Number(repayForm.amount),
        note: repayForm.note || null,
      })
      setRepayForm({ date: todayISO(), type: 'principal', amount: '', note: '' })
      await reloadHistory()
    } catch (err) { alert(err.message || 'Ghi nhận trả nợ thất bại') }
    finally { setSavingHistory(false) }
  }

  if (loading) return <div className="card">Đang tải...</div>

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="card">
        <div className="section-header">
          <div>
            <h2 className="section-title">Khoản vay</h2>
            <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: '4px 0 0' }}>
              Quản lý hạn mức, các lần giải ngân và lịch sử trả nợ. Mỗi giao dịch sẽ tạo phiếu thu/chi ở mục Thu - Chi.
            </p>
          </div>
          <button type="button" className="btn-primary" onClick={openCreate}>+ Thêm khoản vay</button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12, marginTop: 12 }}>
          <div className="card" style={{ margin: 0, padding: 12 }}>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Tổng hạn mức</div>
            <div style={{ fontSize: 18, fontWeight: 700 }}>{money(summary.total_limit)}</div>
          </div>
          <div className="card" style={{ margin: 0, padding: 12 }}>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Đã giải ngân</div>
            <div style={{ fontSize: 18, fontWeight: 700 }}>{money(summary.disbursed)}</div>
          </div>
          <div className="card" style={{ margin: 0, padding: 12 }}>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Còn lại</div>
            <div style={{ fontSize: 18, fontWeight: 700 }}>{money(summary.remaining)}</div>
          </div>
          <div className="card" style={{ margin: 0, padding: 12 }}>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Khoản vay đang hoạt động</div>
            <div style={{ fontSize: 18, fontWeight: 700 }}>{summary.active}</div>
          </div>
        </div>

        {error && <div style={{ color: 'var(--danger-text)', fontSize: 13, marginTop: 8 }}>{error}</div>}

        <div className="table-wrap" style={{ marginTop: 12 }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Mã</th>
                <th>Ngân hàng</th>
                <th style={{ textAlign: 'right' }}>Hạn mức</th>
                <th style={{ textAlign: 'right' }}>Đã giải ngân</th>
                <th style={{ textAlign: 'right' }}>Còn lại</th>
                <th>Kỳ hạn</th>
                <th>Ngày đáo hạn</th>
                <th>Trạng thái</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {loans.map((loan) => (
                <tr key={loan.id}>
                  <td><strong>{loan.code}</strong></td>
                  <td>{loan.bank_name}</td>
                  <td style={{ textAlign: 'right' }}>{money(loan.total_limit)}</td>
                  <td style={{ textAlign: 'right' }}>{money(loan.disbursed_amount)}</td>
                  <td style={{ textAlign: 'right', fontWeight: 600 }}>{money(loan.remaining_amount)}</td>
                  <td>{fmtDate(loan.start_date)} → {fmtDate(loan.end_date)}</td>
                  <td>{fmtDate(loan.maturity_date)}</td>
                  <td>
                    <span className={`badge ${STATUS[loan.status]?.className || 'badge-success'}`}>
                      {STATUS[loan.status]?.label || loan.status}
                    </span>
                  </td>
                  <td>
                    <button type="button" className="btn-secondary" style={{ padding: '4px 8px', fontSize: 12 }} onClick={() => openHistory(loan)}>Lịch sử</button>
                    <button type="button" className="btn-secondary" style={{ padding: '4px 8px', fontSize: 12, marginLeft: 4 }} onClick={() => openEdit(loan)}>Sửa</button>
                    {loan.disbursement_count === 0 && (
                      <button type="button" className="btn-secondary" style={{ padding: '4px 8px', fontSize: 12, marginLeft: 4, color: 'var(--danger-text)' }} onClick={() => handleDelete(loan)}>Xóa</button>
                    )}
                  </td>
                </tr>
              ))}
              {loans.length === 0 && (
                <tr><td colSpan="9" style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 16 }}>Chưa có khoản vay nào</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {formOpen && (
        <div className="modal-overlay" onClick={() => { if (!saving) setFormOpen(false) }}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 780, width: '95%' }}>
            <div className="section-header" style={{ marginBottom: 12 }}>
              <h2 className="section-title" style={{ margin: 0 }}>{editing ? 'Sửa khoản vay' : 'Thêm khoản vay mới'}</h2>
            </div>
            <form onSubmit={handleSubmit}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
                <div className="form-group">
                  <label>Ngân hàng vay *</label>
                  <input required value={form.bank_name} onChange={(e) => setForm({ ...form, bank_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Tổng hạn mức vay (₫) *</label>
                  <input required type="text" value={moneyFmt(form.total_limit)} onChange={(e) => setForm({ ...form, total_limit: moneyParse(e.target.value) })} />
                </div>
                <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                  <label>Mục đích giải ngân (lương, thanh toán hợp đồng, ...)</label>
                  <input value={form.purpose} onChange={(e) => setForm({ ...form, purpose: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Kỳ hạn từ ngày *</label>
                  <input type="date" required value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Kỳ hạn đến ngày *</label>
                  <input type="date" required value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Ngày đáo hạn (ngày phải trả) *</label>
                  <input type="date" required value={form.maturity_date} onChange={(e) => setForm({ ...form, maturity_date: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Loại gói vay</label>
                  <select value={form.disbursement_type} onChange={(e) => setForm({ ...form, disbursement_type: e.target.value })}>
                    <option value="normal">Bình thường</option>
                    <option value="overdraft">Thấu chi</option>
                  </select>
                </div>
                <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                  <label>Ghi chú</label>
                  <input value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
                </div>
              </div>

              {!editing && (
                <>
                  <div style={{ marginTop: 16, fontWeight: 600 }}>Lần giải ngân</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', margin: '4px 0 8px' }}>
                    Có thể thêm nhiều lần giải ngân. Tổng các lần không được vượt hạn mức.
                  </div>
                  <div className="table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr><th>Ngày giải ngân</th><th>Số tiền</th><th>Loại giải ngân</th><th>Ghi chú</th><th></th></tr>
                      </thead>
                      <tbody>
                        {(form.disbursements || []).map((d, idx) => (
                          <tr key={idx}>
                            <td><input type="date" value={d.date} onChange={(e) => updateDisb(idx, { date: e.target.value })} /></td>
                            <td><input type="text" value={moneyFmt(d.amount)} onChange={(e) => updateDisb(idx, { amount: moneyParse(e.target.value) })} /></td>
                            <td>
                              <select value={d.disbursement_type || form.disbursement_type} onChange={(e) => updateDisb(idx, { disbursement_type: e.target.value })}>
                                {LOAN_DISBURSEMENT_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                              </select>
                            </td>
                            <td><input value={d.note || ''} onChange={(e) => updateDisb(idx, { note: e.target.value })} /></td>
                            <td><button type="button" className="btn-secondary" style={{ padding: '4px 8px', fontSize: 12 }} onClick={() => removeDisb(idx)}>Xóa</button></td>
                          </tr>
                        ))}
                        {(form.disbursements || []).length === 0 && (
                          <tr><td colSpan="5" style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 12 }}>Chưa có lần giải ngân nào — có thể thêm sau</td></tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                  <button type="button" className="btn-secondary" style={{ marginTop: 8, fontSize: 12 }} onClick={addDisb}>+ Thêm lần giải ngân</button>
                </>
              )}

              {message && <div style={{ marginTop: 10, fontSize: 13, color: 'var(--danger-text)' }}>{message}</div>}

              <div className="form-actions" style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 14 }}>
                <button type="button" className="btn-secondary" onClick={() => setFormOpen(false)} disabled={saving}>Hủy</button>
                <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Đang lưu...' : 'Lưu'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {historyLoan && (
        <div className="modal-overlay" onClick={closeHistory}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 980, width: '95%' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
              <div>
                <h2 className="section-title" style={{ margin: 0 }}>Lịch sử giao dịch khoản vay - {historyLoan.code}</h2>
                <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: '4px 0 0' }}>
                  {historyLoan.bank_name} · hạn mức {money(historyLoan.total_limit)} · đáo hạn {fmtDate(historyLoan.maturity_date)}
                </p>
              </div>
              <button type="button" className="btn-secondary" onClick={closeHistory}>Đóng</button>
            </div>

            {historyLoading ? (
              <div style={{ padding: 16 }}>Đang tải...</div>
            ) : history && (
              <>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12, marginTop: 12 }}>
                  <div className="card" style={{ margin: 0, padding: 12 }}>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Hạn mức</div>
                    <div style={{ fontSize: 17, fontWeight: 700 }}>{money(history.summary.total_limit)}</div>
                  </div>
                  <div className="card" style={{ margin: 0, padding: 12 }}>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Đã giải ngân</div>
                    <div style={{ fontSize: 17, fontWeight: 700 }}>{money(history.summary.disbursed)}</div>
                  </div>
                  <div className="card" style={{ margin: 0, padding: 12 }}>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Còn lại</div>
                    <div style={{ fontSize: 17, fontWeight: 700 }}>{money(history.summary.remaining)}</div>
                  </div>
                  <div className="card" style={{ margin: 0, padding: 12 }}>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Trạng thái</div>
                    <div style={{ fontSize: 17, fontWeight: 700 }}>{STATUS[history.summary.status]?.label || history.summary.status}</div>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16, marginTop: 16 }}>
                  <form onSubmit={submitDisbursement} style={{ border: '1px solid var(--border)', borderRadius: 8, padding: 12 }}>
                    <h3 style={{ margin: '0 0 8px', fontSize: 15 }}>Giải ngân mới</h3>
                    <div className="form-group">
                      <label>Ngày giải ngân *</label>
                      <input type="date" required value={disbForm.date} onChange={(e) => setDisbForm({ ...disbForm, date: e.target.value })} />
                    </div>
                    <div className="form-group">
                      <label>Số tiền (₫) *</label>
                      <input type="text" required value={moneyFmt(disbForm.amount)} onChange={(e) => setDisbForm({ ...disbForm, amount: moneyParse(e.target.value) })} />
                    </div>
                    <div className="form-group">
                      <label>Loại giải ngân</label>
                      <select value={disbForm.disbursement_type} onChange={(e) => setDisbForm({ ...disbForm, disbursement_type: e.target.value })}>
                        {LOAN_DISBURSEMENT_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                      </select>
                    </div>
                    <div className="form-group">
                      <label>Ghi chú</label>
                      <input value={disbForm.note} onChange={(e) => setDisbForm({ ...disbForm, note: e.target.value })} />
                    </div>
                    <button type="submit" className="btn-primary" disabled={savingHistory} style={{ fontSize: 12 }}>
                      {savingHistory ? 'Đang lưu...' : 'Lưu giải ngân'}
                    </button>
                  </form>

                  <form onSubmit={submitRepayment} style={{ border: '1px solid var(--border)', borderRadius: 8, padding: 12 }}>
                    <h3 style={{ margin: '0 0 8px', fontSize: 15 }}>Ghi nhận trả nợ</h3>
                    <div className="form-group">
                      <label>Ngày trả *</label>
                      <input type="date" required value={repayForm.date} onChange={(e) => setRepayForm({ ...repayForm, date: e.target.value })} />
                    </div>
                    <div className="form-group">
                      <label>Loại trả nợ</label>
                      <select value={repayForm.type} onChange={(e) => setRepayForm({ ...repayForm, type: e.target.value })}>
                        {REPAYMENT_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                      </select>
                    </div>
                    <div className="form-group">
                      <label>Số tiền (₫) *</label>
                      <input type="text" required value={moneyFmt(repayForm.amount)} onChange={(e) => setRepayForm({ ...repayForm, amount: moneyParse(e.target.value) })} />
                    </div>
                    <div className="form-group">
                      <label>Ghi chú</label>
                      <input value={repayForm.note} onChange={(e) => setRepayForm({ ...repayForm, note: e.target.value })} />
                    </div>
                    <button type="submit" className="btn-primary" disabled={savingHistory} style={{ fontSize: 12 }}>
                      {savingHistory ? 'Đang lưu...' : 'Lưu trả nợ'}
                    </button>
                  </form>
                </div>

                <div className="table-wrap" style={{ marginTop: 16 }}>
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Ngày</th>
                        <th>Loại giao dịch</th>
                        <th>Hướng</th>
                        <th style={{ textAlign: 'right' }}>Số tiền</th>
                        <th>Mã phiếu Thu - Chi</th>
                        <th>Ghi chú</th>
                        <th></th>
                      </tr>
                    </thead>
                    <tbody>
                      {history.entries.map((e) => (
                        <tr key={`${e.entry_type}-${e.entry_id ?? e.entry_date}`}>
                          <td>{fmtDate(e.entry_date)}</td>
                          <td>{entryLabel(e)}</td>
                          <td>
                            {e.direction === 'Thu' && <span className="badge badge-success">Thu</span>}
                            {e.direction === 'Chi' && <span className="badge badge-danger">Chi</span>}
                            {!e.direction && <span className="badge">-</span>}
                          </td>
                          <td style={{ textAlign: 'right' }}>{e.amount ? money(e.amount) : '-'}</td>
                          <td>{e.transaction_code || '-'}</td>
                          <td>{e.note || e.title || '-'}</td>
                          <td>
                            {e.transaction_code && onOpenTransaction && (
                              <button type="button" className="btn-secondary" style={{ padding: '4px 8px', fontSize: 12 }} onClick={() => onOpenTransaction(e.transaction_code)}>
                                Xem phiếu
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                      {history.entries.length === 0 && (
                        <tr><td colSpan="7" style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 16 }}>Chưa có giao dịch</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>

                <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 8 }}>
                  Ghi chú: Các lần giải ngân/trả nợ sẽ tự tạo phiếu thu/chi và liền kê ở mục Thu - Chi. Các khoản đến hạn/đáo hạn được hiển thị trong lịch sử.
                </p>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}