import { NavLink } from 'react-router-dom'

const menuItems = [
  { path: '/dashboard', label: '대시보드' },
  { path: '/complaints', label: '민원 관리' },
  { path: '/meetings', label: '회의 관리' },
  { path: '/decisions', label: '의결사항 관리' },
]

function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="sidebar-title">
        <div className="sidebar-logo">APT</div>
        <div>
          <strong>아파트 관리</strong>
          <span>관리자 프로그램</span>
        </div>
      </div>

      <nav className="sidebar-nav">
        {menuItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              isActive ? 'nav-link active' : 'nav-link'
            }
          >
            {item.label}
          </NavLink>
        ))}
      </nav>
    </aside>
  )
}

export default Sidebar