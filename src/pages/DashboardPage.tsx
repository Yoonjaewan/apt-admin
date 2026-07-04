import { useEffect, useState } from 'react'
import { supabase, supabaseConfigError } from '../lib/supabaseClient'

type RecentComplaint = {
  id: number
  category: string
  title: string
  status: string
  created_at: string
}

const categoryLabels: Record<string, string> = {
  parking: '주차',
  facility: '시설',
  noise: '소음',
  cleaning: '청소',
  security: '보안',
  other: '기타',
}

const statusLabels: Record<string, string> = {
  received: '접수',
  reviewing: '검토중',
  in_progress: '처리중',
  completed: '완료',
  rejected: '반려',
  on_hold: '보류',
}

function DashboardPage() {
  const [monthlyComplaints, setMonthlyComplaints] = useState(0)
  const [unresolvedComplaints, setUnresolvedComplaints] = useState(0)
  const [inProgressDecisions, setInProgressDecisions] = useState(0)
  const [delayedDecisions, setDelayedDecisions] = useState(0)
  const [recentComplaints, setRecentComplaints] = useState<RecentComplaint[]>([])
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  useEffect(() => {
    async function loadDashboardData() {
      if (supabaseConfigError || !supabase) {
        setErrorMessage(supabaseConfigError)
        setLoading(false)
        return
      }

      try {
        setLoading(true)

        const now = new Date()
        const firstDayOfMonth = new Date(
          now.getFullYear(),
          now.getMonth(),
          1,
        ).toISOString()

        const firstDayOfNextMonth = new Date(
          now.getFullYear(),
          now.getMonth() + 1,
          1,
        ).toISOString()

        const today = new Date().toISOString().slice(0, 10)

        const [
          monthlyResult,
          unresolvedResult,
          inProgressDecisionResult,
          delayedDecisionResult,
          recentComplaintResult,
        ] = await Promise.all([
          supabase
            .from('complaints')
            .select('id', { count: 'exact', head: true })
            .gte('created_at', firstDayOfMonth)
            .lt('created_at', firstDayOfNextMonth),

          supabase
            .from('complaints')
            .select('id', { count: 'exact', head: true })
            .not('status', 'in', '(completed,rejected)'),

          supabase
            .from('decisions')
            .select('id', { count: 'exact', head: true })
            .eq('status', 'in_progress'),

          supabase
            .from('decisions')
            .select('id', { count: 'exact', head: true })
            .lt('due_date', today)
            .not('status', 'in', '(completed,cancelled)'),

          supabase
            .from('complaints')
            .select('id, category, title, status, created_at')
            .order('created_at', { ascending: false })
            .limit(5),
        ])

        const firstError =
          monthlyResult.error ||
          unresolvedResult.error ||
          inProgressDecisionResult.error ||
          delayedDecisionResult.error ||
          recentComplaintResult.error

        if (firstError) {
          throw firstError
        }

        setMonthlyComplaints(monthlyResult.count ?? 0)
        setUnresolvedComplaints(unresolvedResult.count ?? 0)
        setInProgressDecisions(inProgressDecisionResult.count ?? 0)
        setDelayedDecisions(delayedDecisionResult.count ?? 0)
        setRecentComplaints(recentComplaintResult.data ?? [])
        setErrorMessage(null)
      } catch (error) {
        console.error(error)
        setErrorMessage('Supabase DB 연결 또는 조회 중 오류가 발생했습니다.')
      } finally {
        setLoading(false)
      }
    }

    loadDashboardData()
  }, [])

  const summaryCards = [
    { title: '금월 접수 민원', value: monthlyComplaints, unit: '건' },
    { title: '미처리 민원', value: unresolvedComplaints, unit: '건' },
    { title: '진행 중 의결사항', value: inProgressDecisions, unit: '건' },
    { title: '지연 의결사항', value: delayedDecisions, unit: '건' },
  ]

  return (
    <div>
      <div className="page-title">
        <h2>대시보드</h2>
        <p>민원과 입대의 의결사항의 주요 현황을 확인합니다.</p>
      </div>

      <section className="panel">
        <div className="panel-header">
          <h3>DB 연결 상태</h3>
        </div>

        {loading && <p className="empty-text">Supabase DB 연결 확인 중입니다.</p>}

        {!loading && errorMessage && (
          <p className="empty-text error-text">{errorMessage}</p>
        )}

        {!loading && !errorMessage && (
          <p className="empty-text success-text">
            Supabase DB 연결이 정상입니다.
          </p>
        )}
      </section>

      <div className="card-grid">
        {summaryCards.map((card) => (
          <section className="summary-card" key={card.title}>
            <span>{card.title}</span>
            <strong>
              {card.value}
              <small>{card.unit}</small>
            </strong>
          </section>
        ))}
      </div>

      <section className="panel">
        <div className="panel-header">
          <h3>최근 접수 민원</h3>
        </div>

        {recentComplaints.length === 0 ? (
          <p className="empty-text">아직 등록된 민원이 없습니다.</p>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>번호</th>
                <th>접수일</th>
                <th>유형</th>
                <th>제목</th>
                <th>상태</th>
              </tr>
            </thead>
            <tbody>
              {recentComplaints.map((complaint) => (
                <tr key={complaint.id}>
                  <td>{complaint.id}</td>
                  <td>{complaint.created_at.slice(0, 10)}</td>
                  <td>{categoryLabels[complaint.category] ?? complaint.category}</td>
                  <td>{complaint.title}</td>
                  <td>{statusLabels[complaint.status] ?? complaint.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="panel">
        <div className="panel-header">
          <h3>진행 중 의결사항</h3>
        </div>
        <p className="empty-text">의결사항 목록은 다음 단계에서 연결합니다.</p>
      </section>
    </div>
  )
}

export default DashboardPage