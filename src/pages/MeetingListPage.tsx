import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase, supabaseConfigError } from '../lib/supabaseClient'

type MeetingRow = {
  id: number
  meeting_title: string
  meeting_date: string
  meeting_place: string | null
  attendees: string | null
  memo: string | null
  created_at: string
}

function MeetingListPage() {
  const navigate = useNavigate()

  const [meetings, setMeetings] = useState<MeetingRow[]>([])
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  useEffect(() => {
    async function loadMeetings() {
      if (supabaseConfigError || !supabase) {
        setErrorMessage('Supabase 연결 설정을 확인하세요.')
        setLoading(false)
        return
      }

      try {
        setLoading(true)

        const { data, error } = await supabase
          .from('meetings')
          .select(
            'id, meeting_title, meeting_date, meeting_place, attendees, memo, created_at',
          )
          .order('meeting_date', { ascending: false })

        if (error) {
          throw error
        }

        setMeetings(data ?? [])
        setErrorMessage(null)
      } catch (error) {
        console.error(error)
        setErrorMessage('회의 목록을 불러오는 중 오류가 발생했습니다.')
      } finally {
        setLoading(false)
      }
    }

    loadMeetings()
  }, [])

  return (
    <div>
      <div className="page-title">
        <h2>회의 관리</h2>
        <p>입주자대표회의 회의 정보를 등록하고 관리합니다.</p>
      </div>

      <section className="panel">
        <div className="panel-header">
          <h3>회의 목록</h3>
          <button
            className="primary-button"
            onClick={() => navigate('/meetings/new')}
          >
            회의 등록
          </button>
        </div>

        {loading && <p className="empty-text">회의 목록을 불러오는 중입니다.</p>}

        {!loading && errorMessage && (
          <p className="empty-text error-text">{errorMessage}</p>
        )}

        {!loading && !errorMessage && (
          <table className="data-table">
            <thead>
              <tr>
                <th>번호</th>
                <th>회의일자</th>
                <th>회의명</th>
                <th>장소</th>
                <th>참석자</th>
                <th>등록일</th>
                <th>관리</th>
              </tr>
            </thead>
            <tbody>
              {meetings.length === 0 ? (
                <tr>
                  <td colSpan={7} className="table-empty">
                    등록된 회의가 없습니다.
                  </td>
                </tr>
              ) : (
                meetings.map((meeting) => (
                  <tr key={meeting.id}>
                    <td>{meeting.id}</td>
                    <td>{meeting.meeting_date}</td>
                    <td>{meeting.meeting_title}</td>
                    <td>{meeting.meeting_place ?? '-'}</td>
                    <td>{meeting.attendees ?? '-'}</td>
                    <td>{meeting.created_at.slice(0, 10)}</td>
                    <td>
                      <button
                        className="small-button"
                        onClick={() => navigate(`/meetings/${meeting.id}`)}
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

export default MeetingListPage