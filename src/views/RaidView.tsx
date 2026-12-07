import { useMemo, useState } from "react";
import { useLifeOs } from "../store";
import { yesterdayKey, labelRu, formatMinutes } from "../lib/dates";
import { damagePercent, bossHpPercent } from "../lib/rules";

export function RaidView() {
  const campaign = useLifeOs((s) => s.campaign);
  const rewards = useLifeOs((s) => s.rewards);
  const days = useLifeOs((s) => s.days);
  const claimYesterday = useLifeOs((s) => s.claimYesterday);
  const sampleData = useLifeOs((s) => s.sampleData);
  const [flash, setFlash] = useState<{ ok: boolean; message: string } | null>(
    null,
  );

  const y = yesterdayKey();
  const day = days[y];
  const dmg = damagePercent(campaign.currentRub, campaign.targetRub);
  const hpLeft = bossHpPercent(campaign.currentRub, campaign.targetRub);

  const unlocked = useMemo(() => {
    if (!day) return [];
    return rewards.filter((r) => day.unlockedRewardIds.includes(r.id));
  }, [day, rewards]);

  if (!day) {
    return (
      <div className="panel">
        <h2>Рейд</h2>
        <p className="sub">Нет данных за вчера.</p>
      </div>
    );
  }

  return (
    <div className="split">
      {sampleData && (
        <div className="banner">
          Сэмпл-данные для демо: вчерашний день уже заполнен. Автосинк телефона
          подключим позже.
        </div>
      )}

      <div className="grid-main">
        <section className="panel">
          <div className="section-label">Блок 01 · аналитика + награда</div>
          <h2>Утренний рейд</h2>
          <p className="sub">
            {labelRu(day.date)} уже в системе. Смотри удар → забирай разрешение
            на время.
          </p>

          <div className="hp">
            <div className="hp-top">
              <span>BOSS · {campaign.title}</span>
              <strong>
                {dmg}% снято · HP {hpLeft}%
              </strong>
            </div>
            <div className="hp-track">
              <div className="hp-fill" style={{ width: `${hpLeft}%` }} />
            </div>
          </div>

          <div className="stats" style={{ marginTop: 16 }}>
            <div className="stat">
              <div className="k">Телефон</div>
              <div className="v">{formatMinutes(day.phoneMinutes)}</div>
              <div className="h">лимит для награды ≤ 3ч</div>
            </div>
            <div className="stat">
              <div className="k">Отжимания</div>
              <div className="v">{day.pushups}</div>
              <div className="h">тело</div>
            </div>
            <div className="stat">
              <div className="k">Чтение</div>
              <div className="v">{day.pagesRead} стр</div>
              <div className="h">разум</div>
            </div>
          </div>

          <div className="stats" style={{ marginTop: 10 }}>
            <div className="stat">
              <div className="k">Код</div>
              <div className="v">{formatMinutes(day.codingMinutes)}</div>
              <div className="h">работа / вайб</div>
            </div>
            <div className="stat">
              <div className="k">Фонд</div>
              <div className="v">+{day.fundDeposit.toLocaleString("ru-RU")} ₽</div>
              <div className="h">прямой урон боссу</div>
            </div>
            <div className="stat">
              <div className="k">Статус</div>
              <div className="v">{day.claimed ? "Claimed" : "Ready"}</div>
              <div className="h">награда за вчера</div>
            </div>
          </div>

          <div className="btn-row">
            <button
              className="btn primary"
              disabled={day.claimed}
              onClick={() => setFlash(claimYesterday())}
            >
              {day.claimed ? "Награда уже забрана" : "Забрать награду"}
            </button>
          </div>
          {flash && (
            <div className={`flash ${flash.ok ? "" : "bad"}`}>{flash.message}</div>
          )}
        </section>

        <section className="panel">
          <div className="section-label">Каталог наград</div>
          <h2>Время и вещи</h2>
          <p className="sub">
            Награда = разрешение. Дота и вайбкод — за удар. Кофемашина — за этап
            фонда.
          </p>
          <div className="reward-list">
            {rewards.map((r) => {
              const isOn =
                r.kind === "time"
                  ? day.unlockedRewardIds.includes(r.id) && day.claimed
                  : false;
              const pending =
                r.kind === "time" && day.unlockedRewardIds.includes(r.id);
              return (
                <div
                  key={r.id}
                  className={`reward ${pending || isOn ? "unlocked" : "locked"}`}
                >
                  <div className="title">{r.title}</div>
                  <div className="detail">{r.detail}</div>
                  <span className="tag">
                    {r.kind === "time"
                      ? pending
                        ? day.claimed
                          ? "можно пользоваться"
                          : "готово к claim"
                        : "закрыто"
                      : `этап фонда ${(r.fundRequired ?? 0).toLocaleString("ru-RU")} ₽`}
                  </span>
                </div>
              );
            })}
          </div>
          {unlocked.length === 0 && (
            <p className="sub" style={{ marginTop: 12, marginBottom: 0 }}>
              Вчера не хватило прогресса для time-награды. Сегодняшний удар решит
              завтрашнее утро.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
