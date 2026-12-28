import { useState, useEffect } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { notificationsApi, documentsApi, usersApi, rolesApi, branchesApi } from '../services/api'
import { AttendanceCalendar } from './AttendanceCalendar'

export function NotificationsView() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)

  const load = async () => {
    try {
      const data = await notificationsApi.list()
      setItems(data.data || [])
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const handleMarkRead = async (id) => {
    try {
      await notificationsApi.markAsRead(id)
      load()
    } catch (err) {
      console.error(err)
    }
  }

  if (loading) return <div className="card">Đang tải...</div>

  return (
    <div className="card">
      <div className="section-header">
        <h2 className="section-title">Tất cả thông báo</h2>
        <button type="button" className="btn-secondary" onClick={() => notificationsApi.markAllAsRead().then(load)}>
          Đánh dấu tất cả đã đọc
        </button>
      </div>
      <div className="notif-list">
        {items.map((n, i) => (
          <div key={n.id} className="notif-row" style={{ cursor: 'pointer' }} onClick={() => handleMarkRead(n.id)}>
            <div className="notif-bullet">{i + 1}</div>
            <div className="notif-body">
              <div className="notif-title">{n.title}</div>
              <div className="notif-desc">{n.content || n.desc}</div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4 }}>
              <div className="notif-time">{new Date(n.created_at).toLocaleDateString('vi-VN')}</div>
              {!n.is_read && <span className="badge badge-warning">Chưa đọc</span>}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export function DocumentsView() {
  const [docs, setDocs] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  const load = async () => {
    try {
      const data = await documentsApi.list({ search })
      setDocs(data.data || [])
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [search])

  const handleUpload = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    const formData = new FormData()
    formData.append('file', file)
    formData.append('title', file.name)
    try {
      await documentsApi.upload(formData)
      load()
    } catch (err) {
      alert(err.message)
    }
  }

  const handleDelete = async (id) => {
    if (!confirm('Xóa tài liệu này?')) return
    try {
      await documentsApi.delete(id)
      load()
    } catch (err) {
      alert(err.message)
    }
  }

  if (loading) return <div className="card">Đang tải...</div>

  return (
    <div className="card">
      <div className="section-header">
        <h2 className="section-title">Kho tài liệu nội bộ</h2>
        <div style={{ display: 'flex', gap: 8 }}>
          <input type="text" placeholder="Tìm kiếm..." value={search} onChange={(e) => setSearch(e.target.value)} style={{ padding: '6px 12px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--bg-input)', color: 'var(--text-main)' }} />
          <label className="btn-primary" style={{ cursor: 'pointer' }}>
            + Tải lên
            <input type="file" hidden onChange={handleUpload} />
          </label>
        </div>
      </div>
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Tên tài liệu</th>
              <th>Danh mục</th>
              <th>Dung lượng</th>
              <th>Cập nhật</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {docs.map((d) => (
              <tr key={d.id}>
                <td><strong>{d.title}</strong></td>
                <td><span className="badge badge-success">{d.category || '-'}</span></td>
                <td>{d.file_size ? `${(d.file_size / 1024).toFixed(1)} KB` : '-'}</td>
                <td>{new Date(d.created_at).toLocaleDateString('vi-VN')}</td>
                <td>
                  <button type="button" className="btn-secondary" style={{ padding: '4px 8px', fontSize: 12 }} onClick={() => window.open(documentsApi.download(d.id), '_blank')}>
                    Tải xuống
                  </button>
                  <button type="button" className="btn-secondary" style={{ padding: '4px 8px', fontSize: 12, marginLeft: 4 }} onClick={() => handleDelete(d.id)}>
                    Xóa
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export function ProfileView() {
  const { user, reloadUser } = useAuth()
  const [form, setForm] = useState({
    full_name: user?.full_name || '',
    email: user?.email || '',
    phone: user?.phone || '',
  })
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    if (user) {
      setForm({
        full_name: user.full_name || '',
        email: user.email || '',
        phone: user.phone || '',
      })
    }
  }, [user])

  const handleSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    setMessage('')
    try {
      await usersApi.update(user.id, form)
      await reloadUser()
      setMessage('Lưu thay đổi thành công')
    } catch (err) {
      setMessage(err.message || 'Lưu thất bại')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="profile-layout">
      <div className="profile-attendance">
        <AttendanceCalendar />
      </div>
      <div className="card profile-info" style={{ maxWidth: 640 }}>
        <h2 className="section-title" style={{ marginBottom: 16 }}>Thông tin tài khoản cá nhân</h2>
        <form onSubmit={handleSave}>
          <div className="form-group">
            <label>Họ và tên</label>
            <input value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
          </div>
          <div className="form-group">
            <label>Email công việc</label>
            <input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          <div className="form-group">
            <label>Số điện thoại</label>
            <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </div>
          <div className="form-group">
            <label>Vai trò</label>
            <input defaultValue={user?.is_system ? 'System Admin' : 'User'} disabled />
          </div>
          <button type="submit" className="btn-primary" disabled={saving}>
            {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
          </button>
          {message && (
            <div style={{ marginTop: 12, fontSize: 13, color: message.includes('thành công') ? 'var(--success-text)' : 'var(--danger-text)' }}>
              {message}
            </div>
          )}
        </form>
      </div>
    </div>
  )
}

export function SecurityView() {
  const [form, setForm] = useState({ current_password: '', new_password: '', confirm_password: '' })
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')

  const handleChange = async (e) => {
    e.preventDefault()
    if (form.new_password !== form.confirm_password) {
      setMessage('Mật khẩu mới không khớp')
      return
    }
    setSaving(true)
    setMessage('')
    try {
      await authApi.changePassword(form.current_password, form.new_password)
      setMessage('Đổi mật khẩu thành công')
      setForm({ current_password: '', new_password: '', confirm_password: '' })
    } catch (err) {
      setMessage(err.message || 'Đổi mật khẩu thất bại')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="card" style={{ maxWidth: 640 }}>
      <h2 className="section-title" style={{ marginBottom: 16 }}>Bảo mật tài khoản</h2>
      <form onSubmit={handleChange}>
        <div className="form-group">
          <label>Mật khẩu hiện tại</label>
          <input type="password" value={form.current_password} onChange={(e) => setForm({ ...form, current_password: e.target.value })} placeholder="••••••••" />
        </div>
        <div className="form-group">
          <label>Mật khẩu mới</label>
          <input type="password" value={form.new_password} onChange={(e) => setForm({ ...form, new_password: e.target.value })} placeholder="Nhập mật khẩu mới" />
        </div>
        <div className="form-group">
          <label>Xác nhận mật khẩu mới</label>
          <input type="password" value={form.confirm_password} onChange={(e) => setForm({ ...form, confirm_password: e.target.value })} placeholder="Nhập lại mật khẩu mới" />
        </div>
        <button type="submit" className="btn-primary" disabled={saving}>
          {saving ? 'Đang cập nhật...' : 'Cập nhật mật khẩu'}
        </button>
        {message && (
          <div style={{ marginTop: 12, fontSize: 13, color: message.includes('thành công') ? 'var(--success-text)' : 'var(--danger-text)' }}>
            {message}
          </div>
        )}
      </form>
    </div>
  )
}

export function AdminPermissionsView() {
  const [users, setUsers] = useState([])
  const [roles, setRoles] = useState([])
  const [branches, setBranches] = useState([])
  const [loading, setLoading] = useState(true)

  const load = async () => {
    try {
      const [u, r, b] = await Promise.all([
        usersApi.list(),
        rolesApi.list(),
        branchesApi.list(),
      ])
      setUsers(u.data || [])
      setRoles(r.data || [])
      setBranches(b.data || [])
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  if (loading) return <div className="card">Đang tải...</div>

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="card">
        <div className="section-header">
          <h2 className="section-title">Quản trị hệ thống & Phân quyền</h2>
        </div>
        <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>
          Quản lý người dùng, vai trò, phân quyền theo phân hệ. Tài khoản hệ thống (Super Admin / IT Admin) không thể chỉnh sửa hay xóa.
        </p>
      </div>

      <div className="card">
        <div className="section-header">
          <h2 className="section-title">Danh sách người dùng ({users.length})</h2>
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
                <th>Trạng thái</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td><strong>{u.username}</strong></td>
                  <td>{u.full_name}</td>
                  <td>{u.email}</td>
                  <td>{u.roles?.join(', ') || '-'}</td>
                  <td>{u.branches?.join(', ') || '-'}</td>
                  <td>
                    <span className={`badge ${u.is_active ? 'badge-success' : 'badge-danger'}`}>
                      {u.is_active ? 'Hoạt động' : 'Tạm ngừng'}
                    </span>
                    {u.is_locked && <span className="badge badge-warning" style={{ marginLeft: 4 }}>Khóa</span>}
                    {u.is_system && <span className="badge badge-warning" style={{ marginLeft: 4 }}>System</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <div className="section-header">
          <h2 className="section-title">Danh sách vai trò ({roles.length})</h2>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Vai trò</th>
                <th>Tên hiển thị</th>
                <th>Cấp bậc</th>
                <th>Số người dùng</th>
                <th>Trạng thái</th>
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
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <div className="section-header">
          <h2 className="section-title">Phân hệ ({branches.length})</h2>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Mã</th>
                <th>Tên phân hệ</th>
                <th>Loại</th>
                <th>Trạng thái</th>
              </tr>
            </thead>
            <tbody>
              {branches.map((b) => (
                <tr key={b.id}>
                  <td><strong>{b.code}</strong></td>
                  <td>{b.name}</td>
                  <td>{b.type}</td>
                  <td>
                    <span className={`badge ${b.is_active ? 'badge-success' : 'badge-danger'}`}>
                      {b.is_active ? 'Hoạt động' : 'Tạm ngừng'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
