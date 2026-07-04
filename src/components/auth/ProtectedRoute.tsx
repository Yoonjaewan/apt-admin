import { useEffect, useState } from 'react'
import { Navigate, Outlet } from 'react-router-dom'
import type { Session } from '@supabase/supabase-js'
import { supabase, supabaseConfigError } from '../../lib/supabaseClient'

type Profile = {
  role: string
  approval_status: string
  is_active: boolean
}

const allowedAdminRoles = ['super_admin', 'office_admin', 'council']

function ProtectedRoute() {
  const [session, setSession] = useState<Session | null>(null)
  const [hasPermission, setHasPermission] = useState(false)
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  async function checkPermission(currentSession: Session | null) {
    if (supabaseConfigError || !supabase) {
      setErrorMessage(supabaseConfigError)
      setSession(null)
      setHasPermission(false)
      setLoading(false)
      return
    }

    if (!currentSession) {
      setSession(null)
      setHasPermission(false)
      setLoading(false)
      return
    }

    try {
      setLoading(true)
      setErrorMessage(null)

      const { data, error } = await supabase
        .from('profiles')
        .select('role, approval_status, is_active')
        .eq('id', currentSession.user.id)
        .single()

      if (error) {
        throw error
      }

      const profile = data as Profile

      const canAccess =
        allowedAdminRoles.includes(profile.role) &&
        profile.approval_status === 'approved' &&
        profile.is_active === true

      setSession(currentSession)
      setHasPermission(canAccess)
    } catch (error) {
      console.error(error)
      setSession(currentSession)
      setHasPermission(false)
      setErrorMessage('관리자 권한 정보를 확인할 수 없습니다.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (supabaseConfigError || !supabase) {
      setErrorMessage(supabaseConfigError)
      setLoading(false)
      return
    }

    supabase.auth.getSession().then(({ data }) => {
      checkPermission(data.session)
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, currentSession) => {
      checkPermission(currentSession)
    })

    return () => {
      subscription.unsubscribe()
    }
  }, [])

  if (loading) {
    return <p className="empty-text">로그인 및 권한 상태를 확인하는 중입니다.</p>
  }

  if (errorMessage) {
    return <p className="empty-text error-text">{errorMessage}</p>
  }

  if (!session) {
    return <Navigate to="/login" replace />
  }

  if (!hasPermission) {
    return <Navigate to="/unauthorized" replace />
  }

  return <Outlet />
}

export default ProtectedRoute