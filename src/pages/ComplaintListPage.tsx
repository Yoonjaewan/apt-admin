import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase, supabaseConfigError } from '../lib/supabaseClient'

type ComplaintRow = {
  id: number
  category: string
  title: string
  status: string
  location: string | null
  due_date: string | null
  created_at: string
  updated_at: string
  created_by_name: string | null
  dong: string | null
  ho: string | null
  assigned_to_name: string | null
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

function ComplaintListPage() {
  const navigate = useNavigate()

  const [complaints, setComplaints] = useState<ComplaintRow[]>([])
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  useEffect(() => {
    async function loadComplaints() {
      if (supabaseConfigError || !supabase) {
        setErrorMessage('Supabase 연결 설정을 확인하세요.')
        setLoading(false)
        return
      }

      try {
        setLoading(true)

        const { data, error } = await supabase
          .from('complaint_list_view')
          .select('*')
          .order('created_at', { ascending: false })

        if (error) {
          throw error
        }

        setComplaints(data ?? [])
        setErrorMessage(null)
      } catch (error) {
        console.error(error)
        setErrorMessage('민원 목록을 불러오는 중 오류가 발생했습니다.')
      } finally {
        setLoading(false)
      }
    }

    loadComplaints()
  }, [])

  return (
    <div>
      <div className="page-title">
        <h2>민원 관리</h2>
        <p>입주민 민원을 등록하고 처리상태를 관리합니다.</p>
      </div>

      <section className="panel">
        <div className="panel-header">
          <h3>민원 목록</h3>
          <button
            className="primary-button"
            onClick={() => navigate('/complaints/new')}
          >
            민원 등록
          </button>
        </div>

        {loading && <p className="empty-text">민원 목록을 불러오는 중입니다.</p>}

        {!loading && errorMessage && (
          <p className="empty-text error-text">{errorMessage}</p>
        )}

        {!loading && !errorMessage && (
          <table className="data-table">
            <thead>
              <tr>
                <th>번호</th>
                <th>접수일</th>
                <th>유형</th>
                <th>제목</th>
                <th>위치</th>
                <th>상태</th>
                <th>담당자</th>
                <th>관리</th>
              </tr>
            </thead>
            <tbody>
              {complaints.length === 0 ? (
                <tr>
                  <td colSpan={8} className="table-empty">
                    등록된 민원이 없습니다.
                  </td>
                </tr>
              ) : (
                complaints.map((complaint) => (
                  <tr key={complaint.id}>
                    <td>{complaint.id}</td>
                    <td>{complaint.created_at.slice(0, 10)}</td>
                    <td>
                      {categoryLabels[complaint.category] ?? complaint.category}
                    </td>
                    <td>{complaint.title}</td>
                    <td>{complaint.location ?? '-'}</td>
                    <td>
                      <span className={`status-badge status-${complaint.status}`}>
                        {statusLabels[complaint.status] ?? complaint.status}
                      </span>
                    </td>
                    <td>{complaint.assigned_to_name ?? '-'}</td>
                    <td>
                      <button
                        className="small-button"
                        onClick={() => navigate(`/complaints/${complaint.id}`)}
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

export default ComplaintListPage