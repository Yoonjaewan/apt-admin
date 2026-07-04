import { useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabaseClient'

function Header() {
  const navigate = useNavigate()

  async function handleLogout() {
    if (supabase) {
      await supabase.auth.signOut()
    }

    navigate('/login', { replace: true })
  }

  return (
    <header className="header">
      <div>
        <h1>아파트 민원·의결사항 관리 시스템</h1>
        <p>PC 관리자 프로그램 1차 개발 화면</p>
      </div>

      <div className="header-user">
        <span>관리자</span>
        <button className="logout-button" onClick={handleLogout}>
          로그아웃
        </button>
      </div>
    </header>
  )
}

export default Header