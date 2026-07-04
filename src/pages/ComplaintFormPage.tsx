import type { FormEvent } from 'react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase, supabaseConfigError } from '../lib/supabaseClient'

const categoryOptions = [
  { value: 'parking', label: '주차' },
  { value: 'facility', label: '시설' },
  { value: 'noise', label: '소음' },
  { value: 'cleaning', label: '청소' },
  { value: 'security', label: '보안' },
  { value: 'other', label: '기타' },
]

function ComplaintFormPage() {
  const navigate = useNavigate()

  const [category, setCategory] = useState('facility')
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [location, setLocation] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [saving, setSaving] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (supabaseConfigError || !supabase) {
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

      const { error } = await supabase.from('complaints').insert({
        category,
        title: title.trim(),
        content: content.trim(),
        location: location.trim() || null,
        due_date: dueDate || null,
        status: 'received',
      })

      if (error) {
        throw error
      }

      navigate('/complaints')
    } catch (error) {
      console.error(error)
      setErrorMessage('민원 저장 중 오류가 발생했습니다.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <div className="page-title">
        <h2>민원 등록</h2>
        <p>관리사무소 접수 민원 또는 입주민 민원을 등록합니다.</p>
      </div>

      <section className="panel">
        <form className="form" onSubmit={handleSubmit}>
          {errorMessage && <div className="form-error">{errorMessage}</div>}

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
            <label htmlFor="title">제목</label>
            <input
              id="title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="예: 지하주차장 조명 고장"
            />
          </div>

          <div className="form-row">
            <label htmlFor="location">발생 위치</label>
            <input
              id="location"
              value={location}
              onChange={(event) => setLocation(event.target.value)}
              placeholder="예: 101동 지하주차장 B2"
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
              value={content}
              onChange={(event) => setContent(event.target.value)}
              rows={8}
              placeholder="민원 내용을 입력하세요."
            />
          </div>

          <div className="form-actions">
            <button
              type="button"
              className="secondary-button"
              onClick={() => navigate('/complaints')}
            >
              취소
            </button>

            <button type="submit" className="primary-button" disabled={saving}>
              {saving ? '저장 중...' : '민원 저장'}
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}

export default ComplaintFormPage