import { useState, useEffect } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { financeApi } from '../services/api'

const GROUPS = [
  { code: 'khach_hang', label: 'Khách hàng / Đối tác / Nhà cung cấp' },
  { code: 'khoan_thu', label: 'Danh mục khoản thu' },
  { code: 'khoan_chi', label: 'Danh mục khoản chi' },
  { code: 'duan_hopdong', label: 'Dự án / Hợp đồng' },
  { code: 'phong_ban', label: 'Phòng ban' },
  { code: 'tai_khoan_tien', label: 'Tài khoản tiền' },
  { code: 'loai_chung_tu', label: 'Loại chứng từ / Hồ sơ' },
  { code: 'trang_thai', label: 'Trạng thái & cấu hình danh mục' },
]

export default function FinanceCategories({ searchQuery, theme }) {
  const { hasPermission } = useAuth()
  const [group, setGroup] = useState('khach_hang')
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [openForm, setOpenForm] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState({ group_code: '', object_type: '', code: '', name: '', description: '', parent_id: '', sort_order: 0, is_active: true })
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')

  const load = async () => {
    setLoading(true)
    try {
      const res = await financeApi.categories({ group_code: group })
      setItems(res.data || [])
    } catch (e) { console.error(e) } finally { setLoading(false) }
  }

  useEffect(() => { load() }, [group, searchQuery])

  const handleNew = () => {
    setEditing(null)
    setForm({ group_code: group, object_type: '', code: '', name: '', description: '', parent_id: '', sort_order: 0, is_active: true })
    setMessage('')
    setOpenForm(true)
  }

  const handleEdit = (it) => {
    setEditing(it)
    setForm({ ...it })
    setMessage('')
    setOpenForm(true)
  }

  const handleDelete = async (id) => {
    if (!confirm('Xóa danh mục này?')) return
    try {
      await financeApi.deleteCategory(id)
      setMessage('Đã xóa')
      load()
    } catch (e) { alert(e.message) }
  }

  const handleSave = async (e) => {
    e.preventDefault()
    setMessage('')
    setSaving(true)
    try {
      if (editing) {
        await financeApi.updateCategory(editing.id, form)
      } else {
        await financeApi.createCategory(form)
      }
      setOpenForm(false)
      load()
    } catch (err) {
      setMessage(err.message || 'Lưu thất bại')
    } finally { setSaving(false) }
  }

  if (loading) return <div className="card">Đang tải...</div>

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="card">
        <div className="section-header">
          <h2 className="section-title">Danh mục chủ dữ liệu</h2>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
          {GROUPS.map((g) => (
            <button
              key={g.code}
              type="button"
              onClick={() => setGroup(g.code)}
              className={group === g.code ? 'btn-primary' : 'btn-secondary'}
              style={{ padding: '6px 12px', fontSize: 12, borderRadius: 8 }}
            >
              {g.label}
            </button>
          ))}
        </div>
        <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: 0 }}>
          Quản lý CRUD cho 8 nhóm danh mục dùng chung toàn phân hệ tài chính.
        </p>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr><th>Mã</th><th>Tên</th><th>Loại đối tượng</th><th>Mô tả</th><th>Sắp xếp</th><th>Trạng thái</th><th>Thao tác</th></tr>
            </thead>
            <tbody>
              {items.map((it) => (
                <tr key={it.id}>
                  <td><strong>{it.code || '-'}</strong></td>
                  <td>{it.name || '-'}</td>
                  <td>{it.object_type || '-'}</td>
                  <td>{it.description || '-'}</td>
                  <td>{it.sort_order ?? 0}</td>
                  <td><span className={`badge ${it.is_active ? 'badge-success' : 'badge-danger'}`}>{it.is_active ? 'Hoạt động' : 'Khóa'}</span></td>
                  <td>
                    <button type="button" className="btn-secondary" style={{ padding: '4px 8px', fontSize: 12 }} onClick={() => handleEdit(it)}>Sửa</button>
                    <button type="button" className="btn-secondary" style={{ padding: '4px 8px', fontSize: 12, marginLeft: 4, color: 'var(--danger-text)' }} onClick={() => handleDelete(it.id)}>Xóa</button>
                  </td>
                </tr>
              ))}
              {items.length === 0 && <tr><td colSpan="7" style={{ color: 'var(--text-muted)', textAlign: 'center', padding: 16 }}>Chưa có danh mục trong nhóm này</td></tr>}
            </tbody>
          </table>
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 10 }}>
          <button type="button" className="btn-primary" onClick={handleNew}>+ Thêm danh mục</button>
        </div>
      </div>

      {openForm && (
        <div className="modal-overlay" onClick={() => setOpenForm(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 560 }}>
            <div className="section-header" style={{ marginBottom: 12 }}>
              <h2 className="section-title" style={{ margin: 0 }}>{editing ? 'Sửa' : 'Thêm mới'} danh mục</h2>
            </div>
            <form onSubmit={handleSave}>
              <div className="form-group">
                <label>Nhóm danh mục</label>
                <select value={form.group_code} disabled>
                  {GROUPS.map((g) => (group === g.code ? <option key={g.code} value={g.code}>{g.label}</option> : null))}
                </select>
              </div>
              <div className="form-group">
                <label>Loại đối tượng (Khách hàng / Đối tác / NCC)</label>
                <input value={form.object_type || ''} onChange={(e) => setForm({ ...form, object_type: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Mã</label>
                <input value={form.code || ''} onChange={(e) => setForm({ ...form, code: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Tên</label>
                <input required value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Mô tả</label>
                <input value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Cha (dành cho danh mục cấp bậc)</label>
                <input value={form.parent_id || ''} onChange={(e) => setForm({ ...form, parent_id: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Thứ tự</label>
                <input type="number" value={form.sort_order ?? 0} onChange={(e) => setForm({ ...form, sort_order: Number(e.target.value) || 0 })} />
              </div>
              <div className="form-group" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <input type="checkbox" checked={form.is_active !== false} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} />
                <span>Hoạt động</span>
              </div>
              <div className="form-actions" style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 14 }}>
                <button type="button" className="btn-secondary" onClick={() => setOpenForm(false)}>Hủy</button>
                <button type="submit" className="btn-primary" disabled={saving}>
                  {saving ? 'Đang lưu...' : 'Lưu'}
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
