import type { FormEvent } from 'react'
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { supabase, supabaseConfigError } from '../lib/supabaseClient'

type ComplaintDetail = {
  id: number
  category: string
  title: string
  content: string
  location: string | null
  due_date: string | null
}

const categoryOptions = [
  { value: 'parking', label: '주차' },
  { value: 'facility', label: '시설' },
  { value: 'noise', label: '소음' },
  { value: 'cleaning', label: '청소' },
  { value: 'security', label: '보안' },
  { value: 'other', label: '기타' },
]

function ComplaintEditPage() {
  const { id } = useParams()
  const navigate = useNavigate()

  const [category, setCategory] = useState('facility')
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [location, setLocation] = useState('')
  const [dueDate, setDueDate] = useState('')

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  useEffect(() => {
    async function loadComplaint() {
      if (supabaseConfigError || !supabase) {
        setErrorMessage('Supabase 연결 설정을 확인하세요.')
        setLoading(false)
        return
      }

      if (!id) {
        setErrorMessage('민원 번호가 없습니다.')
        setLoading(false)
        return
      }

      try {
        setLoading(true)

        const { data, error } = await supabase
          .from('complaints')
          .select('id, category, title, content, location, due_date')
          .eq('id', Number(id))
          .single()

        if (error) {
          throw error
        }

        const complaint = data as ComplaintDetail

        setCategory(complaint.category)
        setTitle(complaint.title)
        setContent(complaint.content)
        setLocation(complaint.location ?? '')
        setDueDate(complaint.due_date ?? '')
        setErrorMessage(null)
      } catch (error) {
        console.error(error)
        setErrorMessage('민원 정보를 불러오는 중 오류가 발생했습니다.')
      } finally {
        setLoading(false)
      }
    }

    loadComplaint()
  }, [id])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (supabaseConfigError || !supabase || !id) {
      setErrorMessage('Supabase 연결 설정을 확인하세요.')
      return
    }

    if (!title.trim()) {
      setErrorMessage('민원 제목을 입력하세요.')
      return
    }

    if (!content.trim()) {
      setErrorMessage('민원 내용을 입력하세요.')
      return
    }

    try {
      setSaving(true)
      setErrorMessage(null)

      const { error } = await supabase
        .from('complaints')
        .update({
          category,
          title: title.trim(),
          content: content.trim(),
          location: location.trim() || null,
          due_date: dueDate || null,
        })
        .eq('id', Number(id))

      if (error) {
        throw error
      }

      navigate(`/complaints/${id}`)
    } catch (error) {
      console.error(error)
      setErrorMessage('민원 기본정보 수정 중 오류가 발생했습니다.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <p className="empty-text">민원 정보를 불러오는 중입니다.</p>
  }

  return (
    <div>
      <div className="page-title">
        <h2>민원 기본정보 수정</h2>
        <p>민원 유형, 제목, 내용, 위치, 처리 목표일을 수정합니다.</p>
      </div>

      <section className="panel">
        {errorMessage && <p className="empty-text error-text">{errorMessage}</p>}

        <form className="form" onSubmit={handleSubmit}>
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
            <label htmlFor="title">민원 제목</label>
            <input
              id="title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="예: 지하주차장 조명 불량"
            />
          </div>

          <div className="form-row">
            <label htmlFor="location">발생 위치</label>
            <input
              id="location"
              value={location}
              onChange={(event) => setLocation(event.target.value)}
              placeholder="예: 101동 지하 1층 주차장"
            />
          </div>

          <div className="form-row">
            <label htmlFor="dueDate">처리 목표일</label>
            <input
              id="dueDate"
              type="date"
              value={dueDate}
              onChange={(event) => setDueDate(event.target.value)}
            />
          </div>

          <div className="form-row">
            <label htmlFor="content">민원 내용</label>
            <textarea
              id="content"
              rows={7}
              value={content}
              onChange={(event) => setContent(event.target.value)}
              placeholder="민원 내용을 입력하세요."
            />
          </div>

          <div className="form-actions">
            <button
              type="button"
              className="secondary-button"
              onClick={() => navigate(`/complaints/${id}`)}
            >
              취소
            </button>

            <button type="submit" className="primary-button" disabled={saving}>
              {saving ? '저장 중...' : '수정 저장'}
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}

export default ComplaintEditPage