const summaryCards = [
  { title: '금월 접수 민원', value: 0, unit: '건' },
  { title: '미처리 민원', value: 0, unit: '건' },
  { title: '진행 중 의결사항', value: 0, unit: '건' },
  { title: '지연 의결사항', value: 0, unit: '건' },
]

function DashboardPage() {
  return (
    <div>
      <div className="page-title">
        <h2>대시보드</h2>
        <p>민원과 입대의 의결사항의 주요 현황을 확인합니다.</p>
      </div>

      <div className="card-grid">
        {summaryCards.map((card) => (
          <section className="summary-card" key={card.title}>
            <span>{card.title}</span>
            <strong>
              {card.value}
              <small>{card.unit}</small>
            </strong>
          </section>
        ))}
      </div>

      <section className="panel">
        <div className="panel-header">
          <h3>최근 접수 민원</h3>
        </div>
        <p className="empty-text">아직 등록된 민원이 없습니다.</p>
      </section>

      <section className="panel">
        <div className="panel-header">
          <h3>진행 중 의결사항</h3>
        </div>
        <p className="empty-text">아직 등록된 의결사항이 없습니다.</p>
      </section>
    </div>
  )
}

export default DashboardPage