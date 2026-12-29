import { useState, useEffect } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { financeApi, branchesApi } from '../services/api'
import { moneyFmt, moneyParse } from '../utils/money'

const CURRENCY = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 })
const TYPE_BADGE = { Thu: 'badge-success', Chi: 'badge-warning' }

export default function FinanceTransactions({ searchQuery, theme }) {
  const { user, hasPermission, isSystemUser } = useAuth()
  const canDelete = isSystemUser || hasPermission('transaction.delete')

  const [transactions, setTransactions] = useState([])
  const [loading, setLoading] = useState(true)
  const [openDrawer, setOpenDrawer] = useState(false)
  const [editing, setEditing] = useState(null)
  const [type, setType] = useState('Thu')
  const [form, setForm] = useState({
    code: '', title: '', type: 'Thu', category_id: '', department: '', amount: '',
    payment_date: '', account_id: '', method: 'cash', linked_budget_id: '',
    contact_name: '', created_by: '', reason: '', note: ''
  })
  const [attachments, setAttachments] = useState([])
  const [newAttachment, setNewAttachment] = useState({ doc_type: '', drive_url: '' })
  const [departments, setDepartments] = useState([])
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [totals, setTotals] = useState({ thu: 0, chi: 0 })

  const fmt = (v) => CURRENCY.format(Number(v || 0))

  const load = async () => {
    setLoading(true)
    try {
      const [tRes] = await Promise.all([financeApi.transactions({ search: searchQuery })])
      const data = tRes.data || []
      setTransactions(data)
      setTotals({
        thu: data.filter(t => t.type === 'Thu').reduce((s, t) => s + Number(t.amount || 0), 0),
        chi: data.filter(t => t.type === 'Chi').reduce((s, t) => s + Number(t.amount || 0), 0),
      })
    } catch (e) { console.error(e) }
    try {
      const dRes = await branchesApi.list()
      setDepartments(dRes.data || [])
    } catch (e) { console.error(e) }
    setLoading(false)
  }

  useEffect(() => { load() }, [searchQuery])

  const handleNew = (t) => {
    setEditing(null)
    setType(t)
    setForm({ code: '', title: '', type: t, category_id: '', department: '', amount: '', payment_date: '', account_id: '', method: 'cash', linked_budget_id: '', contact_name: '', created_by: user?.full_name || '', reason: '', note: '' })
    setAttachments([])
    setNewAttachment({ doc_type: '', drive_url: '' })
    setMessage('')
    setOpenDrawer(true)
  }

  const handleEdit = (t) => {
    setEditing(t)
    setType(t.type)
    setForm({ ...t, reason: '' })
    setAttachments(t.attachments || [])
    setMessage('')
    setOpenDrawer(true)
  }

  const handleDelete = async (id) => {
    if (!confirm('Xóa phiếu thu/chi này? (chỉ toàn quyền)')) return
    try {
      await financeApi.deleteTransaction(id, { body: { reason: 'Xóa phiếu thu/chi' } })
      setMessage('Đã xóa')
      load()
    } catch (e) { alert(e.message) }
  }

  const handleSave = async (e) => {
    e.preventDefault()
    setMessage('')
    setSaving(true)
    try {
      const payload = {
        title: form.title, type: form.type, category_id: form.category_id, department: form.department,
        amount: form.amount, payment_date: form.payment_date, account_id: form.account_id,
        method: form.method, linked_budget_id: form.linked_budget_id, contact_name: form.contact_name,
        created_by: form.created_by || user?.id, reason: form.reason || 'Lập phiếu thu/chi',
        attachments,
      }
      if (editing) {
        await financeApi.updateTransaction(editing.id, { ...payload, reason: form.reason || 'Cập nhật phiếu thu/chi' })
      } else {
        await financeApi.createTransaction(payload)
      }
      setOpenDrawer(false)
      load()
    } catch (err) {
      setMessage(err.message || 'Lưu thất bại')
    } finally { setSaving(false) }
  }

  const addAttachment = () => {
    if (!newAttachment.doc_type && !newAttachment.drive_url) return
    setAttachments(prev => [...prev, newAttachment])
    setNewAttachment({ doc_type: '', drive_url: '' })
  }

  const removeAttachment = (idx) => setAttachments(prev => prev.filter((_, i) => i !== idx))

  if (loading) return <div className="card">Đang tải...</div>

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="card">
        <div className="section-header">
          <div>
            <h2 className="section-title">Thu - chi</h2>
            <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: 0 }}>Quản lý phiếu thu / phiếu chi</p>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <select defaultValue="Tháng 1 - 2027" style={{ padding: '6px 10px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--bg-input)', color: 'var(--text-main)' }}>
              <option>Tháng 1 - 2027</option>
              <option>Quý 1 - 2026</option>
              <option>Năm 2026</option>
            </select>
            <button type="button" className="btn-primary" onClick={() => handleNew('Thu')}>+ Thêm mới</button>
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12, marginBottom: 12 }}>
          <div className="card" style={{ padding: 14 }}>
            <div style={{ color: 'var(--text-muted)', fontSize: 12, marginBottom: 4 }}>Tổng thu trong kỳ</div>
            <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--success-text)' }}>{fmt(totals.thu)}</div>
          </div>
          <div className="card" style={{ padding: 14 }}>
            <div style={{ color: 'var(--text-muted)', fontSize: 12, marginBottom: 4 }}>Tổng chi trong kỳ</div>
            <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--danger-text)' }}>{fmt(totals.chi)}</div>
          </div>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>STT</th><th>Mã phiếu</th><th>Tên khoản thu/chi</th><th>Loại</th><th>Ngày thanh toán</th><th>Danh mục</th><th>Phòng ban</th><th>Số tiền</th><th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {transactions.map((t, i) => (
                <tr key={t.code || t.id}>
                  <td>{i + 1}</td>
                  <td><strong>{t.code || '-'}</strong></td>
                  <td>{t.title || '-'}</td>
                  <td><span className={`badge ${TYPE_BADGE[t.type] || 'badge-secondary'}`}>{t.type}</span></td>
                  <td>{t.payment_date ? new Date(t.payment_date).toLocaleDateString('vi-VN') : '-'}</td>
                  <td>{t.category_id || '-'}</td>
                  <td>{t.department || '-'}</td>
                  <td>{fmt(t.amount)}</td>
                  <td>
                    <button type="button" className="btn-secondary" style={{ padding: '4px 8px', fontSize: 12 }} onClick={() => handleEdit(t)}>Xem/Sửa</button>
                    {canDelete && <button type="button" className="btn-secondary" style={{ padding: '4px 8px', fontSize: 12, marginLeft: 4, color: 'var(--danger-text)' }} onClick={() => handleDelete(t.id)}>Xóa</button>}
                  </td>
                </tr>
              ))}
              {transactions.length === 0 && <tr><td colSpan="9" style={{ color: 'var(--text-muted)', textAlign: 'center', padding: 16 }}>Chưa có giao dịch</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {openDrawer && (
        <div className="modal-overlay" onClick={() => setOpenDrawer(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 700, maxHeight: '90vh', overflowY: 'auto' }}>
            <div className="section-header" style={{ marginBottom: 12 }}>
              <h2 className="section-title" style={{ margin: 0 }}>{type === 'Thu' ? 'Lập phiếu thu' : 'Lập phiếu chi'}</h2>
            </div>
            <form onSubmit={handleSave}>
              <div className="form-group" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label>Mã phiếu</label>
                  <input value={form.code || '(tự sinh)'} disabled />
                </div>
                <div>
                  <label>Loại giao dịch</label>
                  <select value={type} onChange={(e) => setType(e.target.value)}>
                    <option value="Thu">Thu</option>
                    <option value="Chi">Chi</option>
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label>{type === 'Thu' ? 'Tên khoản thu' : 'Tên khoản chi'}</label>
                <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Danh mục thu/chi</label>
                <input placeholder="Chọn từ Danh mục > Khoản thu/Khoản chi" value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })} />
              </div>
              <div className="form-group" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label>{type === 'Thu' ? 'Người nộp tiền' : 'Người nhận tiền'}</label>
                  <input value={form.contact_name} onChange={(e) => setForm({ ...form, contact_name: e.target.value })} />
                  <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{type === 'Thu' ? '(có nút + tạo nhanh)' : ''}</span>
                </div>
                <div>
                  <label>Số tiền (VND)</label>
                  <input type="text" value={moneyFmt(form.amount)} onChange={(e) => setForm({ ...form, amount: moneyParse(e.target.value) })} />
                </div>
              </div>
              <div className="form-group" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label>{type === 'Thu' ? 'Ngày thu tiền' : 'Ngày chi tiền'}</label>
                  <input type="date" value={form.payment_date} onChange={(e) => setForm({ ...form, payment_date: e.target.value })} />
                </div>
                <div>
                  <label>{type === 'Thu' ? 'Tài khoản nhận tiền' : 'Tài khoản chi tiền'}</label>
                  <input placeholder="Chọn tài khoản (có nút +)" value={form.account_id} onChange={(e) => setForm({ ...form, account_id: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label>Phương thức thanh toán</label>
                <select value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value })}>
                  <option value="transfer">Chuyển khoản</option>
                  <option value="cash">Tiền mặt</option>
                </select>
              </div>
              <div className="form-group">
                <label>Liên kết dự toán (DT-... nếu có)</label>
                <input placeholder="Mã dự toán đã xác nhận" value={form.linked_budget_id} onChange={(e) => setForm({ ...form, linked_budget_id: e.target.value })} />
                <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Nếu sinh từ dự toán đã xác nhận, dữ liệu sẽ được map sẵn</span>
              </div>
              <div className="form-group">
                <label>Phòng ban</label>
                <select value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })}>
                  <option value="">-- Chọn phòng ban --</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.name}>{d.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Người lập phiếu</label>
                <input value={form.created_by || user?.full_name || ''} onChange={(e) => setForm({ ...form, created_by: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Chứng từ đính kèm (nhiều file: loại chứng từ + link)</label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: 8, marginTop: 4 }}>
                  <input value={newAttachment.doc_type} placeholder="Loại chứng từ" style={{ padding: '6px 8px', borderRadius: 6, border: '1px solid var(--border)' }} onChange={(e) => setNewAttachment({ ...newAttachment, doc_type: e.target.value })} />
                  <input value={newAttachment.drive_url} placeholder="Link Google Drive" style={{ padding: '6px 8px', borderRadius: 6, border: '1px solid var(--border)' }} onChange={(e) => setNewAttachment({ ...newAttachment, drive_url: e.target.value })} />
                  <button type="button" className="btn-secondary" style={{ padding: '6px 10px', fontSize: 12 }} onClick={addAttachment}>+</button>
                </div>
                {attachments.length > 0 && (
                  <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 4 }}>
                    {attachments.map((a, idx) => (
                      <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
                        <span style={{ flex: 1 }}>{a.doc_type || '(loại trống)'} {a.drive_url ? <>— <a href={a.drive_url} target="_blank" rel="noreferrer">link</a></> : ''}</span>
                        <button type="button" className="btn-secondary" style={{ padding: '2px 8px', fontSize: 11, color: 'var(--danger-text)' }} onClick={() => removeAttachment(idx)}>Xóa</button>
                      </div>
                    ))}
                  </div>
                )}
                <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>Liên kết mục 07 Danh mục &gt; Loại chứng từ / Hồ sơ; hỗ trợ tải lên Drive &amp; gắn link Google Drive</div>
              </div>
              <div className="form-group">
                <label>Ghi chú</label>
                <textarea value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} rows={2} />
              </div>
              <div className="form-group">
                <label>Lý do (bắt buộc khi sửa)</label>
                <input value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} placeholder="Nhập lý do..." />
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 8 }}>Lịch sử sửa đổi được đồng bộ về mục Nhật ký sửa đổi.</div>

              <div className="form-actions" style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 14 }}>
                <button type="button" className="btn-secondary" onClick={() => setOpenDrawer(false)}>Hủy</button>
                <button type="submit" className="btn-primary" disabled={saving}>
                  {saving ? 'Đang lưu...' : 'Lưu phiếu'}
                </button>
              </div>
              {message && <div style={{ marginTop: 8, fontSize: 13, color: message.includes('thành công') || message.includes('Đã') ? 'var(--success-text)' : 'var(--danger-text)' }}>{message}</div>}
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
