import { useState, useEffect } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { financeApi, branchesApi } from '../services/api'
import { moneyFmt, moneyParse } from '../utils/money'

const CURRENCY = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 })
const STATUS_BADGE = { pending: 'badge-warning', approved: 'badge-success', overdue: 'badge-danger' }

export default function FinanceBudget({ searchQuery, theme }) {
  const { user, hasPermission } = useAuth()
  const canApprove = hasPermission('budget.approve')
  const canEdit = hasPermission('budget.update')
  const canDelete = hasPermission('budget.delete')

  const [periods, setPeriods] = useState([])
  const [departments, setDepartments] = useState([])
  const [budgets, setBudgets] = useState([])
  const [loading, setLoading] = useState(true)
  const [openDrawer, setOpenDrawer] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState({
    code: '', title: '', type: 'Thu', period_id: '', department: '', amount: '',
    planned_payment_date: '', status: 'pending', proposed_by: '', contact_name: '', reason: '', note: ''
  })
  const [attachments, setAttachments] = useState([])
  const [newAttachment, setNewAttachment] = useState({ doc_type: '', drive_url: '', file_name: '' })
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [viewBudget, setViewBudget] = useState(null)

  const fmt = (v) => CURRENCY.format(Number(v || 0))

  const load = async () => {
    setLoading(true)
    try {
      const bRes = await financeApi.budgets({ search: searchQuery })
      setBudgets(bRes.data || [])
    } catch (e) {
      console.error(e)
    }
    try {
      const pRes = await financeApi.periods()
      setPeriods(pRes.data || [])
    } catch (e) {
      console.error(e)
    }
    try {
      const dRes = await branchesApi.list()
      setDepartments(dRes.data || [])
    } catch (e) {
      console.error(e)
    }
    setLoading(false)
  }

  useEffect(() => { load() }, [searchQuery])

  const totals = {
    thu: budgets.filter(b => b.type === 'Thu').reduce((s, b) => s + Number(b.amount || 0), 0),
    chi: budgets.filter(b => b.type === 'Chi').reduce((s, b) => s + Number(b.amount || 0), 0),
  }

  const handleCreate = () => {
    setEditing(null)
    setForm({ code: '(tự sinh)', title: '', type: 'Thu', period_id: '', department: '', amount: '', planned_payment_date: '', status: 'pending', proposed_by: user?.full_name || '', contact_name: '', reason: '', note: '' })
    setAttachments([])
    setNewAttachment({ doc_type: '', drive_url: '', file_name: '' })
    setMessage('')
    setOpenDrawer(true)
  }

  const handleEdit = (b) => {
    setEditing(b)
    setForm({ ...b, code: b.code || '', title: b.title || '', type: b.type || 'Thu', department: b.department || '', amount: b.amount || '', planned_payment_date: b.planned_payment_date || '', status: b.status || 'pending', contact_name: b.contact_name || '', reason: '', note: b.note || '' })
    setAttachments(b.attachments || [])
    setMessage('')
    setOpenDrawer(true)
  }

  const handleDelete = async (id) => {
    if (!confirm('Xóa phiếu dự toán này?')) return
    try {
      await financeApi.deleteBudget(id, { body: { reason: 'Xóa phiếu dự toán' } })
      setMessage('Đã xóa')
      load()
    } catch (e) { alert(e.message) }
  }

  const handleApprove = async (id) => {
    try {
      await financeApi.approveBudget(id, { reason: 'Duyệt phiếu dự toán' })
      setMessage('Đã duyệt phiếu')
      load()
    } catch (e) { alert(e.message) }
  }

  const handleSave = async (e) => {
    e.preventDefault()
    setMessage('')
    setSaving(true)
    try {
      const payload = {
        title: form.title, type: form.type, period_id: form.period_id,
        department: form.department, amount: form.amount,
        planned_payment_date: form.planned_payment_date, status: form.status,
        contact_name: form.contact_name, reason: form.reason || 'Lập phiếu dự toán',
        proposed_by: form.proposed_by || user?.id,
      }
      if (editing) {
        await financeApi.updateBudget(editing.id, { ...payload, reason: form.reason || 'Cập nhật phiếu dự toán' })
      } else {
        await financeApi.createBudget(payload)
      }
      setOpenDrawer(false)
      setMessage('Lưu thành công')
      load()
    } catch (err) {
      setMessage(err.message || 'Lưu thất bại')
    } finally {
      setSaving(false)
    }
  }

  const addAttachment = () => {
    if (!newAttachment.file_name) return
    setAttachments([...attachments, { ...newAttachment }])
    setNewAttachment({ doc_type: '', drive_url: '', file_name: '' })
  }

  const removeAttachment = (i) => setAttachments(attachments.filter((_, k) => k !== i))

  const handleExport = async () => {
    try {
      const res = await financeApi.exportBudgets({ status: 'pending' })
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'danh-sach-du-toan-can-duyet.csv'
      a.click()
      URL.revokeObjectURL(url)
    } catch (e) { alert('Xuất danh sách thất bại: ' + e.message) }
  }

  if (loading) return <div className="card">Đang tải...</div>

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="card">
        <div className="section-header">
          <div>
            <h2 className="section-title">Dự toán</h2>
            <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: 0 }}>Quản lý phiếu dự toán thu/chi</p>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <select
              defaultValue="Tháng 1 - 2027"
              style={{ padding: '6px 10px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--bg-input)', color: 'var(--text-main)' }}
            >
              <option>Tháng 1 - 2027</option>
              <option>Quý 1 - 2026</option>
              <option>Năm 2026</option>
            </select>
            <button type="button" className="btn-secondary" onClick={handleExport}>
              Xuất danh sách cần duyệt
            </button>
            <button type="button" className="btn-primary" onClick={handleCreate}>
              + Thêm mới
            </button>
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12, marginBottom: 12 }}>
          <div className="card" style={{ padding: 14 }}>
            <div style={{ color: 'var(--text-muted)', fontSize: 12, marginBottom: 4 }}>Tổng dự toán thu kỳ này</div>
            <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--success-text)' }}>{fmt(totals.thu)}</div>
          </div>
          <div className="card" style={{ padding: 14 }}>
            <div style={{ color: 'var(--text-muted)', fontSize: 12, marginBottom: 4 }}>Tổng dự toán chi kỳ này</div>
            <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--danger-text)' }}>{fmt(totals.chi)}</div>
          </div>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>STT</th><th>Mã dự toán</th><th>Tên khoản dự toán</th><th>Loại</th><th>Ngày lập</th><th>Phòng ban</th><th>Số tiền</th><th>Trạng thái</th><th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {budgets.map((b, i) => (
                <tr key={b.code || b.id}>
                  <td>{i + 1}</td>
                  <td><strong>{b.code || '-'}</strong></td>
                  <td>{b.title || '-'}</td>
                  <td><span className={`badge ${b.type === 'Thu' ? 'badge-success' : 'badge-warning'}`}>{b.type}</span></td>
                  <td>{b.planned_payment_date || b.created_at ? new Date(b.planned_payment_date || b.created_at).toLocaleDateString('vi-VN') : '-'}</td>
                  <td>{b.department || '-'}</td>
                  <td>{fmt(b.amount)}</td>
                  <td><span className={`badge ${STATUS_BADGE[b.status] || 'badge-secondary'}`}>{b.status}</span></td>
                  <td>
                    <button type="button" className="btn-secondary" style={{ padding: '4px 8px', fontSize: 12 }} onClick={() => { setViewBudget(b); setOpenDrawer(true) }}>
                      Xem chi tiết
                    </button>
                    {canEdit && <button type="button" className="btn-secondary" style={{ padding: '4px 8px', fontSize: 12, marginLeft: 4 }} onClick={() => handleEdit(b)}>Sửa</button>}
                    {canDelete && <button type="button" className="btn-secondary" style={{ padding: '4px 8px', fontSize: 12, marginLeft: 4, color: 'var(--danger-text)' }} onClick={() => handleDelete(b.id)}>Xóa</button>}
                    {canApprove && b.status === 'pending' && <button type="button" className="btn-primary" style={{ padding: '4px 8px', fontSize: 12, marginLeft: 4 }} onClick={() => handleApprove(b.id)}>Phê duyệt</button>}
                  </td>
                </tr>
              ))}
              {budgets.length === 0 && <tr><td colSpan="9" style={{ color: 'var(--text-muted)', textAlign: 'center', padding: 16 }}>Chưa có phiếu dự toán</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {openDrawer && (
        <div className="modal-overlay" onClick={() => setOpenDrawer(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 700, maxHeight: '90vh', overflowY: 'auto' }}>
            <div className="section-header" style={{ marginBottom: 12 }}>
              <h2 className="section-title" style={{ margin: 0 }}>{editing ? 'Sửa phiếu dự toán' : 'Lập phiếu dự toán mới'}</h2>
            </div>
            <form onSubmit={handleSave}>
              <div className="form-group" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label>Mã dự toán</label>
                  <input value={form.code} disabled />
                </div>
                <div>
                  <label>Loại dự toán</label>
                  <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                    <option value="Thu">Thu</option>
                    <option value="Chi">Chi</option>
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label>Tên khoản dự toán</label>
                <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Kỳ kế toán</label>
                  <select value={form.period_id} onChange={(e) => setForm({ ...form, period_id: e.target.value })}>
                    <option value="">-- Chọn kỳ --</option>
                  {periods.map((p) => (
                    <option key={p.id} value={p.id}>{p.name} ({p.status})</option>
                  ))}
                </select>
              </div>
              <div className="form-group" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label>Ngày lập</label>
                  <input type="text" readOnly value={new Date().toLocaleDateString('vi-VN')} style={{ background: 'var(--bg-muted)', cursor: 'default' }} />
                </div>
                <div>
                  <label>Phòng ban</label>
                  <select value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })}>
                    <option value="">-- Chọn phòng ban --</option>
                    {departments.map((d) => (
                      <option key={d.id} value={d.name}>{d.name}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="form-group" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label>Số tiền dự kiến</label>
                  <input type="text" value={moneyFmt(form.amount)} onChange={(e) => setForm({ ...form, amount: moneyParse(e.target.value) })} />
                </div>
                <div>
                  <label>Ngày dự kiến thanh toán</label>
                  <input type="date" value={form.planned_payment_date} onChange={(e) => setForm({ ...form, planned_payment_date: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label>Đối tượng liên kết (Khách hàng / Đối tác / NCC)</label>
                <input placeholder="Chọn đối tượng từ Danh mục > Khách hàng..." value={form.contact_name} onChange={(e) => setForm({ ...form, contact_name: e.target.value })} />
                <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Nếu chưa có, gợi ý tạo nhanh trong Danh mục</span>
              </div>
              <div className="form-group">
                <label>Ghi chú</label>
                <textarea value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} rows={2} />
              </div>
              <div className="form-group">
                <label>Lý do (bắt buộc khi sửa)</label>
                <input value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} placeholder="Nhập lý do..." />
              </div>

              <div style={{ marginTop: 12, fontWeight: 600, fontSize: 13, color: 'var(--text-main)' }}>Tệp đính kèm (Loại chứng từ / Hồ sơ)</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr auto', gap: 8, marginBottom: 8 }}>
                <input value={newAttachment.doc_type} onChange={(e) => setNewAttachment({ ...newAttachment, doc_type: e.target.value })} placeholder="Loại chứng từ" style={{ padding: '6px 8px', borderRadius: 6, border: '1px solid var(--border)' }} />
                <input value={newAttachment.drive_url} onChange={(e) => setNewAttachment({ ...newAttachment, drive_url: e.target.value })} placeholder="Link Google Drive" style={{ padding: '6px 8px', borderRadius: 6, border: '1px solid var(--border)' }} />
                <input value={newAttachment.file_name} onChange={(e) => setNewAttachment({ ...newAttachment, file_name: e.target.value })} placeholder="Tên file" style={{ padding: '6px 8px', borderRadius: 6, border: '1px solid var(--border)' }} />
                <button type="button" className="btn-secondary" style={{ padding: '6px 10px', fontSize: 12 }} onClick={addAttachment}>Thêm</button>
              </div>
              <div style={{ borderTop: '1px solid var(--border)', paddingTop: 10, marginBottom: 10 }}>
                {attachments.map((a, i) => (
                  <div key={i} style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 12, marginBottom: 4 }}>
                    <span>{a.file_name}</span> <span style={{ color: 'var(--text-muted)' }}>({a.doc_type || '-'})</span>
                    <span style={{ color: 'var(--text-muted)', fontSize: 11 }}>{a.drive_url}</span>
                    <button type="button" className="btn-secondary" style={{ padding: '2px 6px', fontSize: 11, marginLeft: auto, color: 'var(--danger-text)' }} onClick={() => removeAttachment(i)}>Xóa</button>
                  </div>
                ))}
                {attachments.length === 0 && <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Chưa có tệp đính kèm</div>}
              </div>

              <div className="form-actions" style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 14 }}>
                <button type="button" className="btn-secondary" onClick={() => setOpenDrawer(false)}>Hủy</button>
                {editing && <button type="button" className="btn-secondary" onClick={() => handleApprove(editing.id)} disabled={!canApprove}>Phê duyệt</button>}
                <button type="submit" className="btn-primary" disabled={saving}>
                  {saving ? 'Đang lưu...' : editing ? 'Cập nhật' : 'Lưu'}
                </button>
              </div>
              {message && <div style={{ marginTop: 8, fontSize: 13, color: message.includes('thành công') || message.includes('Đã') ? 'var(--success-text)' : 'var(--danger-text)' }}>{message}</div>}
            </form>

            {viewBudget && (
              <div style={{ marginTop: 16, borderTop: '1px solid var(--border)', paddingTop: 12 }}>
                <h3 style={{ fontSize: 14, marginBottom: 8, color: 'var(--text-muted)' }}>Lịch sử sửa đổi</h3>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Chi tiết before/after và lý do sửa được lưu trong Nhật ký sửa đổi (xem mục Nhật ký sửa đổi).</div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
