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

const categoryOptions = [
  { value: '', label: '전체' },
  { value: 'parking', label: '주차' },
  { value: 'facility', label: '시설' },
  { value: 'noise', label: '소음' },
  { value: 'cleaning', label: '청소' },
  { value: 'security', label: '보안' },
  { value: 'other', label: '기타' },
]

const statusOptions = [
  { value: '', label: '전체' },
  { value: 'received', label: '접수' },
  { value: 'reviewing', label: '검토중' },
  { value: 'in_progress', label: '처리중' },
  { value: 'completed', label: '완료' },
  { value: 'rejected', label: '반려' },
  { value: 'on_hold', label: '보류' },
]

function ComplaintListPage() {
  const navigate = useNavigate()

  const [complaints, setComplaints] = useState<ComplaintRow[]>([])
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [category, setCategory] = useState('')
  const [status, setStatus] = useState('')
  const [keyword, setKeyword] = useState('')

  async function loadComplaints() {
    if (supabaseConfigError || !supabase) {
      setErrorMessage('Supabase 연결 설정을 확인하세요.')
      setLoading(false)
      return
    }

    try {
      setLoading(true)

      let query = supabase
        .from('complaint_list_view')
        .select('*')
        .order('created_at', { ascending: false })

      if (startDate) {
        query = query.gte('created_at', `${startDate}T00:00:00`)
      }

      if (endDate) {
        query = query.lte('created_at', `${endDate}T23:59:59`)
      }

      if (category) {
        query = query.eq('category', category)
      }

      if (status) {
        query = query.eq('status', status)
      }

      const { data, error } = await query

      if (error) {
        throw error
      }

      const trimmedKeyword = keyword.trim().toLowerCase()

      const filteredData =
        trimmedKeyword.length === 0
          ? data ?? []
          : (data ?? []).filter((complaint) => {
              const searchableText = [
                complaint.title,
                complaint.location,
                complaint.created_by_name,
                complaint.dong,
                complaint.ho,
                complaint.assigned_to_name,
                categoryLabels[complaint.category],
                statusLabels[complaint.status],
              ]
                .filter(Boolean)
                .join(' ')
                .toLowerCase()

              return searchableText.includes(trimmedKeyword)
            })

      setComplaints(filteredData)
      setErrorMessage(null)
    } catch (error) {
      console.error(error)
      setErrorMessage('민원 목록을 불러오는 중 오류가 발생했습니다.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadComplaints()
  }, [])

  function handleSearch() {
    loadComplaints()
  }

  function handleReset() {
    setStartDate('')
    setEndDate('')
    setCategory('')
    setStatus('')
    setKeyword('')

    setTimeout(() => {
      loadComplaints()
    }, 0)
  }

  return (
    <div>
      <div className="page-title">
        <h2>민원 관리</h2>
        <p>입주민 민원을 등록하고 처리상태를 관리합니다.</p>
      </div>

      <section className="panel">
        <div className="panel-header">
          <h3>검색 조건</h3>
        </div>

        <div className="filter-grid">
          <div className="form-row">
            <label htmlFor="startDate">접수 시작일</label>
            <input
              id="startDate"
              type="date"
              value={startDate}
              onChange={(event) => setStartDate(event.target.value)}
            />
          </div>

          <div className="form-row">
            <label htmlFor="endDate">접수 종료일</label>
            <input
              id="endDate"
              type="date"
              value={endDate}
              onChange={(event) => setEndDate(event.target.value)}
            />
          </div>

          <div className="form-row">
            <label htmlFor="category">민원 유형</label>
            <select
              id="category"
              value={category}
              onChange={(event) => setCategory(event.target.value)}
            >
              {categoryOptions.map((option) => (
                <option value={option.value} key={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div className="form-row">
            <label htmlFor="status">처리상태</label>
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
              placeholder="제목, 위치, 담당자, 동호수 검색"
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
          <>
            <div className="list-summary">
              총 <strong>{complaints.length}</strong>건
            </div>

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
                      검색 결과가 없습니다.
                    </td>
                  </tr>
                ) : (
                  complaints.map((complaint) => (
                    <tr key={complaint.id}>
                      <td>{complaint.id}</td>
                      <td>{complaint.created_at.slice(0, 10)}</td>
                      <td>
                        {categoryLabels[complaint.category] ??
                          complaint.category}
                      </td>
                      <td>{complaint.title}</td>
                      <td>{complaint.location ?? '-'}</td>
                      <td>
                        <span
                          className={`status-badge status-${complaint.status}`}
                        >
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
          </>
        )}
      </section>
    </div>
  )
}

export default ComplaintListPage