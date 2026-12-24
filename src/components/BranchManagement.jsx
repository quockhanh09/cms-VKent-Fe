import { useState, useEffect } from 'react'
import { branchesApi } from '../services/api'

export default function BranchManagement() {
  const [branches, setBranches] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState({ name: '', code: '', type: 'branch', description: '', is_active: true })
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')

  const load = async () => {
    try {
      const data = await branchesApi.list()
      setBranches(data.data || [])
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const openCreate = () => {
    setEditing(null)
    setForm({ name: '', code: '', type: 'branch', description: '', is_active: true })
    setShowModal(true)
  }

  const openEdit = (b) => {
    setEditing(b)
    setForm({ name: b.name, code: b.code, type: b.type, description: b.description || '', is_active: b.is_active })
    setShowModal(true)
  }

  const handleSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    setMessage('')
    try {
      if (editing) {
        await branchesApi.update(editing.id, form)
      } else {
        await branchesApi.create(form)
      }
      setShowModal(false)
      load()
    } catch (err) {
      setMessage(err.message || 'Lưu thất bại')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id) => {
    if (!confirm('Xóa phân hệ này?')) return
    try {
      await branchesApi.delete(id)
      load()
    } catch (err) {
      alert(err.message)
    }
  }

  if (loading) return <div className="card">Đang tải...</div>

  return (
    <div className="card">
      <div className="section-header">
        <h2 className="section-title">Quản lý phân hệ / phòng ban ({branches.length})</h2>
        <button type="button" className="btn-primary" onClick={openCreate}>+ Thêm phân hệ</button>
      </div>

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Mã</th>
              <th>Tên phân hệ</th>
              <th>Loại</th>
              <th>Mô tả</th>
              <th>Trạng thái</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {branches.map((b) => (
              <tr key={b.id}>
                <td><strong>{b.code}</strong></td>
                <td>{b.name}</td>
                <td>{b.type}</td>
                <td>{b.description || '-'}</td>
                <td>
                  <span className={`badge ${b.is_active ? 'badge-success' : 'badge-danger'}`}>
                    {b.is_active ? 'Hoạt động' : 'Tạm ngừng'}
                  </span>
                </td>
                <td>
                  <button type="button" className="btn-secondary" style={{ padding: '4px 8px', fontSize: 12 }} onClick={() => openEdit(b)}>Sửa</button>
                  <button type="button" className="btn-secondary" style={{ padding: '4px 8px', fontSize: 12, marginLeft: 4, color: 'var(--danger-text)' }} onClick={() => handleDelete(b.id)}>Xóa</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <h3 style={{ marginTop: 0 }}>{editing ? 'Sửa phân hệ' : 'Thêm phân hệ mới'}</h3>
            <form onSubmit={handleSave}>
              <div className="form-group">
                <label>Tên phân hệ</label>
                <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Mã phân hệ</label>
                <input required value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Loại</label>
                <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                  <option value="system">Hệ thống</option>
                  <option value="branch">Phân hệ</option>
                  <option value="department">Phòng ban</option>
                </select>
              </div>
              <div className="form-group">
                <label>Mô tả</label>
                <input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Trạng thái</label>
                <select value={form.is_active ? 'true' : 'false'} onChange={(e) => setForm({ ...form, is_active: e.target.value === 'true' })}>
                  <option value="true">Hoạt động</option>
                  <option value="false">Tạm ngừng</option>
                </select>
              </div>
              <div className="form-actions">
                <button type="button" className="btn-secondary" onClick={() => setShowModal(false)}>Hủy</button>
                <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Đang lưu...' : 'Lưu'}</button>
              </div>
              {message && <div style={{ marginTop: 8, color: 'var(--danger-text)', fontSize: 13 }}>{message}</div>}
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
