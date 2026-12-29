import { useAuth } from '../contexts/AuthContext'

const TAB_TITLES = {
  home: 'Trang chủ',
  finance: 'Tài chính',
  'finance-dashboard': 'Trang chủ Tài chính',
  'finance-budget': 'Dự toán',
  'finance-transactions': 'Thu - chi',
  'finance-balance': 'Số dư đầu kỳ - cuối kỳ',
  'finance-loans': 'Khoản vay',
  'finance-assets': 'Tài sản cố định',
  'finance-categories': 'Danh mục',
  'finance-audit': 'Nhật ký sửa đổi',
  hr: 'Nhân sự',
  notifications: 'Thông báo',
  documents: 'Biểu mẫu',
  profile: 'Thông tin tài khoản',
  security: 'Bảo mật tài khoản',
  admin: 'Quản trị hệ thống & Phân quyền',
  users: 'Quản lý người dùng',
  roles: 'Quản lý vai trò & Phân quyền',
  branches: 'Quản lý phân hệ / phòng ban',
}

export default function Header({
  activeTab,
  searchQuery,
  setSearchQuery,
  theme,
  onToggleTheme,
  onOpenMobileMenu,
  onOpenNotifications,
  onOpenProfile,
}) {
  const { user, logout } = useAuth()

  return (
    <header className="top-header">
      <div className="header-left">
        <button
          type="button"
          className="mobile-menu-btn"
          onClick={onOpenMobileMenu}
          aria-label="Mở menu"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="3" y1="6" x2="21" y2="6" />
            <line x1="3" y1="12" x2="21" y2="12" />
            <line x1="3" y1="18" x2="21" y2="18" />
          </svg>
        </button>
        <div className="header-breadcrumb">
          VK Ent <span>|</span> {TAB_TITLES[activeTab] || 'Trang chủ'}
        </div>
      </div>

      <div className="header-search">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="11" cy="11" r="8" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
        </svg>
        <input
          type="text"
          placeholder="Tìm kiếm..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      <div className="header-actions">
        <button
          type="button"
          className="theme-toggle-btn"
          onClick={onToggleTheme}
          title="Chuyển đổi giao diện"
        >
          <span className="theme-dot" />
          {theme === 'neon' ? 'Xanh đen Neon' : 'Cam - Tím'}
        </button>

        <button
          type="button"
          className="icon-btn"
          onClick={onOpenNotifications}
          aria-label="Thông báo"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
            <path d="M13.73 21a2 2 0 0 1-3.46 0" />
          </svg>
          <span className="dot" />
        </button>

        <div className="avatar-circle" onClick={onOpenProfile} title={user?.full_name || 'Tài khoản cá nhân'}>
          {(user?.full_name || 'AD').slice(0, 2).toUpperCase()}
        </div>

        <button
          type="button"
          className="btn-secondary"
          onClick={logout}
          style={{ padding: '6px 12px', fontSize: 12 }}
        >
          Đăng xuất
        </button>
      </div>
    </header>
  )
}
