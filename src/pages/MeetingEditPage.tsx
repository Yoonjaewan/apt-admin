import type { FormEvent } from 'react'
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { supabase, supabaseConfigError } from '../lib/supabaseClient'

type MeetingDetail = {
  id: number
  meeting_title: string
  meeting_date: string
  meeting_place: string | null
  attendees: string | null
  memo: string | null
}

function MeetingEditPage() {
  const { id } = useParams()
  const navigate = useNavigate()

  const [meetingTitle, setMeetingTitle] = useState('')
  const [meetingDate, setMeetingDate] = useState('')
  const [meetingPlace, setMeetingPlace] = useState('')
  const [attendees, setAttendees] = useState('')
  const [memo, setMemo] = useState('')

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  useEffect(() => {
    async function loadMeeting() {
      if (supabaseConfigError || !supabase) {
        setErrorMessage('Supabase 연결 설정을 확인하세요.')
        setLoading(false)
        return
      }

      if (!id) {
        setErrorMessage('회의 번호가 없습니다.')
        setLoading(false)
        return
      }

      try {
        setLoading(true)

        const { data, error } = await supabase
          .from('meetings')
          .select('id, meeting_title, meeting_date, meeting_place, attendees, memo')
          .eq('id', Number(id))
          .single()

        if (error) {
          throw error
        }

        const meeting = data as MeetingDetail

        setMeetingTitle(meeting.meeting_title)
        setMeetingDate(meeting.meeting_date)
        setMeetingPlace(meeting.meeting_place ?? '')
        setAttendees(meeting.attendees ?? '')
        setMemo(meeting.memo ?? '')
        setErrorMessage(null)
      } catch (error) {
        console.error(error)
        setErrorMessage('회의 정보를 불러오는 중 오류가 발생했습니다.')
      } finally {
        setLoading(false)
      }
    }

    loadMeeting()
  }, [id])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (supabaseConfigError || !supabase || !id) {
      setErrorMessage('Supabase 연결 설정을 확인하세요.')
      return
    }

    if (!meetingTitle.trim()) {
      setErrorMessage('회의명을 입력하세요.')
      return
    }

    if (!meetingDate) {
      setErrorMessage('회의일자를 입력하세요.')
      return
    }

    try {
      setSaving(true)
      setErrorMessage(null)

      const { error } = await supabase
        .from('meetings')
        .update({
          meeting_title: meetingTitle.trim(),
          meeting_date: meetingDate,
          meeting_place: meetingPlace.trim() || null,
          attendees: attendees.trim() || null,
          memo: memo.trim() || null,
        })
        .eq('id', Number(id))

      if (error) {
        throw error
      }

      navigate(`/meetings/${id}`)
    } catch (error) {
      console.error(error)
      setErrorMessage('회의 정보 수정 중 오류가 발생했습니다.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <p className="empty-text">회의 정보를 불러오는 중입니다.</p>
  }

  return (
    <div>
      <div className="page-title">
        <h2>회의 정보 수정</h2>
        <p>등록된 입주자대표회의 정보를 수정합니다.</p>
      </div>

      <section className="panel">
        {errorMessage && <p className="empty-text error-text">{errorMessage}</p>}

        <form className="form" onSubmit={handleSubmit}>
          <div className="form-row">
            <label htmlFor="meetingTitle">회의명</label>
            <input
              id="meetingTitle"
              value={meetingTitle}
              onChange={(event) => setMeetingTitle(event.target.value)}
              placeholder="예: 2026년 7월 정기 입주자대표회의"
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
            <textarea
              id="attendees"
              rows={4}
              value={attendees}
              onChange={(event) => setAttendees(event.target.value)}
              placeholder="예: 회장, 감사, 동대표, 관리소장"
            />
          </div>

          <div className="form-row">
            <label htmlFor="memo">비고</label>
            <textarea
              id="memo"
              rows={5}
              value={memo}
              onChange={(event) => setMemo(event.target.value)}
              placeholder="회의 관련 특이사항을 입력하세요."
            />
          </div>

          <div className="form-actions">
            <button
              type="button"
              className="secondary-button"
              onClick={() => navigate(`/meetings/${id}`)}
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

export default MeetingEditPage