import type { FormEvent } from 'react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase, supabaseConfigError } from '../lib/supabaseClient'

function LoginPage() {
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [checkingSession, setCheckingSession] = useState(true)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  useEffect(() => {
    async function checkSession() {
      if (supabaseConfigError || !supabase) {
        setCheckingSession(false)
        return
      }

      const { data } = await supabase.auth.getSession()

      if (data.session) {
        navigate('/dashboard', { replace: true })
        return
      }

      setCheckingSession(false)
    }

    checkSession()
  }, [navigate])

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (supabaseConfigError || !supabase) {
      setErrorMessage('Supabase 연결 설정을 확인하세요.')
      return
    }

    if (!email.trim()) {
      setErrorMessage('이메일을 입력하세요.')
      return
    }

    if (!password.trim()) {
      setErrorMessage('비밀번호를 입력하세요.')
      return
    }

    try {
      setLoading(true)
      setErrorMessage(null)

      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      })

      if (error) {
        throw error
      }

      navigate('/dashboard', { replace: true })
    } catch (error) {
      console.error(error)
      setErrorMessage('로그인에 실패했습니다. 이메일과 비밀번호를 확인하세요.')
    } finally {
      setLoading(false)
    }
  }

  if (checkingSession) {
    return (
      <div className="login-page">
        <div className="login-card">
          <p>로그인 상태를 확인하는 중입니다.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-title">
          <div className="login-logo">APT</div>
          <h1>아파트 관리자 로그인</h1>
          <p>민원·의결사항 관리 시스템</p>
        </div>

        <form onSubmit={handleLogin}>
          {errorMessage && <div className="form-error">{errorMessage}</div>}

          <div className="form-row">
            <label htmlFor="email">이메일</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="admin@example.com"
            />
          </div>

          <div className="form-row">
            <label htmlFor="password">비밀번호</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="비밀번호"
            />
          </div>

          <button type="submit" className="login-button" disabled={loading}>
            {loading ? '로그인 중...' : '로그인'}
          </button>
        </form>
      </div>
    </div>
  )
}

export default LoginPage