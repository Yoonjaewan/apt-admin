import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabaseClient'

function UnauthorizedPage() {
  const navigate = useNavigate()

  async function handleLogout() {
    if (supabase) {
      await supabase.auth.signOut()
    }

    navigate('/login', { replace: true })
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-title">
          <div className="login-logo">APT</div>
          <h1>접근 권한 없음</h1>
          <p>관리자 권한이 없거나 승인되지 않은 계정입니다.</p>
        </div>

        <div className="notice-box">
          <p>
            이 계정은 관리자 프로그램에 접근할 수 없습니다.
            관리사무소 또는 시스템 관리자에게 권한 승인을 요청하세요.
          </p>
        </div>

        <button className="login-button" onClick={handleLogout}>
          로그아웃
        </button>
      </div>
    </div>
  )
}

export default UnauthorizedPage