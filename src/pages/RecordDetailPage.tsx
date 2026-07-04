import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";

type RecordRow = Record<string, any>;
type AttachmentRow = Record<string, any>;

type AttachmentFilter = {
  column: string;
  value: string;
};

type AttachmentSchemaCandidate = {
  name: string;
  filters: AttachmentFilter[];
};

type PageConfig = {
  pageTitle: string;
  tableName: string;
  entityName: "complaint" | "meeting" | "decision";
  listPath: string;
  editPath: string;
  bucketName?: string;
  labelMap?: Record<string, string>;
};

const defaultLabelMap: Record<string, string> = {
  id: "ID",
  title: "제목",
  subject: "제목",
  content: "내용",
  body: "내용",
  description: "내용",
  category: "분류",
  status: "상태",
  writer: "작성자",
  writer_name: "작성자",
  author: "작성자",
  phone: "연락처",
  location: "장소",
  meeting_date: "회의일자",
  meeting_time: "회의시간",
  decision_date: "의결일자",
  decision_result: "의결결과",
  result: "결과",
  memo: "메모",
  created_at: "등록일",
  updated_at: "수정일",
};

const hiddenKeys = new Set([
  "user_id",
  "created_by",
  "updated_by",
  "deleted_at",
]);

function formatDateTime(value: any) {
  if (!value) return "-";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);

  return date.toLocaleString("ko-KR", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatValue(key: string, value: any) {
  if (value === null || value === undefined || value === "") return "-";

  if (key.endsWith("_at") || key.includes("date")) {
    return formatDateTime(value);
  }

  if (typeof value === "object") {
    return JSON.stringify(value, null, 2);
  }

  return String(value);
}

function getRecordTitle(record: RecordRow | null) {
  if (!record) return "상세 내용";

  return (
    record.title ||
    record.subject ||
    record.name ||
    record.meeting_title ||
    record.decision_title ||
    "상세 내용"
  );
}

function getRecordContent(record: RecordRow | null) {
  if (!record) return "";

  return (
    record.content ||
    record.body ||
    record.description ||
    record.meeting_content ||
    record.decision_content ||
    ""
  );
}

function getAttachmentFileName(file: AttachmentRow) {
  return (
    file.file_name ||
    file.filename ||
    file.original_name ||
    file.original_filename ||
    file.name ||
    "첨부파일"
  );
}

function getAttachmentPath(file: AttachmentRow) {
  return (
    file.file_path ||
    file.storage_path ||
    file.path ||
    file.full_path ||
    file.object_path ||
    ""
  );
}

function getAttachmentUrl(file: AttachmentRow) {
  return (
    file.file_url ||
    file.public_url ||
    file.download_url ||
    file.url ||
    file.attachment_url ||
    ""
  );
}

function getAttachmentBucket(file: AttachmentRow, defaultBucketName: string) {
  return (
    file.bucket_name ||
    file.bucket ||
    file.storage_bucket ||
    defaultBucketName
  );
}

function getAttachmentCandidates(
  tableName: string,
  entityName: "complaint" | "meeting" | "decision",
  recordId: string
): AttachmentSchemaCandidate[] {
  const foreignKey =
    entityName === "complaint"
      ? "complaint_id"
      : entityName === "meeting"
      ? "meeting_id"
      : "decision_id";

  return [
    {
      name: `${foreignKey}`,
      filters: [{ column: foreignKey, value: recordId }],
    },
    {
      name: "target_table_target_id",
      filters: [
        { column: "target_table", value: tableName },
        { column: "target_id", value: recordId },
      ],
    },
    {
      name: "target_type_target_id",
      filters: [
        { column: "target_type", value: entityName },
        { column: "target_id", value: recordId },
      ],
    },
    {
      name: "ref_table_ref_id",
      filters: [
        { column: "ref_table", value: tableName },
        { column: "ref_id", value: recordId },
      ],
    },
    {
      name: "related_table_related_id",
      filters: [
        { column: "related_table", value: tableName },
        { column: "related_id", value: recordId },
      ],
    },
    {
      name: "entity_type_entity_id",
      filters: [
        { column: "entity_type", value: entityName },
        { column: "entity_id", value: recordId },
      ],
    },
    {
      name: "table_name_record_id",
      filters: [
        { column: "table_name", value: tableName },
        { column: "record_id", value: recordId },
      ],
    },
    {
      name: "record_type_record_id",
      filters: [
        { column: "record_type", value: entityName },
        { column: "record_id", value: recordId },
      ],
    },
    {
      name: "module_record_id",
      filters: [
        { column: "module", value: entityName },
        { column: "record_id", value: recordId },
      ],
    },
    {
      name: "record_id_only",
      filters: [{ column: "record_id", value: recordId }],
    },
    {
      name: "parent_id_only",
      filters: [{ column: "parent_id", value: recordId }],
    },
  ];
}

async function findAttachments(
  tableName: string,
  entityName: "complaint" | "meeting" | "decision",
  recordId: string
): Promise<{
  attachments: AttachmentRow[];
  schema: AttachmentSchemaCandidate | null;
}> {
  const candidates = getAttachmentCandidates(tableName, entityName, recordId);

  for (const candidate of candidates) {
    let query: any = supabase.from("attachments").select("*");

    candidate.filters.forEach((filter) => {
      query = query.eq(filter.column, filter.value);
    });

    const { data, error } = await query;

    if (!error) {
      const attachments = Array.isArray(data) ? data : [];

      attachments.sort((a, b) => {
        const aTime = a.created_at ? new Date(a.created_at).getTime() : 0;
        const bTime = b.created_at ? new Date(b.created_at).getTime() : 0;
        return bTime - aTime;
      });

      return {
        attachments,
        schema: candidate,
      };
    }
  }

  return {
    attachments: [],
    schema: null,
  };
}

async function deleteAttachmentRows(
  attachments: AttachmentRow[],
  schema: AttachmentSchemaCandidate | null
) {
  if (attachments.length > 0) {
    const ids = attachments.map((item) => item.id).filter(Boolean);

    if (ids.length > 0) {
      const { error } = await supabase
        .from("attachments")
        .delete()
        .in("id", ids);

      if (error) {
        throw new Error(`첨부파일 DB 삭제 실패: ${error.message}`);
      }

      return;
    }
  }

  if (!schema) return;

  let query: any = supabase.from("attachments").delete();

  schema.filters.forEach((filter) => {
    query = query.eq(filter.column, filter.value);
  });

  const { error } = await query;

  if (error) {
    throw new Error(`첨부파일 DB 삭제 실패: ${error.message}`);
  }
}

async function deleteStorageFiles(
  attachments: AttachmentRow[],
  defaultBucketName: string
) {
  if (attachments.length === 0) return;

  const bucketMap = new Map<string, string[]>();

  attachments.forEach((file) => {
    const path = getAttachmentPath(file);

    if (!path) return;

    const bucketName = getAttachmentBucket(file, defaultBucketName);

    if (!bucketMap.has(bucketName)) {
      bucketMap.set(bucketName, []);
    }

    bucketMap.get(bucketName)?.push(path);
  });

  for (const [bucketName, paths] of bucketMap.entries()) {
    if (paths.length === 0) continue;

    const { error } = await supabase.storage.from(bucketName).remove(paths);

    if (error) {
      console.warn("Storage 파일 삭제 오류:", error.message);
    }
  }
}

export default function RecordDetailPage({ config }: { config: PageConfig }) {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const {
    pageTitle,
    tableName,
    entityName,
    listPath,
    editPath,
    bucketName = "attachments",
    labelMap = {},
  } = config;

  const labels = useMemo(
    () => ({
      ...defaultLabelMap,
      ...labelMap,
    }),
    [labelMap]
  );

  const [record, setRecord] = useState<RecordRow | null>(null);
  const [attachments, setAttachments] = useState<AttachmentRow[]>([]);
  const [attachmentSchema, setAttachmentSchema] =
    useState<AttachmentSchemaCandidate | null>(null);

  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function loadData() {
    if (!id) {
      setErrorMessage("잘못된 접근입니다. ID가 없습니다.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setErrorMessage("");

    try {
      const { data, error } = await supabase
        .from(tableName)
        .select("*")
        .eq("id", id)
        .single();

      if (error) {
        throw new Error(error.message);
      }

      setRecord(data);

      const attachmentResult = await findAttachments(
        tableName,
        entityName,
        id
      );

      setAttachments(attachmentResult.attachments);
      setAttachmentSchema(attachmentResult.schema);
    } catch (error: any) {
      setErrorMessage(error.message || "상세 내용을 불러오지 못했습니다.");
    } finally {
      setLoading(false);
    }
  }

  async function handleOpenAttachment(file: AttachmentRow) {
    const directUrl = getAttachmentUrl(file);

    if (directUrl) {
      window.open(directUrl, "_blank", "noopener,noreferrer");
      return;
    }

    const filePath = getAttachmentPath(file);

    if (!filePath) {
      alert("첨부파일 경로를 찾을 수 없습니다.");
      return;
    }

    const fileBucketName = getAttachmentBucket(file, bucketName);

    const { data, error } = await supabase.storage
      .from(fileBucketName)
      .createSignedUrl(filePath, 60);

    if (error) {
      alert(`첨부파일 열기 실패: ${error.message}`);
      return;
    }

    window.open(data.signedUrl, "_blank", "noopener,noreferrer");
  }

  async function handleDeleteAttachment(file: AttachmentRow) {
    const confirmed = window.confirm(
      "이 첨부파일을 삭제하시겠습니까?\n삭제 후 복구할 수 없습니다."
    );

    if (!confirmed) return;

    try {
      const filePath = getAttachmentPath(file);
      const fileBucketName = getAttachmentBucket(file, bucketName);

      if (filePath) {
        const { error: storageError } = await supabase.storage
          .from(fileBucketName)
          .remove([filePath]);

        if (storageError) {
          console.warn("Storage 첨부파일 삭제 오류:", storageError.message);
        }
      }

      if (file.id) {
        const { error: dbError } = await supabase
          .from("attachments")
          .delete()
          .eq("id", file.id);

        if (dbError) {
          throw new Error(dbError.message);
        }
      }

      setAttachments((prev) => prev.filter((item) => item.id !== file.id));
      alert("첨부파일이 삭제되었습니다.");
    } catch (error: any) {
      alert(`첨부파일 삭제 실패: ${error.message}`);
    }
  }

  async function handleDeleteRecord() {
    if (!id || !record) return;

    const title = getRecordTitle(record);

    const confirmed = window.confirm(
      `[${title}] 본문을 삭제하시겠습니까?\n\n첨부파일이 있는 경우 첨부파일도 함께 삭제됩니다.\n삭제 후 복구할 수 없습니다.`
    );

    if (!confirmed) return;

    setDeleting(true);
    setErrorMessage("");

    try {
      await deleteStorageFiles(attachments, bucketName);

      await deleteAttachmentRows(attachments, attachmentSchema);

      const { error } = await supabase.from(tableName).delete().eq("id", id);

      if (error) {
        throw new Error(`본문 삭제 실패: ${error.message}`);
      }

      alert("삭제되었습니다.");
      navigate(listPath);
    } catch (error: any) {
      const message = error.message || "삭제 중 오류가 발생했습니다.";
      setErrorMessage(message);
      alert(message);
    } finally {
      setDeleting(false);
    }
  }

  if (loading) {
    return (
      <div style={styles.container}>
        <p>불러오는 중입니다...</p>
      </div>
    );
  }

  if (errorMessage && !record) {
    return (
      <div style={styles.container}>
        <h2 style={styles.title}>{pageTitle}</h2>
        <div style={styles.errorBox}>{errorMessage}</div>
        <button style={styles.secondaryButton} onClick={() => navigate(listPath)}>
          목록으로
        </button>
      </div>
    );
  }

  const content = getRecordContent(record);

  const fieldEntries = Object.entries(record || {}).filter(([key]) => {
    if (hiddenKeys.has(key)) return false;

    if (
      [
        "content",
        "body",
        "description",
        "meeting_content",
        "decision_content",
      ].includes(key)
    ) {
      return false;
    }

    return true;
  });

  return (
    <div style={styles.container}>
      <div style={styles.topArea}>
        <div>
          <h2 style={styles.title}>{pageTitle}</h2>
          <p style={styles.subTitle}>{getRecordTitle(record)}</p>
        </div>

        <div style={styles.buttonArea}>
          <button
            type="button"
            style={styles.secondaryButton}
            onClick={() => navigate(listPath)}
          >
            목록
          </button>

          <button
            type="button"
            style={styles.primaryButton}
            onClick={() => navigate(editPath.replace(":id", id || ""))}
          >
            수정
          </button>

          <button
            type="button"
            style={{
              ...styles.dangerButton,
              opacity: deleting ? 0.6 : 1,
              cursor: deleting ? "not-allowed" : "pointer",
            }}
            onClick={handleDeleteRecord}
            disabled={deleting}
          >
            {deleting ? "삭제 중..." : "본문 삭제"}
          </button>
        </div>
      </div>

      {errorMessage && <div style={styles.errorBox}>{errorMessage}</div>}

      <section style={styles.card}>
        <h3 style={styles.sectionTitle}>기본 정보</h3>

        <div style={styles.infoList}>
          {fieldEntries.map(([key, value]) => (
            <div key={key} style={styles.infoRow}>
              <div style={styles.infoLabel}>{labels[key] || key}</div>
              <div style={styles.infoValue}>{formatValue(key, value)}</div>
            </div>
          ))}
        </div>
      </section>

      <section style={styles.card}>
        <h3 style={styles.sectionTitle}>본문 내용</h3>

        <div style={styles.contentBox}>
          {content ? content : "등록된 본문 내용이 없습니다."}
        </div>
      </section>

      <section style={styles.card}>
        <h3 style={styles.sectionTitle}>첨부파일</h3>

        {attachments.length === 0 ? (
          <p style={styles.emptyText}>첨부파일이 없습니다.</p>
        ) : (
          <div style={styles.fileList}>
            {attachments.map((file) => (
              <div key={file.id || getAttachmentFileName(file)} style={styles.fileItem}>
                <span style={styles.fileName}>{getAttachmentFileName(file)}</span>

                <div style={styles.fileButtonArea}>
                  <button
                    type="button"
                    style={styles.smallButton}
                    onClick={() => handleOpenAttachment(file)}
                  >
                    열기
                  </button>

                  <button
                    type="button"
                    style={styles.smallDangerButton}
                    onClick={() => handleDeleteAttachment(file)}
                  >
                    삭제
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    maxWidth: "1000px",
    margin: "0 auto",
    padding: "24px",
  },
  topArea: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: "16px",
    marginBottom: "20px",
  },
  title: {
    margin: 0,
    fontSize: "24px",
    fontWeight: 700,
  },
  subTitle: {
    margin: "8px 0 0",
    color: "#666",
  },
  buttonArea: {
    display: "flex",
    gap: "8px",
    flexWrap: "wrap",
  },
  card: {
    backgroundColor: "#fff",
    border: "1px solid #ddd",
    borderRadius: "10px",
    padding: "20px",
    marginBottom: "18px",
  },
  sectionTitle: {
    margin: "0 0 14px",
    fontSize: "18px",
    fontWeight: 700,
  },
  infoList: {
    display: "flex",
    flexDirection: "column",
    gap: "10px",
  },
  infoRow: {
    display: "grid",
    gridTemplateColumns: "160px 1fr",
    gap: "12px",
    paddingBottom: "8px",
    borderBottom: "1px solid #eee",
  },
  infoLabel: {
    fontWeight: 600,
    color: "#333",
  },
  infoValue: {
    color: "#222",
    whiteSpace: "pre-wrap",
    wordBreak: "break-word",
  },
  contentBox: {
    minHeight: "140px",
    padding: "14px",
    border: "1px solid #eee",
    borderRadius: "8px",
    backgroundColor: "#fafafa",
    lineHeight: 1.7,
    whiteSpace: "pre-wrap",
    wordBreak: "break-word",
  },
  emptyText: {
    margin: 0,
    color: "#777",
  },
  fileList: {
    display: "flex",
    flexDirection: "column",
    gap: "10px",
  },
  fileItem: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "12px",
    padding: "10px 12px",
    border: "1px solid #eee",
    borderRadius: "8px",
    backgroundColor: "#fafafa",
  },
  fileName: {
    wordBreak: "break-all",
  },
  fileButtonArea: {
    display: "flex",
    gap: "6px",
    flexShrink: 0,
  },
  primaryButton: {
    border: "none",
    borderRadius: "8px",
    padding: "10px 14px",
    backgroundColor: "#2563eb",
    color: "#fff",
    fontWeight: 600,
    cursor: "pointer",
  },
  secondaryButton: {
    border: "1px solid #ccc",
    borderRadius: "8px",
    padding: "10px 14px",
    backgroundColor: "#fff",
    color: "#222",
    fontWeight: 600,
    cursor: "pointer",
  },
  dangerButton: {
    border: "none",
    borderRadius: "8px",
    padding: "10px 14px",
    backgroundColor: "#dc2626",
    color: "#fff",
    fontWeight: 700,
  },
  smallButton: {
    border: "1px solid #ccc",
    borderRadius: "6px",
    padding: "6px 10px",
    backgroundColor: "#fff",
    cursor: "pointer",
  },
  smallDangerButton: {
    border: "none",
    borderRadius: "6px",
    padding: "6px 10px",
    backgroundColor: "#dc2626",
    color: "#fff",
    cursor: "pointer",
  },
  errorBox: {
    border: "1px solid #fecaca",
    backgroundColor: "#fef2f2",
    color: "#991b1b",
    borderRadius: "8px",
    padding: "12px",
    marginBottom: "16px",
  },
};