import { useEffect, useState } from "react";
import { useLifeOs } from "../store";
import {
  DEFAULT_SKLAD_URL,
  loadSkladConfig,
  saveSkladConfig,
} from "../lib/skladClient";
import { APP_TZ } from "../lib/dates";

function rub(n: number) {
  return n.toLocaleString("ru-RU") + " ₽";
}

export function WorkView() {
  const shift = useLifeOs((s) => s.shift);
  const syncing = useLifeOs((s) => s.skladSyncing);
  const lastSync = useLifeOs((s) => s.skladLastSyncAt);
  const lastError = useLifeOs((s) => s.skladLastError);
  const syncSklad = useLifeOs((s) => s.syncSklad);

  const [url, setUrl] = useState(DEFAULT_SKLAD_URL);
  const [token, setToken] = useState("");
  const [flash, setFlash] = useState<string | null>(null);

  useEffect(() => {
    const cfg = loadSkladConfig();
    setUrl(cfg.url);
    setToken(cfg.token);
  }, []);

  const onSync = async () => {
    const cfg = { url, token };
    saveSkladConfig(cfg);
    const res = await syncSklad(cfg);
    setFlash(res.message);
  };

  return (
    <div className="split">
      <div className="banner">
        Синк смен с sklad-vs-ozon. Прод сейчас за логином — нужен endpoint{" "}
        <code>/api/life-os/shift</code> или токен. Токен хранится только в этом
        браузере.
      </div>

      <section className="panel serious">
        <div className="section-label">02 · работа · синхронизация</div>
        <h2>sklad-vs-ozon</h2>
        <p className="sub">
          Источник смены · часовой пояс Life OS: {APP_TZ}
        </p>

        <div className="fields">
          <div className="field" style={{ gridColumn: "1 / -1" }}>
            <label>URL аналитики JSON</label>
            <input
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder={DEFAULT_SKLAD_URL}
            />
          </div>
          <div className="field" style={{ gridColumn: "1 / -1" }}>
            <label>Токен (если нужен)</label>
            <input
              type="password"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="Bearer / API key — не обязателен для публичного API"
              autoComplete="off"
            />
          </div>
        </div>

        <div className="btn-row">
          <button className="btn primary" disabled={syncing} onClick={onSync}>
            {syncing ? "Синк…" : "Синхронизировать смену"}
          </button>
        </div>

        <p className="sub" style={{ marginTop: 12, marginBottom: 0 }}>
          Последний синк:{" "}
          {lastSync
            ? new Date(lastSync).toLocaleString("ru-RU", {
                timeZone: APP_TZ,
              })
            : "ещё не было"}
          {shift.sample ? " · sample" : " · live"}
        </p>
        {(flash || lastError) && (
          <div className={`flash ${lastError && !flash?.startsWith("Синк ok") ? "bad" : ""}`}>
            {flash || lastError}
          </div>
        )}
      </section>

      <section className="panel serious">
        <div className="section-label">Смена</div>
        <h2>Продажи и сборка</h2>
        <p className="sub">
          Обновлено{" "}
          {new Date(shift.updatedAt).toLocaleString("ru-RU", {
            timeZone: APP_TZ,
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
            day: "numeric",
            month: "short",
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
            {shift.funnel.length === 0 && (
              <p className="sub">Нет данных — нажми синк.</p>
            )}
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
            {shift.topSku.length === 0 && (
              <p className="sub">Нет данных — нажми синк.</p>
            )}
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
