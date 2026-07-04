import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase, supabaseConfigError } from '../lib/supabaseClient'

type DecisionRow = {
  id: number
  agenda_title: string
  decision_content: string
  manager_name: string | null
  related_department: string | null
  due_date: string | null
  status: string
  progress_rate: number
  created_at: string
  updated_at: string
  meeting_title: string | null
  meeting_date: string | null
}

const statusLabels: Record<string, string> = {
  waiting: '대기',
  in_progress: '진행중',
  completed: '완료',
  on_hold: '보류',
  cancelled: '취소',
}

function DecisionListPage() {
  const navigate = useNavigate()

  const [decisions, setDecisions] = useState<DecisionRow[]>([])
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  useEffect(() => {
    async function loadDecisions() {
      if (supabaseConfigError || !supabase) {
        setErrorMessage('Supabase 연결 설정을 확인하세요.')
        setLoading(false)
        return
      }

      try {
        setLoading(true)

        const { data, error } = await supabase
          .from('decision_list_view')
          .select('*')
          .order('created_at', { ascending: false })

        if (error) {
          throw error
        }

        setDecisions(data ?? [])
        setErrorMessage(null)
      } catch (error) {
        console.error(error)
        setErrorMessage('의결사항 목록을 불러오는 중 오류가 발생했습니다.')
      } finally {
        setLoading(false)
      }
    }

    loadDecisions()
  }, [])

  return (
    <div>
      <div className="page-title">
        <h2>의결사항 관리</h2>
        <p>입대의 의결사항의 진행상태와 진행률을 관리합니다.</p>
      </div>

      <section className="panel">
        <div className="panel-header">
          <h3>의결사항 목록</h3>
          <button
            className="primary-button"
            onClick={() => navigate('/decisions/new')}
          >
            의결사항 등록
          </button>
        </div>

        {loading && (
          <p className="empty-text">의결사항 목록을 불러오는 중입니다.</p>
        )}

        {!loading && errorMessage && (
          <p className="empty-text error-text">{errorMessage}</p>
        )}

        {!loading && !errorMessage && (
          <table className="data-table">
            <thead>
              <tr>
                <th>번호</th>
                <th>회의일</th>
                <th>회의명</th>
                <th>안건명</th>
                <th>담당자</th>
                <th>목표일</th>
                <th>진행률</th>
                <th>상태</th>
                <th>관리</th>
              </tr>
            </thead>
            <tbody>
              {decisions.length === 0 ? (
                <tr>
                  <td colSpan={9} className="table-empty">
                    등록된 의결사항이 없습니다.
                  </td>
                </tr>
              ) : (
                decisions.map((decision) => (
                  <tr key={decision.id}>
                    <td>{decision.id}</td>
                    <td>{decision.meeting_date ?? '-'}</td>
                    <td>{decision.meeting_title ?? '-'}</td>
                    <td>{decision.agenda_title}</td>
                    <td>{decision.manager_name ?? '-'}</td>
                    <td>{decision.due_date ?? '-'}</td>
                    <td>
                      <div className="progress-cell">
                        <div className="progress-bar">
                          <div
                            className="progress-value"
                            style={{ width: `${decision.progress_rate}%` }}
                          />
                        </div>
                        <span>{decision.progress_rate}%</span>
                      </div>
                    </td>
                    <td>
                      <span className={`status-badge status-${decision.status}`}>
                        {statusLabels[decision.status] ?? decision.status}
                      </span>
                    </td>
                    <td>
                      <button
                        className="small-button"
                        onClick={() => navigate(`/decisions/${decision.id}`)}
                      >
                        상세
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </section>
    </div>
  )
}

export default DecisionListPage