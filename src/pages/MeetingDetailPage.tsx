import type { ChangeEvent } from 'react'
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
  created_at: string
  updated_at: string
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

function MeetingDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()

  const [meeting, setMeeting] = useState<MeetingDetail | null>(null)
  const [attachments, setAttachments] = useState<Attachment[]>([])

  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [deletingAttachmentId, setDeletingAttachmentId] = useState<number | null>(null)
  const [deletingMeeting, setDeletingMeeting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  async function loadAttachments(meetingId: number) {
    if (!supabase) {
      return
    }

    const { data, error } = await supabase
      .from('attachments')
      .select(
        'id, original_filename, stored_filename, file_path, file_size, mime_type, created_at',
      )
      .eq('target_type', 'meeting')
      .eq('target_id', meetingId)
      .order('created_at', { ascending: false })

    if (error) {
      console.error(error)
      return
    }

    setAttachments(data ?? [])
  }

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
          .select('*')
          .eq('id', Number(id))
          .single()

        if (error) {
          throw error
        }

        setMeeting(data)
        await loadAttachments(Number(id))
        setErrorMessage(null)
      } catch (error) {
        console.error(error)
        setErrorMessage('회의 상세 정보를 불러오는 중 오류가 발생했습니다.')
      } finally {
        setLoading(false)
      }
    }

    loadMeeting()
  }, [id])

  async function handleFileUpload(event: ChangeEvent<HTMLInputElement>) {
    if (supabaseConfigError || !supabase || !meeting) {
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
      const filePath = `meetings/${meeting.id}/${storedFileName}`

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
        target_type: 'meeting',
        target_id: meeting.id,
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

      await loadAttachments(meeting.id)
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
    if (supabaseConfigError || !supabase || !meeting) {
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

      await loadAttachments(meeting.id)
    } catch (error) {
      console.error(error)
      setErrorMessage('첨부파일 삭제 중 오류가 발생했습니다.')
    } finally {
      setDeletingAttachmentId(null)
    }
  }

  async function handleDeleteMeeting() {
    if (supabaseConfigError || !supabase || !meeting) {
      setErrorMessage('Supabase 연결 설정을 확인하세요.')
      return
    }

    try {
      setDeletingMeeting(true)
      setErrorMessage(null)

      const { count: linkedDecisionCount, error: decisionCheckError } =
        await supabase
          .from('decisions')
          .select('id', { count: 'exact', head: true })
          .eq('meeting_id', meeting.id)

      if (decisionCheckError) {
        throw decisionCheckError
      }

      if ((linkedDecisionCount ?? 0) > 0) {
        alert(
          `이 회의에 연결된 의결사항이 ${linkedDecisionCount}건 있습니다.\n\n의결사항이 연결된 회의는 삭제할 수 없습니다.\n먼저 해당 의결사항을 삭제하거나 다른 회의로 변경한 후 다시 시도하세요.`,
        )
        return
      }

      const confirmed = window.confirm(
        `회의 본문을 삭제하시겠습니까?\n\n회의명: ${meeting.meeting_title}\n\n첨부파일도 함께 삭제됩니다.\n삭제 후 복구할 수 없습니다.`,
      )

      if (!confirmed) {
        return
      }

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
        .eq('target_type', 'meeting')
        .eq('target_id', meeting.id)

      if (attachmentDeleteError) {
        throw attachmentDeleteError
      }

      const { error: meetingDeleteError } = await supabase
        .from('meetings')
        .delete()
        .eq('id', meeting.id)

      if (meetingDeleteError) {
        throw meetingDeleteError
      }

      alert('회의가 삭제되었습니다.')
      navigate('/meetings')
    } catch (error) {
      console.error(error)
      setErrorMessage(
        '회의 삭제 중 오류가 발생했습니다. 연결된 의결사항, RLS DELETE 정책 또는 데이터 제약조건을 확인하세요.',
      )
    } finally {
      setDeletingMeeting(false)
    }
  }

  if (loading) {
    return <p className="empty-text">회의 상세 정보를 불러오는 중입니다.</p>
  }

  if (errorMessage && !meeting) {
    return <p className="empty-text error-text">{errorMessage}</p>
  }

  if (!meeting) {
    return <p className="empty-text">회의 정보를 찾을 수 없습니다.</p>
  }

  return (
    <div>
      <div className="page-title">
        <h2>회의 상세</h2>
        <p>입주자대표회의 정보와 회의록·자료 첨부파일을 관리합니다.</p>
      </div>

      {errorMessage && (
        <p className="empty-text error-text">{errorMessage}</p>
      )}

      <section className="panel">
        <div className="panel-header">
          <h3>회의 기본정보</h3>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button
              className="primary-button"
              onClick={() => navigate(`/meetings/${meeting.id}/edit`)}
              disabled={deletingMeeting}
            >
              회의 정보 수정
            </button>

            <button
              className="small-button danger-button"
              onClick={handleDeleteMeeting}
              disabled={deletingMeeting}
            >
              {deletingMeeting ? '삭제 중...' : '본문 삭제'}
            </button>
          </div>
        </div>

        <div className="detail-grid">
          <div>
            <span className="detail-label">회의번호</span>
            <strong>{meeting.id}</strong>
          </div>

          <div>
            <span className="detail-label">회의일자</span>
            <strong>{meeting.meeting_date}</strong>
          </div>

          <div>
            <span className="detail-label">회의장소</span>
            <strong>{meeting.meeting_place ?? '-'}</strong>
          </div>

          <div>
            <span className="detail-label">등록일</span>
            <strong>{meeting.created_at.slice(0, 10)}</strong>
          </div>

          <div>
            <span className="detail-label">최근 수정일</span>
            <strong>{meeting.updated_at.slice(0, 10)}</strong>
          </div>
        </div>

        <div className="readonly-block">
          <span className="detail-label">회의명</span>
          <p>{meeting.meeting_title}</p>
        </div>

        <div className="readonly-block">
          <span className="detail-label">참석자</span>
          <p>{meeting.attendees ?? '-'}</p>
        </div>

        <div className="readonly-block">
          <span className="detail-label">비고</span>
          <p>{meeting.memo ?? '-'}</p>
        </div>
      </section>

      <section className="panel">
        <div className="panel-header">
          <h3>회의 첨부파일</h3>
        </div>

        <div className="file-upload-box">
          <label className="file-upload-button">
            {uploading ? '업로드 중...' : '파일 선택'}
            <input
              type="file"
              onChange={handleFileUpload}
              disabled={uploading || deletingMeeting}
              hidden
            />
          </label>
          <p>회의록, 참석자 서명부, 공문, 검토자료 등을 첨부할 수 있습니다.</p>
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
                      disabled={deletingMeeting}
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
                        deletingMeeting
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

      <div className="form-actions">
        <button
          type="button"
          className="secondary-button"
          onClick={() => navigate('/meetings')}
          disabled={deletingMeeting}
        >
          목록으로
        </button>
      </div>
    </div>
  )
}

export default MeetingDetailPage