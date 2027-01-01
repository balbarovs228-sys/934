import { useEffect, useState } from "react";
import "./App.css";
import { useLifeOs } from "./store";
import { HomeView } from "./views/HomeView";
import { WorkView } from "./views/WorkView";
import { LifeView } from "./views/LifeView";
import { JarvisView } from "./views/JarvisView";
import { ExpenseSheet } from "./components/ExpenseSheet";
import { nowDateLabel, nowTimeLabel } from "./lib/dates";
import { clearHealthParams, readHealthParams } from "./lib/healthImport";
import type { TabId } from "./types";

const tabs: { id: TabId; label: string }[] = [
  { id: "home", label: "Аналитика" },
  { id: "work", label: "Работа" },
  { id: "life", label: "Жизнь" },
  { id: "jarvis", label: "Jarvis" },
];

export default function App() {
  const tab = useLifeOs((s) => s.tab);
  const setTab = useLifeOs((s) => s.setTab);
  const level = useLifeOs((s) => s.level);
  const xp = useLifeOs((s) => s.xp);
  const uiMode = useLifeOs((s) => s.uiMode);
  const balance = useLifeOs((s) => s.organism.balanceRub);
  const bootstrapJarvis = useLifeOs((s) => s.bootstrapJarvis);
  const refreshOffers = useLifeOs((s) => s.refreshOffers);
  const syncCalendar = useLifeOs((s) => s.syncCalendar);
  const tickReminders = useLifeOs((s) => s.tickReminders);
  const applyHealthImport = useLifeOs((s) => s.applyHealthImport);
  const restoreLevelFourRewards = useLifeOs((s) => s.restoreLevelFourRewards);
  const restoreNote = useLifeOs((s) => s.restoreNote);
  const resetDemo = useLifeOs((s) => s.resetDemo);
  const undoReset = useLifeOs((s) => s.undoReset);
  const hasResetBackup = useLifeOs((s) => s.hasResetBackup);
  const levelNow = useLifeOs((s) => s.level);
  const [canUndoReset, setCanUndoReset] = useState(false);

  useEffect(() => {
    setCanUndoReset(hasResetBackup());
  }, [hasResetBackup, levelNow]);
  const [clock, setClock] = useState(() => ({
    date: nowDateLabel(),
    time: nowTimeLabel(),
  }));

  useEffect(() => {
    const pullHealth = () => {
      restoreLevelFourRewards();
      const incoming = readHealthParams();
      if (!incoming) return;
      applyHealthImport(incoming);
      clearHealthParams();
      setTab("home");
    };
    if (useLifeOs.persist.hasHydrated()) pullHealth();
    else useLifeOs.persist.onFinishHydration(pullHealth);

    syncCalendar();
    bootstrapJarvis();
    refreshOffers();
    tickReminders();
    const id = window.setInterval(() => {
      setClock({ date: nowDateLabel(), time: nowTimeLabel() });
      syncCalendar();
    }, 1000);
    const remId = window.setInterval(() => tickReminders(), 15_000);
    return () => {
      window.clearInterval(id);
      window.clearInterval(remId);
    };
  }, [applyHealthImport, bootstrapJarvis, refreshOffers, restoreLevelFourRewards, setTab, syncCalendar, tickReminders]);

  return (
    <div className={`shell mode-${uiMode}`}>
      <header className="topbar">
        <div className="brand">
          <div className="eyebrow">Life OS · Asia/Chita</div>
          <h1>Три блока жизни</h1>
          <p className="clock-line">
            <strong>{clock.time}</strong>
            <span> · {clock.date}</span>
          </p>
        </div>

        <div className="status-strip" aria-label="Статус игрока">
          <span className="pill">XP {xp}/100</span>
          <div className="level-hero">
            <div className="level-num">{level}</div>
            <div className="level-label">LEVEL</div>
          </div>
          <span className="pill warn">
            {balance.toLocaleString("ru-RU")} ₽
          </span>
          <span className="pill status-ui">UI · {uiMode}</span>
        </div>
      </header>

      {restoreNote && <div className="banner">{restoreNote}</div>}

      {tab === "home" && <HomeView />}
      {tab === "work" && <WorkView />}
      {tab === "life" && <LifeView />}
      {tab === "jarvis" && <JarvisView />}

      <div className="btn-row">
        <button
          className="btn secondary"
          onClick={() => {
            if (
              !window.confirm(
                "Сбросить прогресс? Уровень, баланс, расходы и чат Jarvis обнулятся.",
              )
            ) {
              return;
            }
            resetDemo();
            setCanUndoReset(true);
          }}
        >
          Сбросить демо
        </button>
        {canUndoReset && (
          <button
            className="btn secondary"
            onClick={() => {
              if (undoReset()) setCanUndoReset(false);
            }}
          >
            Вернуть до сброса
          </button>
        )}
      </div>

      <nav className="nav" aria-label="Разделы">
        {tabs.map((t) => (
          <button
            key={t.id}
            data-tab={t.id}
            className={tab === t.id ? "active" : ""}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </nav>

      <ExpenseSheet />
    </div>
  );
}
