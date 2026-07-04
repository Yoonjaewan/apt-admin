import type { ChangeEvent, FormEvent } from 'react'
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { supabase, supabaseConfigError } from '../lib/supabaseClient'

type ComplaintDetail = {
  id: number
  category: string
  title: string
  content: string
  location: string | null
  status: string
  manager_response: string | null
  internal_memo: string | null
  due_date: string | null
  completed_at: string | null
  created_at: string
  updated_at: string
}

type ComplaintHistory = {
  id: number
  previous_status: string | null
  new_status: string | null
  comment: string | null
  created_at: string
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

const statusOptions = [
  { value: 'received', label: '접수' },
  { value: 'reviewing', label: '검토중' },
  { value: 'in_progress', label: '처리중' },
  { value: 'completed', label: '완료' },
  { value: 'rejected', label: '반려' },
  { value: 'on_hold', label: '보류' },
]

function ComplaintDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()

  const [complaint, setComplaint] = useState<ComplaintDetail | null>(null)
  const [histories, setHistories] = useState<ComplaintHistory[]>([])
  const [attachments, setAttachments] = useState<Attachment[]>([])

  const [status, setStatus] = useState('received')
  const [managerResponse, setManagerResponse] = useState('')
  const [internalMemo, setInternalMemo] = useState('')

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [deletingAttachmentId, setDeletingAttachmentId] = useState<number | null>(null)
  const [deletingComplaint, setDeletingComplaint] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  async function loadAttachments(complaintId: number) {
    if (!supabase) {
      return
    }

    const { data, error } = await supabase
      .from('attachments')
      .select(
        'id, original_filename, stored_filename, file_path, file_size, mime_type, created_at',
      )
      .eq('target_type', 'complaint')
      .eq('target_id', complaintId)
      .order('created_at', { ascending: false })

    if (error) {
      console.error(error)
      return
    }

    setAttachments(data ?? [])
  }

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
          .select('*')
          .eq('id', Number(id))
          .single()

        if (error) {
          throw error
        }

        setComplaint(data)
        setStatus(data.status)
        setManagerResponse(data.manager_response ?? '')
        setInternalMemo(data.internal_memo ?? '')

        const { data: historyData, error: historyError } = await supabase
          .from('complaint_histories')
          .select('id, previous_status, new_status, comment, created_at')
          .eq('complaint_id', Number(id))
          .order('created_at', { ascending: false })

        if (historyError) {
          throw historyError
        }

        setHistories(historyData ?? [])
        await loadAttachments(Number(id))
        setErrorMessage(null)
      } catch (error) {
        console.error(error)
        setErrorMessage('민원 상세 정보를 불러오는 중 오류가 발생했습니다.')
      } finally {
        setLoading(false)
      }
    }

    loadComplaint()
  }, [id])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (supabaseConfigError || !supabase || !complaint) {
      setErrorMessage('Supabase 연결 설정을 확인하세요.')
      return
    }

    try {
      setSaving(true)
      setErrorMessage(null)

      const previousStatus = complaint.status
      const completedAt =
        status === 'completed'
          ? complaint.completed_at ?? new Date().toISOString()
          : null

      const { error: updateError } = await supabase
        .from('complaints')
        .update({
          status,
          manager_response: managerResponse.trim() || null,
          internal_memo: internalMemo.trim() || null,
          completed_at: completedAt,
        })
        .eq('id', complaint.id)

      if (updateError) {
        throw updateError
      }

      const historyComment =
        managerResponse.trim() ||
        internalMemo.trim() ||
        '민원 처리상태가 변경되었습니다.'

      const { error: historyError } = await supabase
        .from('complaint_histories')
        .insert({
          complaint_id: complaint.id,
          previous_status: previousStatus,
          new_status: status,
          comment: historyComment,
        })

      if (historyError) {
        throw historyError
      }

      navigate('/complaints')
    } catch (error) {
      console.error(error)
      setErrorMessage('민원 처리내용 저장 중 오류가 발생했습니다.')
    } finally {
      setSaving(false)
    }
  }

  async function handleFileUpload(event: ChangeEvent<HTMLInputElement>) {
    if (supabaseConfigError || !supabase || !complaint) {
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
      const filePath = `complaints/${complaint.id}/${storedFileName}`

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
        target_type: 'complaint',
        target_id: complaint.id,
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

      await loadAttachments(complaint.id)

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
    if (supabaseConfigError || !supabase || !complaint) {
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

      await loadAttachments(complaint.id)
    } catch (error) {
      console.error(error)
      setErrorMessage('첨부파일 삭제 중 오류가 발생했습니다.')
    } finally {
      setDeletingAttachmentId(null)
    }
  }

  async function handleDeleteComplaint() {
    if (supabaseConfigError || !supabase || !complaint) {
      setErrorMessage('Supabase 연결 설정을 확인하세요.')
      return
    }

    const confirmed = window.confirm(
      `민원 본문을 삭제하시겠습니까?\n\n제목: ${complaint.title}\n\n첨부파일과 처리이력도 함께 삭제됩니다.\n삭제 후 복구할 수 없습니다.`,
    )

    if (!confirmed) {
      return
    }

    try {
      setDeletingComplaint(true)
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
        .eq('target_type', 'complaint')
        .eq('target_id', complaint.id)

      if (attachmentDeleteError) {
        throw attachmentDeleteError
      }

      const { error: historyDeleteError } = await supabase
        .from('complaint_histories')
        .delete()
        .eq('complaint_id', complaint.id)

      if (historyDeleteError) {
        throw historyDeleteError
      }

      const { error: complaintDeleteError } = await supabase
        .from('complaints')
        .delete()
        .eq('id', complaint.id)

      if (complaintDeleteError) {
        throw complaintDeleteError
      }

      alert('민원이 삭제되었습니다.')
      navigate('/complaints')
    } catch (error) {
      console.error(error)
      setErrorMessage('민원 삭제 중 오류가 발생했습니다. RLS DELETE 정책 또는 연결된 데이터 제약조건을 확인하세요.')
    } finally {
      setDeletingComplaint(false)
    }
  }

  if (loading) {
    return <p className="empty-text">민원 상세 정보를 불러오는 중입니다.</p>
  }

  if (errorMessage && !complaint) {
    return <p className="empty-text error-text">{errorMessage}</p>
  }

  if (!complaint) {
    return <p className="empty-text">민원 정보를 찾을 수 없습니다.</p>
  }

  return (
    <div>
      <div className="page-title">
        <h2>민원 상세</h2>
        <p>민원 내용을 확인하고 처리상태와 답변을 등록합니다.</p>
      </div>

      {errorMessage && (
        <p className="empty-text error-text">{errorMessage}</p>
      )}

      <section className="panel">
        <div className="panel-header">
          <h3>민원 기본정보</h3>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button
              className="primary-button"
              onClick={() => navigate(`/complaints/${complaint.id}/edit`)}
              disabled={deletingComplaint}
            >
              기본정보 수정
            </button>

            <button
              className="small-button danger-button"
              onClick={handleDeleteComplaint}
              disabled={deletingComplaint}
            >
              {deletingComplaint ? '삭제 중...' : '본문 삭제'}
            </button>
          </div>
        </div>

        <div className="detail-grid">
          <div>
            <span className="detail-label">민원번호</span>
            <strong>{complaint.id}</strong>
          </div>

          <div>
            <span className="detail-label">접수일</span>
            <strong>{complaint.created_at.slice(0, 10)}</strong>
          </div>

          <div>
            <span className="detail-label">민원 유형</span>
            <strong>
              {categoryLabels[complaint.category] ?? complaint.category}
            </strong>
          </div>

          <div>
            <span className="detail-label">현재 상태</span>
            <span className={`status-badge status-${complaint.status}`}>
              {statusLabels[complaint.status] ?? complaint.status}
            </span>
          </div>

          <div>
            <span className="detail-label">처리 목표일</span>
            <strong>{complaint.due_date ?? '-'}</strong>
          </div>

          <div>
            <span className="detail-label">완료일</span>
            <strong>
              {complaint.completed_at
                ? complaint.completed_at.slice(0, 10)
                : '-'}
            </strong>
          </div>

          <div>
            <span className="detail-label">최근 수정일</span>
            <strong>{complaint.updated_at.slice(0, 10)}</strong>
          </div>
        </div>

        <div className="readonly-block">
          <span className="detail-label">제목</span>
          <p>{complaint.title}</p>
        </div>

        <div className="readonly-block">
          <span className="detail-label">발생 위치</span>
          <p>{complaint.location ?? '-'}</p>
        </div>

        <div className="readonly-block">
          <span className="detail-label">민원 내용</span>
          <p>{complaint.content}</p>
        </div>
      </section>

      <section className="panel">
        <div className="panel-header">
          <h3>처리내용 입력</h3>
        </div>

        <form className="form" onSubmit={handleSubmit}>
          <div className="form-row">
            <label htmlFor="status">처리상태</label>
            <select
              id="status"
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              disabled={deletingComplaint}
            >
              {statusOptions.map((option) => (
                <option value={option.value} key={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div className="form-row">
            <label htmlFor="managerResponse">입주민 공개 답변</label>
            <textarea
              id="managerResponse"
              rows={5}
              value={managerResponse}
              onChange={(event) => setManagerResponse(event.target.value)}
              placeholder="입주민에게 공개할 처리내용을 입력하세요."
              disabled={deletingComplaint}
            />
          </div>

          <div className="form-row">
            <label htmlFor="internalMemo">내부 메모</label>
            <textarea
              id="internalMemo"
              rows={4}
              value={internalMemo}
              onChange={(event) => setInternalMemo(event.target.value)}
              placeholder="관리자만 확인할 내부 메모를 입력하세요."
              disabled={deletingComplaint}
            />
          </div>

          <div className="form-actions">
            <button
              type="button"
              className="secondary-button"
              onClick={() => navigate('/complaints')}
              disabled={deletingComplaint}
            >
              목록으로
            </button>

            <button
              type="submit"
              className="primary-button"
              disabled={saving || deletingComplaint}
            >
              {saving ? '저장 중...' : '처리내용 저장'}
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
              disabled={uploading || deletingComplaint}
              hidden
            />
          </label>
          <p>민원 관련 사진, 문서, 조치 전·후 자료를 첨부할 수 있습니다.</p>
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
                      disabled={deletingComplaint}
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
                        deletingComplaint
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
          <h3>처리이력</h3>
        </div>

        {histories.length === 0 ? (
          <p className="empty-text">아직 처리이력이 없습니다.</p>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>일시</th>
                <th>이전 상태</th>
                <th>변경 상태</th>
                <th>처리내용</th>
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

export default ComplaintDetailPage