function MeetingListPage() {
  return (
    <div>
      <div className="page-title">
        <h2>회의 관리</h2>
        <p>입주자대표회의 회의 정보를 등록하고 관리합니다.</p>
      </div>

      <section className="panel">
        <div className="panel-header">
          <h3>회의 목록</h3>
          <button className="primary-button">회의 등록</button>
        </div>

        <table className="data-table">
          <thead>
            <tr>
              <th>번호</th>
              <th>회의일자</th>
              <th>회의명</th>
              <th>장소</th>
              <th>의결사항 수</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td colSpan={5} className="table-empty">
                등록된 회의가 없습니다.
              </td>
            </tr>
          </tbody>
        </table>
      </section>
    </div>
  )
}

export default MeetingListPage