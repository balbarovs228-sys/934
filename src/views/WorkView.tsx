import { useLifeOs } from "../store";

function rub(n: number) {
  return n.toLocaleString("ru-RU") + " ₽";
}

export function WorkView() {
  const shift = useLifeOs((s) => s.shift);

  return (
    <div className="split">
      <div className="banner">
        Серьёзный блок. Аналитика смены из sklad-vs-ozon
        {shift.sample ? " (демо-снимок)" : ""}.
      </div>

      <section className="panel serious">
        <div className="section-label">02 · работа · смена</div>
        <h2>Продажи и сборка</h2>
        <p className="sub">
          Обновлено{" "}
          {new Date(shift.updatedAt).toLocaleTimeString("ru-RU", {
            hour: "2-digit",
            minute: "2-digit",
          })}
        </p>

        <div className="metric-row">
          <div className="metric">
            <div className="k">Заказы</div>
            <div className="v">{shift.today.orders}</div>
          </div>
          <div className="metric">
            <div className="k">Собрано</div>
            <div className="v">{shift.today.assembled}</div>
          </div>
          <div className="metric">
            <div className="k">Отправления</div>
            <div className="v">{shift.today.shipments}</div>
          </div>
          <div className="metric">
            <div className="k">Выручка</div>
            <div className="v">{rub(shift.today.revenue)}</div>
          </div>
          <div className="metric">
            <div className="k">Ср. сборка</div>
            <div className="v">{shift.today.avgAssembleMin} м</div>
          </div>
          <div className="metric">
            <div className="k">Просрочено</div>
            <div className="v">{shift.today.overdue}</div>
          </div>
        </div>
      </section>

      <div className="grid-2">
        <section className="panel serious">
          <div className="section-label">Воронка смены</div>
          <div className="funnel">
            {shift.funnel.map((f) => (
              <div key={f.label} className={`funnel-item ${f.tone}`}>
                <span>{f.label}</span>
                <strong>{f.value}</strong>
              </div>
            ))}
          </div>
        </section>

        <section className="panel serious">
          <div className="section-label">Топ SKU</div>
          <div className="list">
            {shift.topSku.map((s) => (
              <div className="row-card" key={s.name}>
                <div>
                  <div>{s.name}</div>
                  <div className="sub" style={{ margin: 0 }}>
                    доля {(s.share * 100).toFixed(0)}%
                  </div>
                </div>
                <strong>{s.qty}</strong>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
