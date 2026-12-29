import { useState, useEffect } from 'react'
import { usersApi, rolesApi, branchesApi, staffApi, financeModulePermissionApi } from '../services/api'

const PERM_LABELS = { none: 'Không', view: 'Xem', edit: 'Sửa' }
const PERM_COLORS = { none: 'var(--text-muted)', view: 'var(--accent-2)', edit: 'var(--accent-1)' }

const MODULE_GROUPS = {
  PH1: { label: 'PH1 - Tài chính', modules: [
    { key: 'budget', label: 'Dự toán' },
    { key: 'transaction', label: 'Thu – Chi' },
    { key: 'balance', label: 'Số dư đầu kỳ – cuối kỳ' },
    { key: 'loan', label: 'Khoản vay' },
    { key: 'asset', label: 'Tài sản cố định' },
    { key: 'category', label: 'Danh mục' },
    { key: 'audit', label: 'Nhật ký sửa đổi' },
  ] },
  PH2: { label: 'PH2 - Nhân sự', modules: [
    { key: 'hr_staff', label: 'Nhân sự' },
    { key: 'hr_contract', label: 'Hợp đồng lao động' },
    { key: 'hr_attendance', label: 'Chấm công' },
    { key: 'hr_leave', label: 'Nghỉ phép' },
    { key: 'hr_asset', label: 'Tài sản nhân sự' },
    { key: 'hr_document', label: 'Hồ sơ nhân sự' },
  ] },
  PH3: { label: 'PH3 - Vận hành / Nhân viên', modules: [
    { key: 'ops_inventory', label: 'Kho hàng' },
    { key: 'ops_warehouse', label: 'Kho bãi' },
    { key: 'ops_report', label: 'Báo cáo vận hành' },
    { key: 'ops_dashboard', label: 'Bảng điều khiển' },
  ] },
}

export default function UserManagement() {
  const [users, setUsers] = useState([])
  const [roles, setRoles] = useState([])
  const [branches, setBranches] = useState([])
  const [staffList, setStaffList] = useState([])
  const [permMatrix, setPermMatrix] = useState({ users: [], modules: [] })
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
      const [u, r, b, s] = await Promise.all([
        usersApi.list(),
        rolesApi.list(),
        branchesApi.list(),
        staffApi.list(),
      ])
      setUsers(u.data || [])
      setRoles(r.data || [])
      setBranches(b.data || [])
      setStaffList((s.data || []).filter((st) => !st.user_id))
      try {
        const m = await financeModulePermissionApi.matrix()
        setPermMatrix(m.data || { users: [], moduleGroups: {} })
      } catch (err) {
        console.error(err)
        setPermMatrix({ users: [], moduleGroups: {} })
      }
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const getUserPerm = (userId, moduleKey) => {
    const row = permMatrix.users.find((u) => u.id === userId)
    if (!row) return 'none'
    const p = row.user_module_permissions.find((mp) => mp.module_key === moduleKey)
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
    const perms = { __level__: 'none' }
    Object.values(MODULE_GROUPS).forEach((g) => {
      g.modules.forEach((m) => {
        perms[m.key] = getUserPerm(u.id, m.key)
      })
    })
    // Đề xuất cấp quyền lớn nếu tất cả module trong nhóm đều gleiche cấp
    Object.entries(MODULE_GROUPS).forEach(([level, g]) => {
      const levels = new Set(g.modules.map((m) => perms[m.key]))
      if (levels.size === 1 && levels.has('edit')) perms.__level__ = level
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
      const entries = Object.entries(permForm).filter(([k]) => k !== '__level__')
      for (const [moduleKey, level] of entries) {
        await financeModulePermissionApi.set(permUser.id, moduleKey, level)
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
                ? userPerms.user_module_permissions
                    .filter((mp) => mp.permission_level !== 'none')
                    .map((mp) => `${mp.module_key}: ${PERM_LABELS[mp.permission_level]}`)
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
            <h3 style={{ marginTop: 0 }}>Phân quyền chức năng tài chính - {permUser.full_name}</h3>
            <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 16 }}>
              {permUser.is_system || permUser.is_immutable ? 'Tài khoản hệ thống có toàn quyền, không thể thay đổi.' : 'Chọn cấp quyền cho từng chức năng: Sửa (thêm/xóa/sửa), Duyệt/Từ chối, Xem (chỉ xem), Không.'}
            </p>
            <form onSubmit={(e) => { e.preventDefault(); handleSavePerms() }}>
              <div style={{ marginBottom: 12 }}>
                <label style={{ display: 'block', fontWeight: 600, marginBottom: 4 }}>Chọn cấp quyền lớn</label>
                <select
                  value={permForm.__level__ || 'none'}
                  onChange={(e) => {
                    const v = e.target.value
                    const next = { __level__: v }
                    if (v && MODULE_GROUPS[v]) {
                      MODULE_GROUPS[v].modules.forEach((m) => {
                        next[m.key] = permForm[m.key] || 'none'
                      })
                    }
                    setPermForm(next)
                  }}
                  style={{ padding: '4px 8px', borderRadius: 6, border: '1px solid var(--border)', background: 'var(--bg-input)', color: 'var(--text-main)' }}
                >
                  <option value="none">-- Chọn cấp quyền lớn --</option>
                  <option value="PH1">PH1 - Tài chính</option>
                  <option value="PH2">PH2 - Nhân sự</option>
                  <option value="PH3">PH3 - Vận hành / Nhân viên</option>
                </select>
              </div>
              {permForm.__level__ && MODULE_GROUPS[permForm.__level__] && (
                <div style={{ marginBottom: 16 }}>
                  <h4 style={{ margin: '0 0 8px', fontSize: 14 }}>Quyền theo chức năng - {MODULE_GROUPS[permForm.__level__].label}</h4>
                  <div className="table-wrap">
                    <table className="data-table" style={{ fontSize: 12 }}>
                      <thead>
                        <tr><th>Chức năng</th><th style={{ width: 140 }}>Quyền</th></tr>
                      </thead>
                      <tbody>
                        {MODULE_GROUPS[permForm.__level__].modules.map((m) => {
                          const cur = permForm[m.key] || 'none'
                          return (
                            <tr key={m.key}>
                              <td>{m.label}</td>
                              <td>
                                <select
                                  value={cur}
                                  onChange={(e) => setPermForm({ ...permForm, [m.key]: e.target.value })}
                                  style={{ padding: '4px 8px', borderRadius: 6, border: '1px solid var(--border)', background: 'var(--bg-input)', color: 'var(--text-main)' }}
                                >
                                  <option value="none">Không</option>
                                  <option value="view">Xem</option>
                                  <option value="edit">Sửa (thêm/xóa/sửa)</option>
                                  <option value="approve">Duyệt/Từ chối</option>
                                </select>
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
              {!permForm.__level__ && (
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 16 }}>
                  Vui lòng chọn cấp quyền lớn để xem và cấu hình quyền theo chức năng.
                </div>
              )}
              <div className="form-actions" style={{ marginTop: 16 }}>
                <button type="button" className="btn-secondary" onClick={() => setShowPermModal(false)}>Hủy</button>
                <button type="submit" className="btn-primary" disabled={saving || (permUser.is_system || permUser.is_immutable) || !permForm.__level__}>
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
