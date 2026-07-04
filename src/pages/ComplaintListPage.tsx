function ComplaintListPage() {
  return (
    <div>
      <div className="page-title">
        <h2>민원 관리</h2>
        <p>입주민 민원을 등록하고 처리상태를 관리합니다.</p>
      </div>

      <section className="panel">
        <div className="panel-header">
          <h3>민원 목록</h3>
          <button className="primary-button">민원 등록</button>
        </div>

        <table className="data-table">
          <thead>
            <tr>
              <th>번호</th>
              <th>접수일</th>
              <th>유형</th>
              <th>제목</th>
              <th>상태</th>
              <th>담당자</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td colSpan={6} className="table-empty">
                등록된 민원이 없습니다.
              </td>
            </tr>
          </tbody>
        </table>
      </section>
    </div>
  )
}

export default ComplaintListPage