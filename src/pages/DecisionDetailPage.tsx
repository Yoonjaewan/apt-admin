import type { ChangeEvent, FormEvent } from 'react'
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
  status: string
  progress_rate: number
  memo: string | null
  created_at: string
  updated_at: string
}

type DecisionHistory = {
  id: number
  previous_status: string | null
  new_status: string | null
  previous_progress_rate: number | null
  new_progress_rate: number | null
  comment: string | null
  created_at: string
}

type MeetingInfo = {
  id: number
  meeting_title: string
  meeting_date: string
  meeting_place: string | null
}

type Attachment = {
  id: number
  original_filename: string
  stored_filename: string
  file_path: string
  file_size: number | null
  mime_type: string | null
  created_at: string
}

const statusLabels: Record<string, string> = {
  waiting: '대기',
  in_progress: '진행중',
  completed: '완료',
  on_hold: '보류',
  cancelled: '취소',
}

const statusOptions = [
  { value: 'waiting', label: '대기' },
  { value: 'in_progress', label: '진행중' },
  { value: 'completed', label: '완료' },
  { value: 'on_hold', label: '보류' },
  { value: 'cancelled', label: '취소' },
]

function DecisionDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()

  const [decision, setDecision] = useState<DecisionDetail | null>(null)
  const [meeting, setMeeting] = useState<MeetingInfo | null>(null)
  const [histories, setHistories] = useState<DecisionHistory[]>([])
  const [attachments, setAttachments] = useState<Attachment[]>([])

  const [status, setStatus] = useState('waiting')
  const [progressRate, setProgressRate] = useState(0)
  const [progressComment, setProgressComment] = useState('')
  const [memo, setMemo] = useState('')

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [deletingAttachmentId, setDeletingAttachmentId] = useState<number | null>(null)
  const [deletingDecision, setDeletingDecision] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  async function loadAttachments(decisionId: number) {
    if (!supabase) {
      return
    }

    const { data, error } = await supabase
      .from('attachments')
      .select(
        'id, original_filename, stored_filename, file_path, file_size, mime_type, created_at',
      )
      .eq('target_type', 'decision')
      .eq('target_id', decisionId)
      .order('created_at', { ascending: false })

    if (error) {
      console.error(error)
      return
    }

    setAttachments(data ?? [])
  }

  useEffect(() => {
    async function loadDecision() {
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

        const { data: decisionData, error: decisionError } = await supabase
          .from('decisions')
          .select('*')
          .eq('id', Number(id))
          .single()

        if (decisionError) {
          throw decisionError
        }

        setDecision(decisionData)
        setStatus(decisionData.status)
        setProgressRate(decisionData.progress_rate)
        setMemo(decisionData.memo ?? '')

        if (decisionData.meeting_id) {
          const { data: meetingData, error: meetingError } = await supabase
            .from('meetings')
            .select('id, meeting_title, meeting_date, meeting_place')
            .eq('id', decisionData.meeting_id)
            .single()

          if (meetingError) {
            throw meetingError
          }

          setMeeting(meetingData)
        } else {
          setMeeting(null)
        }

        const { data: historyData, error: historyError } = await supabase
          .from('decision_histories')
          .select(
            'id, previous_status, new_status, previous_progress_rate, new_progress_rate, comment, created_at',
          )
          .eq('decision_id', Number(id))
          .order('created_at', { ascending: false })

        if (historyError) {
          throw historyError
        }

        setHistories(historyData ?? [])
        await loadAttachments(Number(id))
        setErrorMessage(null)
      } catch (error) {
        console.error(error)
        setErrorMessage('의결사항 상세 정보를 불러오는 중 오류가 발생했습니다.')
      } finally {
        setLoading(false)
      }
    }

    loadDecision()
  }, [id])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (supabaseConfigError || !supabase || !decision) {
      setErrorMessage('Supabase 연결 설정을 확인하세요.')
      return
    }

    if (progressRate < 0 || progressRate > 100) {
      setErrorMessage('진행률은 0부터 100 사이로 입력하세요.')
      return
    }

    try {
      setSaving(true)
      setErrorMessage(null)

      const previousStatus = decision.status
      const previousProgressRate = decision.progress_rate

      const { error: updateError } = await supabase
        .from('decisions')
        .update({
          status,
          progress_rate: progressRate,
          memo: memo.trim() || null,
        })
        .eq('id', decision.id)

      if (updateError) {
        throw updateError
      }

      const historyComment =
        progressComment.trim() || '의결사항 진행정보가 변경되었습니다.'

      const { error: historyError } = await supabase
        .from('decision_histories')
        .insert({
          decision_id: decision.id,
          previous_status: previousStatus,
          new_status: status,
          previous_progress_rate: previousProgressRate,
          new_progress_rate: progressRate,
          comment: historyComment,
        })

      if (historyError) {
        throw historyError
      }

      navigate('/decisions')
    } catch (error) {
      console.error(error)
      setErrorMessage('의결사항 진행정보 저장 중 오류가 발생했습니다.')
    } finally {
      setSaving(false)
    }
  }

  async function handleFileUpload(event: ChangeEvent<HTMLInputElement>) {
    if (supabaseConfigError || !supabase || !decision) {
      setErrorMessage('Supabase 연결 설정을 확인하세요.')
      return
    }

    const file = event.target.files?.[0]

    if (!file) {
      return
    }

    try {
      setUploading(true)
      setErrorMessage(null)

      const safeFileName = file.name.replace(/[^a-zA-Z0-9._가-힣-]/g, '_')
      const storedFileName = `${Date.now()}_${safeFileName}`
      const filePath = `decisions/${decision.id}/${storedFileName}`

      const { error: uploadError } = await supabase.storage
        .from('apt-files')
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: false,
        })

      if (uploadError) {
        throw uploadError
      }

      const { error: insertError } = await supabase.from('attachments').insert({
        target_type: 'decision',
        target_id: decision.id,
        original_filename: file.name,
        stored_filename: storedFileName,
        file_path: filePath,
        file_size: file.size,
        mime_type: file.type || null,
        is_public: false,
      })

      if (insertError) {
        throw insertError
      }

      await loadAttachments(decision.id)

      event.target.value = ''
    } catch (error) {
      console.error(error)
      setErrorMessage('첨부파일 업로드 중 오류가 발생했습니다.')
    } finally {
      setUploading(false)
    }
  }

  async function handleOpenAttachment(filePath: string) {
    if (!supabase) {
      return
    }

    const { data, error } = await supabase.storage
      .from('apt-files')
      .createSignedUrl(filePath, 60)

    if (error) {
      console.error(error)
      setErrorMessage('첨부파일을 여는 중 오류가 발생했습니다.')
      return
    }

    window.open(data.signedUrl, '_blank')
  }

  async function handleDeleteAttachment(attachment: Attachment) {
    if (supabaseConfigError || !supabase || !decision) {
      setErrorMessage('Supabase 연결 설정을 확인하세요.')
      return
    }

    const confirmed = window.confirm(
      `"${attachment.original_filename}" 파일을 삭제하시겠습니까?\n삭제한 첨부파일은 복구할 수 없습니다.`,
    )

    if (!confirmed) {
      return
    }

    try {
      setDeletingAttachmentId(attachment.id)
      setErrorMessage(null)

      const { error: storageError } = await supabase.storage
        .from('apt-files')
        .remove([attachment.file_path])

      if (storageError) {
        throw storageError
      }

      const { error: deleteError } = await supabase
        .from('attachments')
        .delete()
        .eq('id', attachment.id)

      if (deleteError) {
        throw deleteError
      }

      await loadAttachments(decision.id)
    } catch (error) {
      console.error(error)
      setErrorMessage('첨부파일 삭제 중 오류가 발생했습니다.')
    } finally {
      setDeletingAttachmentId(null)
    }
  }

  async function handleDeleteDecision() {
    if (supabaseConfigError || !supabase || !decision) {
      setErrorMessage('Supabase 연결 설정을 확인하세요.')
      return
    }

    const confirmed = window.confirm(
      `의결사항 본문을 삭제하시겠습니까?\n\n안건명: ${decision.agenda_title}\n\n첨부파일과 진행이력도 함께 삭제됩니다.\n삭제 후 복구할 수 없습니다.`,
    )

    if (!confirmed) {
      return
    }

    try {
      setDeletingDecision(true)
      setErrorMessage(null)

      const filePaths = attachments
        .map((attachment) => attachment.file_path)
        .filter((filePath) => filePath && filePath.trim() !== '')

      if (filePaths.length > 0) {
        const { error: storageError } = await supabase.storage
          .from('apt-files')
          .remove(filePaths)

        if (storageError) {
          throw storageError
        }
      }

      const { error: attachmentDeleteError } = await supabase
        .from('attachments')
        .delete()
        .eq('target_type', 'decision')
        .eq('target_id', decision.id)

      if (attachmentDeleteError) {
        throw attachmentDeleteError
      }

      const { error: historyDeleteError } = await supabase
        .from('decision_histories')
        .delete()
        .eq('decision_id', decision.id)

      if (historyDeleteError) {
        throw historyDeleteError
      }

      const { error: decisionDeleteError } = await supabase
        .from('decisions')
        .delete()
        .eq('id', decision.id)

      if (decisionDeleteError) {
        throw decisionDeleteError
      }

      alert('의결사항이 삭제되었습니다.')
      navigate('/decisions')
    } catch (error) {
      console.error(error)
      setErrorMessage(
        '의결사항 삭제 중 오류가 발생했습니다. RLS DELETE 정책 또는 연결된 데이터 제약조건을 확인하세요.',
      )
    } finally {
      setDeletingDecision(false)
    }
  }

  if (loading) {
    return <p className="empty-text">의결사항 상세 정보를 불러오는 중입니다.</p>
  }

  if (errorMessage && !decision) {
    return <p className="empty-text error-text">{errorMessage}</p>
  }

  if (!decision) {
    return <p className="empty-text">의결사항 정보를 찾을 수 없습니다.</p>
  }

  return (
    <div>
      <div className="page-title">
        <h2>의결사항 상세</h2>
        <p>입대의 의결사항의 진행상태, 진행률, 처리이력을 관리합니다.</p>
      </div>

      {errorMessage && (
        <p className="empty-text error-text">{errorMessage}</p>
      )}

      <section className="panel">
        <div className="panel-header">
          <h3>의결사항 기본정보</h3>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button
              className="primary-button"
              onClick={() => navigate(`/decisions/${decision.id}/edit`)}
              disabled={deletingDecision}
            >
              기본정보 수정
            </button>

            <button
              className="small-button danger-button"
              onClick={handleDeleteDecision}
              disabled={deletingDecision}
            >
              {deletingDecision ? '삭제 중...' : '본문 삭제'}
            </button>
          </div>
        </div>

        <div className="detail-grid">
          <div>
            <span className="detail-label">의결번호</span>
            <strong>{decision.id}</strong>
          </div>

          <div>
            <span className="detail-label">회의일자</span>
            <strong>{meeting?.meeting_date ?? '-'}</strong>
          </div>

          <div>
            <span className="detail-label">회의명</span>
            <strong>{meeting?.meeting_title ?? '-'}</strong>
          </div>

          <div>
            <span className="detail-label">담당자</span>
            <strong>{decision.manager_name ?? '-'}</strong>
          </div>

          <div>
            <span className="detail-label">관련 부서</span>
            <strong>{decision.related_department ?? '-'}</strong>
          </div>

          <div>
            <span className="detail-label">완료 목표일</span>
            <strong>{decision.due_date ?? '-'}</strong>
          </div>

          <div>
            <span className="detail-label">현재 상태</span>
            <span className={`status-badge status-${decision.status}`}>
              {statusLabels[decision.status] ?? decision.status}
            </span>
          </div>

          <div>
            <span className="detail-label">현재 진행률</span>
            <strong>{decision.progress_rate}%</strong>
          </div>

          <div>
            <span className="detail-label">최근 수정일</span>
            <strong>{decision.updated_at.slice(0, 10)}</strong>
          </div>
        </div>

        <div className="readonly-block">
          <span className="detail-label">안건명</span>
          <p>{decision.agenda_title}</p>
        </div>

        <div className="readonly-block">
          <span className="detail-label">의결내용</span>
          <p>{decision.decision_content}</p>
        </div>

        <div className="readonly-block">
          <span className="detail-label">기존 메모</span>
          <p>{decision.memo ?? '-'}</p>
        </div>
      </section>

      <section className="panel">
        <div className="panel-header">
          <h3>진행정보 수정</h3>
        </div>

        <form className="form" onSubmit={handleSubmit}>
          <div className="form-row">
            <label htmlFor="status">진행상태</label>
            <select
              id="status"
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              disabled={deletingDecision}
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
              disabled={deletingDecision}
            />
          </div>

          <div className="form-row">
            <label htmlFor="progressComment">진행내용</label>
            <textarea
              id="progressComment"
              rows={5}
              value={progressComment}
              onChange={(event) => setProgressComment(event.target.value)}
              placeholder="예: CCTV 설치 위치 검토 완료, 견적 2개 업체 접수"
              disabled={deletingDecision}
            />
          </div>

          <div className="form-row">
            <label htmlFor="memo">내부 메모</label>
            <textarea
              id="memo"
              rows={4}
              value={memo}
              onChange={(event) => setMemo(event.target.value)}
              placeholder="관리자 참고용 메모를 입력하세요."
              disabled={deletingDecision}
            />
          </div>

          <div className="form-actions">
            <button
              type="button"
              className="secondary-button"
              onClick={() => navigate('/decisions')}
              disabled={deletingDecision}
            >
              목록으로
            </button>

            <button
              type="submit"
              className="primary-button"
              disabled={saving || deletingDecision}
            >
              {saving ? '저장 중...' : '진행정보 저장'}
            </button>
          </div>
        </form>
      </section>

      <section className="panel">
        <div className="panel-header">
          <h3>첨부파일</h3>
        </div>

        <div className="file-upload-box">
          <label className="file-upload-button">
            {uploading ? '업로드 중...' : '파일 선택'}
            <input
              type="file"
              onChange={handleFileUpload}
              disabled={uploading || deletingDecision}
              hidden
            />
          </label>
          <p>회의록, 견적서, 공문, 사진, 계약서 등 관련 자료를 첨부할 수 있습니다.</p>
        </div>

        {attachments.length === 0 ? (
          <p className="empty-text">등록된 첨부파일이 없습니다.</p>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>파일명</th>
                <th>종류</th>
                <th>크기</th>
                <th>등록일</th>
                <th>열기</th>
                <th>삭제</th>
              </tr>
            </thead>
            <tbody>
              {attachments.map((attachment) => (
                <tr key={attachment.id}>
                  <td>{attachment.original_filename}</td>
                  <td>{attachment.mime_type ?? '-'}</td>
                  <td>
                    {attachment.file_size
                      ? `${Math.round(attachment.file_size / 1024)} KB`
                      : '-'}
                  </td>
                  <td>{attachment.created_at.slice(0, 10)}</td>
                  <td>
                    <button
                      className="small-button"
                      onClick={() => handleOpenAttachment(attachment.file_path)}
                      disabled={deletingDecision}
                    >
                      열기
                    </button>
                  </td>
                  <td>
                    <button
                      className="small-button danger-button"
                      onClick={() => handleDeleteAttachment(attachment)}
                      disabled={
                        deletingAttachmentId === attachment.id ||
                        deletingDecision
                      }
                    >
                      {deletingAttachmentId === attachment.id
                        ? '삭제 중'
                        : '삭제'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="panel">
        <div className="panel-header">
          <h3>진행이력</h3>
        </div>

        {histories.length === 0 ? (
          <p className="empty-text">아직 진행이력이 없습니다.</p>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>일시</th>
                <th>이전 상태</th>
                <th>변경 상태</th>
                <th>이전 진행률</th>
                <th>변경 진행률</th>
                <th>진행내용</th>
              </tr>
            </thead>
            <tbody>
              {histories.map((history) => (
                <tr key={history.id}>
                  <td>{history.created_at.slice(0, 16).replace('T', ' ')}</td>
                  <td>
                    {history.previous_status
                      ? statusLabels[history.previous_status] ??
                        history.previous_status
                      : '-'}
                  </td>
                  <td>
                    {history.new_status
                      ? statusLabels[history.new_status] ?? history.new_status
                      : '-'}
                  </td>
                  <td>
                    {history.previous_progress_rate !== null
                      ? `${history.previous_progress_rate}%`
                      : '-'}
                  </td>
                  <td>
                    {history.new_progress_rate !== null
                      ? `${history.new_progress_rate}%`
                      : '-'}
                  </td>
                  <td>{history.comment ?? '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  )
}

export default DecisionDetailPage