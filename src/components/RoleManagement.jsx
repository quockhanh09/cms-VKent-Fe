import { useState, useEffect } from 'react'
import { rolesApi, permissionsApi } from '../services/api'

export default function RoleManagement() {
  const [roles, setRoles] = useState([])
  const [permResources, setPermResources] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState({ name: '', display_name: '', description: '', level: 3, permission_ids: [] })
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')

  const load = async () => {
    try {
      const [r, p] = await Promise.all([rolesApi.list(), permissionsApi.resources()])
      setRoles(r.data || [])
      setPermResources(p.data || [])
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const openCreate = () => {
    setEditing(null)
    setForm({ name: '', display_name: '', description: '', level: 3, permission_ids: [] })
    setShowModal(true)
  }

  const openEdit = async (r) => {
    setEditing(r)
    try {
      const data = await rolesApi.get(r.id)
      const permIds = (data.data.permissions || []).map((p) => p.id)
      setForm({
        name: data.data.name,
        display_name: data.data.display_name,
        description: data.data.description || '',
        level: data.data.level,
        permission_ids: permIds,
      })
    } catch (err) {
      console.error(err)
    }
    setShowModal(true)
  }

  const handleSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    setMessage('')
    try {
      if (editing) {
        await rolesApi.update(editing.id, {
          display_name: form.display_name,
          description: form.description,
          level: form.level,
        })
        await rolesApi.assignPermissions(editing.id, form.permission_ids)
      } else {
        const res = await rolesApi.create({
          name: form.name,
          display_name: form.display_name,
          description: form.description,
          level: form.level,
          permission_ids: form.permission_ids,
        })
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
    if (!confirm('Xóa vai trò này?')) return
    try {
      await rolesApi.delete(id)
      load()
    } catch (err) {
      alert(err.message)
    }
  }

  if (loading) return <div className="card">Đang tải...</div>

  return (
    <div className="card">
      <div className="section-header">
        <h2 className="section-title">Quản lý vai trò ({roles.length})</h2>
        <button type="button" className="btn-primary" onClick={openCreate}>+ Thêm vai trò</button>
      </div>

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Mã vai trò</th>
              <th>Tên hiển thị</th>
              <th>Cấp bậc</th>
              <th>Số người dùng</th>
              <th>Trạng thái</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {roles.map((r) => (
              <tr key={r.id}>
                <td><strong>{r.name}</strong></td>
                <td>{r.display_name}</td>
                <td>{r.level}</td>
                <td>{r.user_count}</td>
                <td>
                  <span className={`badge ${r.is_immutable ? 'badge-warning' : 'badge-success'}`}>
                    {r.is_immutable ? 'Bất biến' : 'Đang hoạt động'}
                  </span>
                </td>
                <td>
                  {!r.is_immutable && (
                    <>
                      <button type="button" className="btn-secondary" style={{ padding: '4px 8px', fontSize: 12 }} onClick={() => openEdit(r)}>Sửa</button>
                      <button type="button" className="btn-secondary" style={{ padding: '4px 8px', fontSize: 12, marginLeft: 4, color: 'var(--danger-text)' }} onClick={() => handleDelete(r.id)}>Xóa</button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 600, maxHeight: '80vh', overflow: 'auto' }}>
            <h3 style={{ marginTop: 0 }}>{editing ? 'Sửa vai trò' : 'Thêm vai trò mới'}</h3>
            <form onSubmit={handleSave}>
              {!editing && (
                <div className="form-group">
                  <label>Mã vai trò</label>
                  <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                </div>
              )}
              <div className="form-group">
                <label>Tên hiển thị</label>
                <input required value={form.display_name} onChange={(e) => setForm({ ...form, display_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Mô tả</label>
                <input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Cấp bậc</label>
                <select value={form.level} onChange={(e) => setForm({ ...form, level: parseInt(e.target.value) })}>
                  <option value={1}>1 - Cao nhất</option>
                  <option value={2}>2 - Quản lý</option>
                  <option value={3}>3 - Nhân viên</option>
                </select>
              </div>
              <div className="form-group">
                <label>Quyền hạn</label>
                <div style={{ maxHeight: 200, overflow: 'auto', border: '1px solid var(--border)', borderRadius: 8, padding: 8 }}>
                  {permResources.map((res) => (
                    <div key={res.resource} style={{ marginBottom: 8 }}>
                      <strong style={{ fontSize: 12, textTransform: 'uppercase', color: 'var(--text-muted)' }}>{res.resource}</strong>
                      {res.permissions.map((p) => (
                        <label key={p.id} style={{ display: 'block', fontSize: 13, marginLeft: 8 }}>
                          <input
                            type="checkbox"
                            checked={form.permission_ids.includes(p.id)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setForm({ ...form, permission_ids: [...form.permission_ids, p.id] })
                              } else {
                                setForm({ ...form, permission_ids: form.permission_ids.filter((id) => id !== p.id) })
                              }
                            }}
                          />
                          {' '}{p.action} - {p.description}
                        </label>
                      ))}
                    </div>
                  ))}
                </div>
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
