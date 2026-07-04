import type { FormEvent } from 'react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase, supabaseConfigError } from '../lib/supabaseClient'

function MeetingFormPage() {
  const navigate = useNavigate()

  const [meetingTitle, setMeetingTitle] = useState('')
  const [meetingDate, setMeetingDate] = useState('')
  const [meetingPlace, setMeetingPlace] = useState('')
  const [attendees, setAttendees] = useState('')
  const [memo, setMemo] = useState('')
  const [saving, setSaving] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (supabaseConfigError || !supabase) {
      setErrorMessage('Supabase 연결 설정을 확인하세요.')
      return
    }

    if (!meetingTitle.trim()) {
      setErrorMessage('회의명을 입력하세요.')
      return
    }

    if (!meetingDate) {
      setErrorMessage('회의일자를 선택하세요.')
      return
    }

    try {
      setSaving(true)
      setErrorMessage(null)

      const { error } = await supabase.from('meetings').insert({
        meeting_title: meetingTitle.trim(),
        meeting_date: meetingDate,
        meeting_place: meetingPlace.trim() || null,
        attendees: attendees.trim() || null,
        memo: memo.trim() || null,
      })

      if (error) {
        throw error
      }

      navigate('/meetings')
    } catch (error) {
      console.error(error)
      setErrorMessage('회의 저장 중 오류가 발생했습니다.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <div className="page-title">
        <h2>회의 등록</h2>
        <p>입주자대표회의 회의 정보를 등록합니다.</p>
      </div>

      <section className="panel">
        <form className="form" onSubmit={handleSubmit}>
          {errorMessage && <div className="form-error">{errorMessage}</div>}

          <div className="form-row">
            <label htmlFor="meetingTitle">회의명</label>
            <input
              id="meetingTitle"
              value={meetingTitle}
              onChange={(event) => setMeetingTitle(event.target.value)}
              placeholder="예: 제1차 입주자대표회의"
            />
          </div>

          <div className="form-row">
            <label htmlFor="meetingDate">회의일자</label>
            <input
              id="meetingDate"
              type="date"
              value={meetingDate}
              onChange={(event) => setMeetingDate(event.target.value)}
            />
          </div>

          <div className="form-row">
            <label htmlFor="meetingPlace">회의장소</label>
            <input
              id="meetingPlace"
              value={meetingPlace}
              onChange={(event) => setMeetingPlace(event.target.value)}
              placeholder="예: 관리사무소 2층 회의실"
            />
          </div>

          <div className="form-row">
            <label htmlFor="attendees">참석자</label>
            <input
              id="attendees"
              value={attendees}
              onChange={(event) => setAttendees(event.target.value)}
              placeholder="예: 회장, 감사, 동대표 5명, 관리소장"
            />
          </div>

          <div className="form-row">
            <label htmlFor="memo">비고</label>
            <textarea
              id="memo"
              rows={6}
              value={memo}
              onChange={(event) => setMemo(event.target.value)}
              placeholder="회의 관련 메모를 입력하세요."
            />
          </div>

          <div className="form-actions">
            <button
              type="button"
              className="secondary-button"
              onClick={() => navigate('/meetings')}
            >
              취소
            </button>

            <button type="submit" className="primary-button" disabled={saving}>
              {saving ? '저장 중...' : '회의 저장'}
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}

export default MeetingFormPage