import type { FormEvent } from 'react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase, supabaseConfigError } from '../lib/supabaseClient'

type MeetingOption = {
  id: number
  meeting_title: string
  meeting_date: string
}

const statusOptions = [
  { value: 'waiting', label: '대기' },
  { value: 'in_progress', label: '진행중' },
  { value: 'completed', label: '완료' },
  { value: 'on_hold', label: '보류' },
  { value: 'cancelled', label: '취소' },
]

function DecisionFormPage() {
  const navigate = useNavigate()

  const [meetings, setMeetings] = useState<MeetingOption[]>([])
  const [meetingId, setMeetingId] = useState('')
  const [agendaTitle, setAgendaTitle] = useState('')
  const [decisionContent, setDecisionContent] = useState('')
  const [managerName, setManagerName] = useState('')
  const [relatedDepartment, setRelatedDepartment] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [status, setStatus] = useState('waiting')
  const [progressRate, setProgressRate] = useState(0)
  const [memo, setMemo] = useState('')
  const [loadingMeetings, setLoadingMeetings] = useState(true)
  const [saving, setSaving] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  useEffect(() => {
    async function loadMeetings() {
      if (supabaseConfigError || !supabase) {
        setErrorMessage('Supabase 연결 설정을 확인하세요.')
        setLoadingMeetings(false)
        return
      }

      try {
        setLoadingMeetings(true)

        const { data, error } = await supabase
          .from('meetings')
          .select('id, meeting_title, meeting_date')
          .order('meeting_date', { ascending: false })

        if (error) {
          throw error
        }

        setMeetings(data ?? [])

        if (data && data.length > 0) {
          setMeetingId(String(data[0].id))
        }
      } catch (error) {
        console.error(error)
        setErrorMessage('회의 목록을 불러오는 중 오류가 발생했습니다.')
      } finally {
        setLoadingMeetings(false)
      }
    }

    loadMeetings()
  }, [])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (supabaseConfigError || !supabase) {
      setErrorMessage('Supabase 연결 설정을 확인하세요.')
      return
    }

    if (!meetingId) {
      setErrorMessage('연결할 회의를 선택하세요.')
      return
    }

    if (!agendaTitle.trim()) {
      setErrorMessage('안건명을 입력하세요.')
      return
    }

    if (!decisionContent.trim()) {
      setErrorMessage('의결내용을 입력하세요.')
      return
    }

    if (progressRate < 0 || progressRate > 100) {
      setErrorMessage('진행률은 0부터 100 사이로 입력하세요.')
      return
    }

    try {
      setSaving(true)
      setErrorMessage(null)

      const { error } = await supabase.from('decisions').insert({
        meeting_id: Number(meetingId),
        agenda_title: agendaTitle.trim(),
        decision_content: decisionContent.trim(),
        manager_name: managerName.trim() || null,
        related_department: relatedDepartment.trim() || null,
        due_date: dueDate || null,
        status,
        progress_rate: progressRate,
        memo: memo.trim() || null,
      })

      if (error) {
        throw error
      }

      navigate('/decisions')
    } catch (error) {
      console.error(error)
      setErrorMessage('의결사항 저장 중 오류가 발생했습니다.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <div className="page-title">
        <h2>의결사항 등록</h2>
        <p>입대의 회의에서 의결된 안건과 진행관리 정보를 등록합니다.</p>
      </div>

      <section className="panel">
        <form className="form" onSubmit={handleSubmit}>
          {errorMessage && <div className="form-error">{errorMessage}</div>}

          <div className="form-row">
            <label htmlFor="meetingId">연결 회의</label>
            <select
              id="meetingId"
              value={meetingId}
              onChange={(event) => setMeetingId(event.target.value)}
              disabled={loadingMeetings || meetings.length === 0}
            >
              {meetings.length === 0 ? (
                <option value="">등록된 회의가 없습니다.</option>
              ) : (
                meetings.map((meeting) => (
                  <option value={meeting.id} key={meeting.id}>
                    {meeting.meeting_date} / {meeting.meeting_title}
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="form-row">
            <label htmlFor="agendaTitle">안건명</label>
            <input
              id="agendaTitle"
              value={agendaTitle}
              onChange={(event) => setAgendaTitle(event.target.value)}
              placeholder="예: 맘스테이션 CCTV 설치 건"
            />
          </div>

          <div className="form-row">
            <label htmlFor="decisionContent">의결내용</label>
            <textarea
              id="decisionContent"
              rows={6}
              value={decisionContent}
              onChange={(event) => setDecisionContent(event.target.value)}
              placeholder="회의에서 의결된 내용을 구체적으로 입력하세요."
            />
          </div>

          <div className="form-row">
            <label htmlFor="managerName">담당자</label>
            <input
              id="managerName"
              value={managerName}
              onChange={(event) => setManagerName(event.target.value)}
              placeholder="예: 관리소장"
            />
          </div>

          <div className="form-row">
            <label htmlFor="relatedDepartment">관련 부서</label>
            <input
              id="relatedDepartment"
              value={relatedDepartment}
              onChange={(event) => setRelatedDepartment(event.target.value)}
              placeholder="예: 관리사무소, 시설팀, 입대의"
            />
          </div>

          <div className="form-row">
            <label htmlFor="dueDate">완료 목표일</label>
            <input
              id="dueDate"
              type="date"
              value={dueDate}
              onChange={(event) => setDueDate(event.target.value)}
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

          <div className="form-row">
            <label htmlFor="progressRate">진행률</label>
            <input
              id="progressRate"
              type="number"
              min="0"
              max="100"
              value={progressRate}
              onChange={(event) => setProgressRate(Number(event.target.value))}
            />
          </div>

          <div className="form-row">
            <label htmlFor="memo">비고</label>
            <textarea
              id="memo"
              rows={4}
              value={memo}
              onChange={(event) => setMemo(event.target.value)}
              placeholder="추가 메모를 입력하세요."
            />
          </div>

          <div className="form-actions">
            <button
              type="button"
              className="secondary-button"
              onClick={() => navigate('/decisions')}
            >
              취소
            </button>

            <button
              type="submit"
              className="primary-button"
              disabled={saving || meetings.length === 0}
            >
              {saving ? '저장 중...' : '의결사항 저장'}
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}

export default DecisionFormPage