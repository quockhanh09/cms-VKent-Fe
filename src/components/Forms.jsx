import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { formsApi } from '../services/api'

const FILE_TYPE_LABEL = { pdf: 'PDF', word: 'Word', excel: 'Excel', other: 'Khác' }
const STATUS_LABEL = { active: 'Đang sử dụng', inactive: 'Ngừng sử dụng' }
const STATUS_BADGE = { active: 'badge-success', inactive: 'badge-warning' }
const GROUP_LABEL = { 'Tài chính': 'Tài chính', 'Nhân sự': 'Nhân sự', 'Hành chính': 'Hành chính' }

const emptyForm = () => ({
  code: '',
  name: '',
  group_name: '',
  description: '',
  version: '1.0',
  status: 'active',
  file: null,
  uploader_name: '',
  updated_at: null,
})

export default function Forms() {
  const { user } = useAuth()
  const [forms, setForms] = useState([])
  const [groups, setGroups] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [groupFilter, setGroupFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [openForm, setOpenForm] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [res, gRes] = await Promise.all([
        formsApi.list({ search, group_name: groupFilter || undefined, status: statusFilter || undefined }),
        formsApi.groups(),
      ])
      setForms(res.data || [])
      setGroups(gRes.data || [])
    } catch (e) {
      setError(e.message || 'Không tải được danh sách biểu mẫu')
    } finally {
      setLoading(false)
    }
  }, [search, groupFilter, statusFilter])

  useEffect(() => { load() }, [load])

  const openCreate = () => {
    setEditing(null)
    setForm(emptyForm())
    setMessage('')
    setOpenForm(true)
  }

  const openEdit = (item) => {
    setEditing(item)
    setForm({
      code: item.code,
      name: item.name,
      group_name: item.group_name,
      description: item.description || '',
      version: item.version || '1.0',
      status: item.status || 'active',
      file: null,
      uploader_name: item.uploader_name || '-',
      updated_at: item.updated_at || item.created_at,
    })
    setMessage('')
    setOpenForm(true)
  }

  const toggleStatus = async (item) => {
    const target = item.status === 'active' ? 'inactive' : 'active'
    if (!confirm(`Bạn có muốn ${target === 'active' ? 'kích hoạt' : 'ngừng sử dụng'} biểu mẫu "${item.name}"?`)) return
    try {
      await formsApi.update(item.id, { status: target })
      load()
    } catch (e) { alert(e.message || 'Thay đổi trạng thái thất bại') }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setMessage('')
    if (!form.code.trim() || !form.name.trim() || !form.group_name.trim()) {
      setMessage('Vui lòng nhập mã, tên và nhóm biểu mẫu')
      return
    }
    setSaving(true)
    try {
      const fd = new FormData()
      fd.append('code', form.code.trim())
      fd.append('name', form.name.trim())
      fd.append('group_name', form.group_name.trim())
      fd.append('description', form.description || '')
      fd.append('version', form.version || '1.0')
      fd.append('status', form.status)
      if (form.file) fd.append('file', form.file)
      if (editing) await formsApi.update(editing.id, { code: form.code.trim(), name: form.name.trim(), group_name: form.group_name.trim(), description: form.description || '', version: form.version || '1.0', status: form.status })
      else await formsApi.upload(fd)
      setOpenForm(false)
      setEditing(null)
      setForm(emptyForm())
      load()
    } catch (err) {
      setMessage(err.message || 'Lưu thất bại')
    } finally {
      setSaving(false)
    }
  }

  const handleFileChange = (e) => {
    if (e.target.files[0]) setForm({ ...form, file: e.target.files[0] })
  }

  const handleDelete = async (item) => {
    if (!confirm(`Xóa biểu mẫu "${item.name}"?`)) return
    try {
      await formsApi.delete(item.id)
      load()
    } catch (e) { alert(e.message || 'Xóa thất bại') }
  }

  if (loading) return <div className="card">Đang tải...</div>

  const filtered = forms

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="card">
        <div className="section-header">
          <div>
            <h2 className="section-title">Biểu mẫu</h2>
            <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: '4px 0 0' }}>
              Quản lý biểu mẫu, đơn xin (nghỉ phép, nghỉ việc...), phiếu thông tin, hợp đồng lao động và các file mẫu liên quan.
            </p>
          </div>
          <button type="button" className="btn-primary" onClick={openCreate}>+ Thêm biểu mẫu mới</button>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
          <input
            type="text"
            placeholder="Tìm kiếm mã/tên/mô tả..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ padding: '6px 12px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--bg-input)', color: 'var(--text-main)' }}
          />
          <select value={groupFilter} onChange={(e) => setGroupFilter(e.target.value)} style={{ padding: '6px 10px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--bg-input)', color: 'var(--text-main)' }}>
            <option value="">Tất cả nhóm</option>
            {groups.map((g) => <option key={g} value={g}>{g}</option>)}
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={{ padding: '6px 10px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--bg-input)', color: 'var(--text-main)' }}>
            <option value="">Tất cả trạng thái</option>
            <option value="active">Đang sử dụng</option>
            <option value="inactive">Ngừng sử dụng</option>
          </select>
        </div>

        {error && <div style={{ color: 'var(--danger-text)', fontSize: 13, marginTop: 8 }}>{error}</div>}

        <div className="table-wrap" style={{ marginTop: 12 }}>
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: 110 }}>Mã biểu mẫu</th>
                <th>Tên biểu mẫu</th>
                <th style={{ width: 130 }}>Nhóm biểu mẫu</th>
                <th>Mô tả / mục đích</th>
                <th style={{ width: 100 }}>File mẫu</th>
                <th style={{ width: 80 }}>Phiên bản</th>
                <th style={{ width: 130 }}>Người tải lên</th>
                <th style={{ width: 130 }}>Ngày cập nhật</th>
                <th style={{ width: 120 }}>Trạng thái</th>
                <th style={{ width: 170 }}>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((f) => (
                <tr key={f.id}>
                  <td><strong>{f.code}</strong></td>
                  <td>{f.name}</td>
                  <td><span className="badge badge-success">{f.group_name || '-'}</span></td>
                  <td style={{ fontSize: 12, color: 'var(--text-muted)', maxWidth: 260, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{f.description || '-'}</td>
                  <td>
                    {f.file_name} ({FILE_TYPE_LABEL[f.file_type] || f.file_type || '-'})
                  </td>
                  <td>{f.version}</td>
                  <td>{f.uploader_name || '-'}</td>
                  <td>{new Date(f.updated_at || f.created_at).toLocaleDateString('vi-VN')}</td>
                  <td>
                    <span className={`badge ${STATUS_BADGE[f.status] || 'badge-success'}`}>{STATUS_LABEL[f.status] || f.status}</span>
                  </td>
                  <td>
                    <button type="button" className="btn-secondary" style={{ padding: '4px 8px', fontSize: 11 }} onClick={() => window.open(formsApi.download(f.id), '_blank')}>Tải xuống</button>
                    <button type="button" className="btn-secondary" style={{ padding: '4px 8px', fontSize: 11, marginLeft: 4 }} onClick={() => openEdit(f)}>Chỉnh sửa</button>
                    <button type="button" className="btn-secondary" style={{ padding: '4px 8px', fontSize: 11, marginLeft: 4 }} onClick={() => toggleStatus(f)}>
                      {f.status === 'active' ? 'Ngừng sử dụng' : 'Kích hoạt'}
                    </button>
                    <button type="button" className="btn-secondary" style={{ padding: '4px 8px', fontSize: 11, marginLeft: 4, color: 'var(--danger-text)' }} onClick={() => handleDelete(f)}>Xóa</button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan="10" style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 16 }}>Chưa có biểu mẫu nào</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {openForm && (
        <div className="modal-overlay" onClick={() => { if (!saving) setOpenForm(false) }}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 700, width: '95%' }}>
            <div className="section-header" style={{ marginBottom: 12 }}>
              <h2 className="section-title" style={{ margin: 0 }}>{editing ? 'Chỉnh sửa biểu mẫu' : 'Thêm biểu mẫu mới'}</h2>
            </div>
            <form onSubmit={handleSubmit}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
                <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                  <label>Tên biểu mẫu *</label>
                  <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>Tên văn bản hoặc file mẫu</p>
                  <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Nhóm biểu mẫu *</label>
                  <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>Tài chính, nhân sự, hành chính...</p>
                  <select required value={form.group_name} onChange={(e) => setForm({ ...form, group_name: e.target.value })}>
                    <option value="">-- Chọn nhóm --</option>
                    <option value="Tài chính">Tài chính</option>
                    <option value="Nhân sự">Nhân sự</option>
                    <option value="Hành chính">Hành chính</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Mã biểu mẫu *</label>
                  <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>Mã định danh riêng</p>
                  <input required value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} disabled={!!editing} />
                  {editing && <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>Mã không thể thay đổi sau khi tạo</div>}
                </div>
                <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                  <label>Mô tả</label>
                  <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>Mục đích và trường hợp sử dụng</p>
                  <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2} />
                </div>
                <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                  <label>File biểu mẫu *</label>
                  <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>Tải lên Word, Excel, PDF</p>
                  <input type="file" accept=".pdf,.docx,.doc,.xlsx,.xls" onChange={handleFileChange} />
                  {form.file && <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>{form.file.name}</div>}
                  {!editing && !form.file && <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>Bắt buộc tải lên file mẫu</div>}
                </div>
                <div className="form-group">
                  <label>Phiên bản</label>
                  <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>Phiên bản hiện tại của biểu mẫu</p>
                  <input value={form.version} onChange={(e) => setForm({ ...form, version: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Người tải lên</label>
                  <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>Người đăng tải biểu mẫu</p>
                  <input readOnly value={editing ? (form.uploader_name || '-') : (user?.full_name || '-')} />
                </div>
                <div className="form-group">
                  <label>Ngày cập nhật</label>
                  <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>Ngày cập nhật gần nhất</p>
                  <input readOnly value={editing ? (form.updated_at ? new Date(form.updated_at).toLocaleDateString('vi-VN') : '-') : new Date().toLocaleDateString('vi-VN')} />
                </div>
                <div className="form-group" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <input type="checkbox" checked={form.status !== 'inactive'} onChange={(e) => setForm({ ...form, status: e.target.checked ? 'active' : 'inactive' })} />
                  <span>Đang sử dụng</span>
                  <p style={{ fontSize: 11, color: 'var(--text-muted)', marginLeft: 6, marginTop: 2 }}>Đang sử dụng / Ngừng sử dụng</p>
                </div>
              </div>

              {message && <div style={{ marginTop: 10, fontSize: 13, color: 'var(--danger-text)' }}>{message}</div>}

              <div className="form-actions" style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 14 }}>
                <button type="button" className="btn-secondary" onClick={() => setOpenForm(false)} disabled={saving}>Hủy</button>
                <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Đang lưu...' : 'Lưu'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
