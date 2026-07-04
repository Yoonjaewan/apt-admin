import type { FormEvent } from 'react'
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { supabase, supabaseConfigError } from '../lib/supabaseClient'

type DecisionDetail = {
  id: number
  meeting_id: number | null
  agenda_title: string
  decision_content: string
  manager_name: string | null
  related_department: string | null
  due_date: string | null
}

type MeetingOption = {
  id: number
  meeting_title: string
  meeting_date: string
}

function DecisionEditPage() {
  const { id } = useParams()
  const navigate = useNavigate()

  const [meetings, setMeetings] = useState<MeetingOption[]>([])

  const [meetingId, setMeetingId] = useState('')
  const [agendaTitle, setAgendaTitle] = useState('')
  const [decisionContent, setDecisionContent] = useState('')
  const [managerName, setManagerName] = useState('')
  const [relatedDepartment, setRelatedDepartment] = useState('')
  const [dueDate, setDueDate] = useState('')

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  useEffect(() => {
    async function loadData() {
      if (supabaseConfigError || !supabase) {
        setErrorMessage('Supabase 연결 설정을 확인하세요.')
        setLoading(false)
        return
      }

      if (!id) {
        setErrorMessage('의결사항 번호가 없습니다.')
        setLoading(false)
        return
      }

      try {
        setLoading(true)

        const { data: meetingData, error: meetingError } = await supabase
          .from('meetings')
          .select('id, meeting_title, meeting_date')
          .order('meeting_date', { ascending: false })

        if (meetingError) {
          throw meetingError
        }

        setMeetings(meetingData ?? [])

        const { data: decisionData, error: decisionError } = await supabase
          .from('decisions')
          .select(
            'id, meeting_id, agenda_title, decision_content, manager_name, related_department, due_date',
          )
          .eq('id', Number(id))
          .single()

        if (decisionError) {
          throw decisionError
        }

        const decision = decisionData as DecisionDetail

        setMeetingId(decision.meeting_id ? String(decision.meeting_id) : '')
        setAgendaTitle(decision.agenda_title)
        setDecisionContent(decision.decision_content)
        setManagerName(decision.manager_name ?? '')
        setRelatedDepartment(decision.related_department ?? '')
        setDueDate(decision.due_date ?? '')
        setErrorMessage(null)
      } catch (error) {
        console.error(error)
        setErrorMessage('의결사항 정보를 불러오는 중 오류가 발생했습니다.')
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [id])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (supabaseConfigError || !supabase || !id) {
      setErrorMessage('Supabase 연결 설정을 확인하세요.')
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

    try {
      setSaving(true)
      setErrorMessage(null)

      const { error } = await supabase
        .from('decisions')
        .update({
          meeting_id: meetingId ? Number(meetingId) : null,
          agenda_title: agendaTitle.trim(),
          decision_content: decisionContent.trim(),
          manager_name: managerName.trim() || null,
          related_department: relatedDepartment.trim() || null,
          due_date: dueDate || null,
        })
        .eq('id', Number(id))

      if (error) {
        throw error
      }

      navigate(`/decisions/${id}`)
    } catch (error) {
      console.error(error)
      setErrorMessage('의결사항 기본정보 수정 중 오류가 발생했습니다.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <p className="empty-text">의결사항 정보를 불러오는 중입니다.</p>
  }

  return (
    <div>
      <div className="page-title">
        <h2>의결사항 기본정보 수정</h2>
        <p>안건명, 의결내용, 담당자, 관련 부서, 완료 목표일을 수정합니다.</p>
      </div>

      <section className="panel">
        {errorMessage && <p className="empty-text error-text">{errorMessage}</p>}

        <form className="form" onSubmit={handleSubmit}>
          <div className="form-row">
            <label htmlFor="meetingId">관련 회의</label>
            <select
              id="meetingId"
              value={meetingId}
              onChange={(event) => setMeetingId(event.target.value)}
            >
              <option value="">회의 선택 없음</option>
              {meetings.map((meeting) => (
                <option value={meeting.id} key={meeting.id}>
                  {meeting.meeting_date} / {meeting.meeting_title}
                </option>
              ))}
            </select>
          </div>

          <div className="form-row">
            <label htmlFor="agendaTitle">안건명</label>
            <input
              id="agendaTitle"
              value={agendaTitle}
              onChange={(event) => setAgendaTitle(event.target.value)}
              placeholder="예: 후문 맘스테이션 CCTV 설치 건"
            />
          </div>

          <div className="form-row">
            <label htmlFor="decisionContent">의결내용</label>
            <textarea
              id="decisionContent"
              rows={6}
              value={decisionContent}
              onChange={(event) => setDecisionContent(event.target.value)}
              placeholder="의결된 내용을 입력하세요."
            />
          </div>

          <div className="form-row">
            <label htmlFor="managerName">담당자</label>
            <input
              id="managerName"
              value={managerName}
              onChange={(event) => setManagerName(event.target.value)}
              placeholder="예: 관리소장, 시설과장, 입대의 회장"
            />
          </div>

          <div className="form-row">
            <label htmlFor="relatedDepartment">관련 부서</label>
            <input
              id="relatedDepartment"
              value={relatedDepartment}
              onChange={(event) => setRelatedDepartment(event.target.value)}
              placeholder="예: 관리사무소, 시설팀, 경리과"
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

          <div className="form-actions">
            <button
              type="button"
              className="secondary-button"
              onClick={() => navigate(`/decisions/${id}`)}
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

export default DecisionEditPage