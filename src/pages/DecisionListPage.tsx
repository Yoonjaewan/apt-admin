function DecisionListPage() {
  return (
    <div>
      <div className="page-title">
        <h2>의결사항 관리</h2>
        <p>입대의 의결사항의 진행상태와 진행률을 관리합니다.</p>
      </div>

      <section className="panel">
        <div className="panel-header">
          <h3>의결사항 목록</h3>
          <button className="primary-button">의결사항 등록</button>
        </div>

        <table className="data-table">
          <thead>
            <tr>
              <th>번호</th>
              <th>회의일</th>
              <th>안건명</th>
              <th>담당자</th>
              <th>진행률</th>
              <th>상태</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td colSpan={6} className="table-empty">
                등록된 의결사항이 없습니다.
              </td>
            </tr>
          </tbody>
        </table>
      </section>
    </div>
  )
}

export default DecisionListPage