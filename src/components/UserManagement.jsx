import { useState, useEffect } from 'react'
import { usersApi, rolesApi, branchesApi, staffApi, modulePermissionApi } from '../services/api'

const PERM_LABELS = { none: 'Không', view: 'Xem', edit: 'Sửa' }
const PERM_COLORS = { none: 'var(--text-muted)', view: 'var(--accent-2)', edit: 'var(--accent-1)' }

export default function UserManagement() {
  const [users, setUsers] = useState([])
  const [roles, setRoles] = useState([])
  const [branches, setBranches] = useState([])
  const [staffList, setStaffList] = useState([])
  const [permMatrix, setPermMatrix] = useState({ users: [], branches: [] })
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [showPermModal, setShowPermModal] = useState(false)
  const [editing, setEditing] = useState(null)
  const [permUser, setPermUser] = useState(null)
  const [form, setForm] = useState({
    username: '',
    email: '',
    password: '',
    full_name: '',
    phone: '',
    role_ids: [],
    branch_ids: [],
    staff_id: null,
  })
  const [permForm, setPermForm] = useState({})
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')

  const load = async () => {
    try {
      const [u, r, b, s, m] = await Promise.all([
        usersApi.list(),
        rolesApi.list(),
        branchesApi.list(),
        staffApi.list(),
        modulePermissionApi.matrix(),
      ])
      setUsers(u.data || [])
      setRoles(r.data || [])
      setBranches(b.data || [])
      setStaffList((s.data || []).filter((st) => !st.user_id))
      setPermMatrix(m.data || { users: [], branches: [] })
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const getUserPerm = (userId, branchId) => {
    const row = permMatrix.users.find((u) => u.id === userId)
    if (!row) return 'none'
    const p = row.module_permissions.find((mp) => mp.branch_id === branchId)
    return p ? p.permission_level : 'none'
  }

  const handleStaffChange = (e) => {
    const staffId = parseInt(e.target.value, 10)
    if (!staffId) {
      setForm({ ...form, staff_id: null, full_name: '', email: '', phone: '' })
      return
    }
    const st = staffList.find((x) => x.id === staffId)
    if (st) {
      setForm({
        ...form,
        staff_id: staffId,
        full_name: st.full_name || '',
        email: st.email || '',
        phone: st.phone || '',
      })
    }
  }

  const openCreate = () => {
    setEditing(null)
    setForm({ username: '', email: '', password: '', full_name: '', phone: '', role_ids: [], branch_ids: [], staff_id: null })
    setShowModal(true)
  }

  const openEdit = (u) => {
    setEditing(u)
    setForm({
      username: u.username,
      email: u.email,
      password: '',
      full_name: u.full_name,
      phone: u.phone || '',
      role_ids: [],
      branch_ids: [],
      staff_id: null,
    })
    setShowModal(true)
  }

  const openPermModal = (u) => {
    setPermUser(u)
    const perms = {}
    permMatrix.branches.forEach((b) => {
      perms[b.id] = getUserPerm(u.id, b.id)
    })
    setPermForm(perms)
    setShowPermModal(true)
  }

  const handleSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    setMessage('')
    try {
      const payload = {
        username: form.username,
        email: form.email,
        password: form.password,
        full_name: form.full_name,
        phone: form.phone,
        role_ids: form.role_ids,
        branch_ids: form.branch_ids,
      }
      if (editing) {
        await usersApi.update(editing.id, {
          email: form.email,
          full_name: form.full_name,
          phone: form.phone,
        })
      } else {
        await usersApi.create(payload)
        if (form.staff_id) {
          await staffApi.linkUser(form.staff_id, null)
        }
      }
      setShowModal(false)
      load()
    } catch (err) {
      setMessage(err.message || 'Lưu thất bại')
    } finally {
      setSaving(false)
    }
  }

  const handleSavePerms = async () => {
    if (!permUser) return
    setSaving(true)
    try {
      for (const [branchId, level] of Object.entries(permForm)) {
        await modulePermissionApi.set(permUser.id, parseInt(branchId, 10), level)
      }
      setShowPermModal(false)
      load()
    } catch (err) {
      alert(err.message || 'Cập nhật quyền thất bại')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id) => {
    if (!confirm('Xóa tài khoản này?')) return
    try {
      await usersApi.delete(id)
      load()
    } catch (err) {
      alert(err.message)
    }
  }

  const handleLock = async (id) => {
    try { await usersApi.lock(id); load() } catch (err) { alert(err.message) }
  }

  const handleUnlock = async (id) => {
    try { await usersApi.unlock(id); load() } catch (err) { alert(err.message) }
  }

  const handleSuspend = async (id) => {
    try { await usersApi.suspend(id); load() } catch (err) { alert(err.message) }
  }

  const handleReactivate = async (id) => {
    try { await usersApi.reactivate(id); load() } catch (err) { alert(err.message) }
  }

  if (loading) return <div className="card">Đang tải...</div>

  return (
    <div className="card">
      <div className="section-header">
        <h2 className="section-title">Quản lý người dùng ({users.length})</h2>
        <button type="button" className="btn-primary" onClick={openCreate}>+ Thêm người dùng</button>
      </div>

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Tên đăng nhập</th>
              <th>Họ tên</th>
              <th>Email</th>
              <th>Vai trò</th>
              <th>Phân hệ</th>
              <th>Quyền phân hệ</th>
              <th>Trạng thái</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => {
              const isSystem = u.is_system === true || u.is_immutable === true
              const userPerms = permMatrix.users.find((x) => x.id === u.id)
              const permSummary = userPerms
                ? userPerms.module_permissions
                    .filter((mp) => mp.permission_level !== 'none')
                    .map((mp) => `${mp.branch_code}: ${PERM_LABELS[mp.permission_level]}`)
                    .join(', ')
                : '-'
              return (
                <tr key={u.id}>
                  <td>
                    <strong>{u.username}</strong>{isSystem && <span className="badge badge-warning" style={{ marginLeft: 4 }}>System</span>}
                  </td>
                  <td>{u.full_name}</td>
                  <td>{u.email}</td>
                  <td>{u.roles?.join(', ') || '-'}</td>
                  <td>{u.branches?.join(', ') || '-'}</td>
                  <td>
                    <span
                      style={{
                        fontSize: 12,
                        color: isSystem ? 'var(--accent-1)' : 'var(--text-main)',
                        fontWeight: isSystem ? '700' : '500',
                      }}
                    >
                      {isSystem ? 'Toàn quyền' : permSummary}
                    </span>
                  </td>
                  <td>
                    <span className={`badge ${u.is_active ? 'badge-success' : 'badge-danger'}`}>
                      {u.is_active ? 'Hoạt động' : 'Tạm ngừng'}
                    </span>
                    {u.is_locked && <span className="badge badge-warning" style={{ marginLeft: 4 }}>Khóa</span>}
                  </td>
                  <td>
                    {!isSystem && (
                      <>
                        <button type="button" className="btn-secondary" style={{ padding: '4px 8px', fontSize: 12 }} onClick={() => openEdit(u)}>Sửa</button>
                        <button type="button" className="btn-secondary" style={{ padding: '4px 8px', fontSize: 12, marginLeft: 4 }} onClick={() => openPermModal(u)}>Phân quyền</button>
                        {u.is_locked ? (
                          <button type="button" className="btn-secondary" style={{ padding: '4px 8px', fontSize: 12, marginLeft: 4 }} onClick={() => handleUnlock(u.id)}>Mở khóa</button>
                        ) : (
                          <button type="button" className="btn-secondary" style={{ padding: '4px 8px', fontSize: 12, marginLeft: 4 }} onClick={() => handleLock(u.id)}>Khóa</button>
                        )}
                        {u.is_active ? (
                          <button type="button" className="btn-secondary" style={{ padding: '4px 8px', fontSize: 12, marginLeft: 4 }} onClick={() => handleSuspend(u.id)}>Tạm ngừng</button>
                        ) : (
                          <button type="button" className="btn-secondary" style={{ padding: '4px 8px', fontSize: 12, marginLeft: 4 }} onClick={() => handleReactivate(u.id)}>Khôi phục</button>
                        )}
                        {u.is_deletable && (
                          <button type="button" className="btn-secondary" style={{ padding: '4px 8px', fontSize: 12, marginLeft: 4, color: 'var(--danger-text)' }} onClick={() => handleDelete(u.id)}>Xóa</button>
                        )}
                      </>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 560 }}>
            <h3 style={{ marginTop: 0 }}>{editing ? 'Sửa người dùng' : 'Thêm người dùng mới'}</h3>
            <form onSubmit={handleSave}>
              {!editing && (
                <>
                  <div className="form-group">
                    <label>Chọn nhân sự (tùy chọn)</label>
                    <select value={form.staff_id || ''} onChange={handleStaffChange}>
                      <option value="">-- Không chọn --</option>
                      {staffList.map((st) => (
                        <option key={st.id} value={st.id}>{st.full_name} ({st.dept || 'Không có phòng ban'})</option>
                      ))}
                    </select>
                    {form.staff_id && (
                      <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
                        Đã chọn nhân sự: {staffList.find((x) => x.id === form.staff_id)?.full_name}
                      </div>
                    )}
                  </div>
                  <div className="form-group">
                    <label>Tên đăng nhập</label>
                    <input required value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label>Mật khẩu</label>
                    <input type="password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
                  </div>
                </>
              )}
              <div className="form-group">
                <label>Họ và tên</label>
                <input required value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Email</label>
                <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Số điện thoại</label>
                <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </div>
              {!editing && (
                <>
                  <div className="form-group">
                    <label>Vai trò</label>
                    <select multiple value={form.role_ids} onChange={(e) => setForm({ ...form, role_ids: Array.from(e.target.selectedOptions, (o) => parseInt(o.value)) })} style={{ height: 80 }}>
                      {roles.map((r) => <option key={r.id} value={r.id}>{r.display_name}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Phân hệ</label>
                    <select multiple value={form.branch_ids} onChange={(e) => setForm({ ...form, branch_ids: Array.from(e.target.selectedOptions, (o) => parseInt(o.value)) })} style={{ height: 80 }}>
                      {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                    </select>
                  </div>
                </>
              )}
              <div className="form-actions">
                <button type="button" className="btn-secondary" onClick={() => setShowModal(false)}>Hủy</button>
                <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Đang lưu...' : 'Lưu'}</button>
              </div>
              {message && <div style={{ marginTop: 8, color: 'var(--danger-text)', fontSize: 13 }}>{message}</div>}
            </form>
          </div>
        </div>
      )}

      {showPermModal && permUser && (
        <div className="modal-overlay" onClick={() => setShowPermModal(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 640, maxHeight: '85vh', overflow: 'auto' }}>
            <h3 style={{ marginTop: 0 }}>Phân quyền phân hệ - {permUser.full_name}</h3>
            <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 16 }}>
              {permUser.is_system || permUser.is_immutable ? 'Tài khoản hệ thống có toàn quyền, không thể thay đổi.' : 'Chọn cấp quyền cho từng phân hệ: Sửa (thêm/xóa/sửa), Xem (chỉ xem), Không.'}
            </p>
            <form onSubmit={(e) => { e.preventDefault(); handleSavePerms() }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, maxHeight: '60vh', overflow: 'auto' }}>
                {permMatrix.branches.map((b) => {
                  const isSystem = permUser.is_system === true || permUser.is_immutable === true
                  const current = getUserPerm(permUser.id, b.id)
                  return (
                    <div key={b.id} className="form-group" style={{ marginBottom: 12 }}>
                      <label style={{ display: 'block', fontWeight: 600, marginBottom: 4 }}>
                        {b.name} ({b.code})
                      </label>
                      <select
                        value={isSystem ? 'edit' : permForm[b.id] || 'none'}
                        disabled={isSystem}
                        onChange={(e) => setPermForm({ ...permForm, [b.id]: e.target.value })}
                        style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--bg-input)', color: 'var(--text-main)' }}
                      >
                        <option value="none">Không</option>
                        <option value="view">Xem (chỉ xem)</option>
                        <option value="edit">Sửa (thêm/xóa/sửa)</option>
                      </select>
                      {isSystem && (
                        <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>Hệ thống - Toàn quyền</div>
                      )}
                    </div>
                  )
                })}
              </div>
              <div className="form-actions" style={{ marginTop: 16 }}>
                <button type="button" className="btn-secondary" onClick={() => setShowPermModal(false)}>Hủy</button>
                <button type="submit" className="btn-primary" disabled={saving || (permUser.is_system || permUser.is_immutable)}>
                  {saving ? 'Đang lưu...' : 'Lưu phân quyền'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
