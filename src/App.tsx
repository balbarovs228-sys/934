import { useEffect } from "react";
import "./App.css";
import { useLifeOs } from "./store";
import { HomeView } from "./views/HomeView";
import { WorkView } from "./views/WorkView";
import { LifeView } from "./views/LifeView";
import { JarvisView } from "./views/JarvisView";
import { ExpenseSheet } from "./components/ExpenseSheet";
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
  const resetDemo = useLifeOs((s) => s.resetDemo);

  useEffect(() => {
    bootstrapJarvis();
    refreshOffers();
  }, [bootstrapJarvis, refreshOffers]);

  return (
    <div className={`shell mode-${uiMode}`}>
      <header className="topbar">
        <div className="brand">
          <div className="eyebrow">Life OS</div>
          <h1>Три блока жизни</h1>
          <p>
            Аналитика без игровой нагрузки · серьёзная смена · игровая жизнь с
            наградами. Jarvis меняет интерфейс.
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

      {tab === "home" && <HomeView />}
      {tab === "work" && <WorkView />}
      {tab === "life" && <LifeView />}
      {tab === "jarvis" && <JarvisView />}

      <div className="btn-row">
        <button className="btn secondary" onClick={resetDemo}>
          Сбросить демо
        </button>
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
