const LATEST_NOTIFS = [
  {
    id: 1,
    title: 'Báo cáo tài chính Q4 đã sẵn sàng',
    desc: 'Phòng Tài chính vừa cập nhật tổng kết doanh thu và chi phí vận hành tháng 12.',
    time: '15 phút trước',
  },
  {
    id: 2,
    title: 'Hồ sơ nhân sự mới cần phê duyệt',
    desc: '2 ứng viên mới cho bộ phận Truyền thông & Bản quyền âm nhạc đang chờ xác nhận.',
    time: '2 giờ trước',
  },
  {
    id: 3,
    title: 'Cập nhật tài liệu quy trình nội bộ',
    desc: 'Tài liệu hướng dẫn phân quyền hệ thống VK Ent CMS phiên bản 2.1 đã được tải lên.',
    time: 'Hôm qua',
  },
]

export default function DashboardHome({ setActiveTab }) {
  return (
    <div>
      <div className="welcome-banner">
        <h1>Welcome back!</h1>
        <p>Tổng quan hoạt động hệ thống quản lý tổng VK Ent hôm nay.</p>
      </div>

      {/* 4 khối chính khớp bản vẽ tay */}
      <div className="grid-2">
        <div className="card stat-card" onClick={() => setActiveTab('finance-dashboard')}>
          <div className="stat-card-top">
            <span className="stat-title">Tài chính</span>
            <div className="stat-icon">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="12" y1="1" x2="12" y2="23" />
                <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
              </svg>
            </div>
          </div>
          <div className="stat-value">1.245.000.000 ₫</div>
          <div className="stat-meta">+12.4% so với tháng trước • Bấm để xem chi tiết</div>
        </div>

        <div className="card stat-card" onClick={() => setActiveTab('hr')}>
          <div className="stat-card-top">
            <span className="stat-title">Nhân sự</span>
            <div className="stat-icon">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
            </div>
          </div>
          <div className="stat-value">48 nhân viên</div>
          <div className="stat-meta">45 đang làm việc • 3 thử việc</div>
        </div>

        <div className="card stat-card" onClick={() => setActiveTab('documents')}>
          <div className="stat-card-top">
            <span className="stat-title">Tài liệu</span>
            <div className="stat-icon">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
              </svg>
            </div>
          </div>
          <div className="stat-value">312 tệp</div>
          <div className="stat-meta">Hợp đồng, biểu mẫu & báo cáo nội bộ</div>
        </div>

        <div className="card stat-card" onClick={() => setActiveTab('admin')}>
          <div className="stat-card-top">
            <span className="stat-title">Hệ thống & Phân quyền</span>
            <div className="stat-icon">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              </svg>
            </div>
          </div>
          <div className="stat-value">Hoạt động tốt</div>
          <div className="stat-meta">4 vai trò • Bảo mật 2 lớp đang bật</div>
        </div>
      </div>

      {/* Thông báo mới nhất */}
      <div className="card">
        <div className="section-header">
          <h2 className="section-title">Thông báo mới nhất</h2>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => setActiveTab('notifications')}
          >
            Xem tất cả
          </button>
        </div>

        <div className="notif-list">
          {LATEST_NOTIFS.map((item, idx) => (
            <div key={item.id} className="notif-row">
              <div className="notif-bullet">{idx + 1}</div>
              <div className="notif-body">
                <div className="notif-title">{item.title}</div>
                <div className="notif-desc">{item.desc}</div>
              </div>
              <div className="notif-time">{item.time}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}