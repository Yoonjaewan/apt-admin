import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase, supabaseConfigError } from '../lib/supabaseClient'

type DecisionRow = {
  id: number
  meeting_id: number | null
  meeting_title: string | null
  meeting_date: string | null
  agenda_title: string
  decision_content: string
  manager_name: string | null
  related_department: string | null
  due_date: string | null
  status: string
  progress_rate: number
  created_at: string
  updated_at: string
}

type SearchFilters = {
  startDate: string
  endDate: string
  status: string
  keyword: string
}

const statusLabels: Record<string, string> = {
  waiting: '대기',
  in_progress: '진행중',
  completed: '완료',
  on_hold: '보류',
  cancelled: '취소',
}

const statusOptions = [
  { value: '', label: '전체' },
  { value: 'waiting', label: '대기' },
  { value: 'in_progress', label: '진행중' },
  { value: 'completed', label: '완료' },
  { value: 'on_hold', label: '보류' },
  { value: 'cancelled', label: '취소' },
]

function DecisionListPage() {
  const navigate = useNavigate()

  const [decisions, setDecisions] = useState<DecisionRow[]>([])
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [status, setStatus] = useState('')
  const [keyword, setKeyword] = useState('')

  async function loadDecisions(filters?: SearchFilters) {
    if (supabaseConfigError || !supabase) {
      setErrorMessage('Supabase 연결 설정을 확인하세요.')
      setLoading(false)
      return
    }

    const currentFilters = filters ?? {
      startDate,
      endDate,
      status,
      keyword,
    }

    try {
      setLoading(true)

      let query = supabase
        .from('decision_list_view')
        .select('*')
        .order('created_at', { ascending: false })

      if (currentFilters.startDate) {
        query = query.gte('due_date', currentFilters.startDate)
      }

      if (currentFilters.endDate) {
        query = query.lte('due_date', currentFilters.endDate)
      }

      if (currentFilters.status) {
        query = query.eq('status', currentFilters.status)
      }

      const { data, error } = await query

      if (error) {
        throw error
      }

      const trimmedKeyword = currentFilters.keyword.trim().toLowerCase()

      const filteredData =
        trimmedKeyword.length === 0
          ? data ?? []
          : (data ?? []).filter((decision) => {
              const searchableText = [
                decision.meeting_title,
                decision.meeting_date,
                decision.agenda_title,
                decision.decision_content,
                decision.manager_name,
                decision.related_department,
                decision.due_date,
                statusLabels[decision.status],
                `${decision.progress_rate}%`,
              ]
                .filter(Boolean)
                .join(' ')
                .toLowerCase()

              return searchableText.includes(trimmedKeyword)
            })

      setDecisions(filteredData)
      setErrorMessage(null)
    } catch (error) {
      console.error(error)
      setErrorMessage('의결사항 목록을 불러오는 중 오류가 발생했습니다.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadDecisions({
      startDate: '',
      endDate: '',
      status: '',
      keyword: '',
    })
  }, [])

  function handleSearch() {
    loadDecisions()
  }

  function handleReset() {
    const resetFilters = {
      startDate: '',
      endDate: '',
      status: '',
      keyword: '',
    }

    setStartDate('')
    setEndDate('')
    setStatus('')
    setKeyword('')

    loadDecisions(resetFilters)
  }

  return (
    <div>
      <div className="page-title">
        <h2>의결사항 관리</h2>
        <p>입주자대표회의 의결사항의 진행상태와 진행률을 관리합니다.</p>
      </div>

      <section className="panel">
        <div className="panel-header">
          <h3>검색 조건</h3>
        </div>

        <div className="filter-grid">
          <div className="form-row">
            <label htmlFor="startDate">목표 시작일</label>
            <input
              id="startDate"
              type="date"
              value={startDate}
              onChange={(event) => setStartDate(event.target.value)}
            />
          </div>

          <div className="form-row">
            <label htmlFor="endDate">목표 종료일</label>
            <input
              id="endDate"
              type="date"
              value={endDate}
              onChange={(event) => setEndDate(event.target.value)}
            />
          </div>

          <div className="form-row">
            <label htmlFor="status">진행상태</label>
            <select
              id="status"
              value={status}
              onChange={(event) => setStatus(event.target.value)}
            >
              {statusOptions.map((option) => (
                <option value={option.value} key={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div className="form-row filter-keyword">
            <label htmlFor="keyword">키워드</label>
            <input
              id="keyword"
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
              placeholder="회의명, 안건명, 의결내용, 담당자, 부서 검색"
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  handleSearch()
                }
              }}
            />
          </div>

          <div className="filter-actions">
            <button className="secondary-button" onClick={handleReset}>
              초기화
            </button>
            <button className="primary-button" onClick={handleSearch}>
              검색
            </button>
          </div>
        </div>
      </section>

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
          <>
            <div className="list-summary">
              총 <strong>{decisions.length}</strong>건
            </div>

            <table className="data-table">
              <thead>
                <tr>
                  <th>번호</th>
                  <th>회의일자</th>
                  <th>회의명</th>
                  <th>안건명</th>
                  <th>담당자</th>
                  <th>관련 부서</th>
                  <th>목표일</th>
                  <th>상태</th>
                  <th>진행률</th>
                  <th>관리</th>
                </tr>
              </thead>
              <tbody>
                {decisions.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="table-empty">
                      검색 결과가 없습니다.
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
                      <td>{decision.related_department ?? '-'}</td>
                      <td>{decision.due_date ?? '-'}</td>
                      <td>
                        <span
                          className={`status-badge status-${decision.status}`}
                        >
                          {statusLabels[decision.status] ?? decision.status}
                        </span>
                      </td>
                      <td>{decision.progress_rate}%</td>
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
          </>
        )}
      </section>
    </div>
  )
}

export default DecisionListPage