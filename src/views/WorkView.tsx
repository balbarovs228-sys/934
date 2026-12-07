import { useLifeOs } from "../store";
import { formatMinutes } from "../lib/dates";

export function WorkView() {
  const work = useLifeOs((s) => s.work);
  const today = useLifeOs((s) => {
    const keys = Object.keys(s.days).sort();
    return s.days[keys[keys.length - 1]];
  });
  const logTodayHit = useLifeOs((s) => s.logTodayHit);

  return (
    <div className="grid-main">
      <section className="panel">
        <div className="section-label">Блок 02 · работа</div>
        <h2>Рабочий HUD</h2>
        <p className="sub">Фокус смены и то, что нельзя потерять из виду.</p>

        <div className="reward" style={{ marginBottom: 12 }}>
          <div className="title">Фокус сегодня</div>
          <div className="detail">{work.focus}</div>
        </div>

        <div className="section-label">Открытые задачи</div>
        <div className="task-list">
          {work.openTasks.map((task) => (
            <div className="task" key={task}>
              {task}
            </div>
          ))}
        </div>
      </section>

      <section className="panel">
        <div className="section-label">Статистика</div>
        <h2>Сигналы</h2>
        <p className="sub">Пока без автосинка — быстрые отметки на сегодня.</p>

        <div className="stats">
          <div className="stat">
            <div className="k">Код вчера</div>
            <div className="v">{formatMinutes(work.codingMinutesYesterday)}</div>
            <div className="h">WakaTime позже</div>
          </div>
          <div className="stat">
            <div className="k">Митинги</div>
            <div className="v">{formatMinutes(work.meetingsMinutes)}</div>
            <div className="h">вчера</div>
          </div>
          <div className="stat">
            <div className="k">Код сегодня</div>
            <div className="v">{formatMinutes(today?.codingMinutes ?? 0)}</div>
            <div className="h">ручная отметка MVP</div>
          </div>
        </div>

        <div className="fields" style={{ marginTop: 16 }}>
          <div className="field">
            <label>Минуты кода сегодня</label>
            <input
              type="number"
              min={0}
              value={today?.codingMinutes ?? 0}
              onChange={(e) =>
                logTodayHit("codingMinutes", Number(e.target.value) || 0)
              }
            />
          </div>
          <div className="field">
            <label>Минуты телефона сегодня</label>
            <input
              type="number"
              min={0}
              value={today?.phoneMinutes ?? 0}
              onChange={(e) =>
                logTodayHit("phoneMinutes", Number(e.target.value) || 0)
              }
            />
          </div>
        </div>
      </section>
    </div>
  );
}
