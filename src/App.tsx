import { useEffect } from "react";
import "./App.css";
import { useLifeOs } from "./store";
import { RaidView } from "./views/RaidView";
import { WorkView } from "./views/WorkView";
import { LifeView } from "./views/LifeView";
import { JarvisView } from "./views/JarvisView";
import type { TabId } from "./types";

const tabs: { id: TabId; label: string }[] = [
  { id: "raid", label: "Рейд" },
  { id: "work", label: "Работа" },
  { id: "life", label: "Жизнь" },
  { id: "jarvis", label: "Jarvis" },
];

export default function App() {
  const tab = useLifeOs((s) => s.tab);
  const setTab = useLifeOs((s) => s.setTab);
  const level = useLifeOs((s) => s.level);
  const xp = useLifeOs((s) => s.xp);
  const campaign = useLifeOs((s) => s.campaign);
  const ensureDays = useLifeOs((s) => s.ensureDays);
  const bootstrapJarvis = useLifeOs((s) => s.bootstrapJarvis);
  const resetDemo = useLifeOs((s) => s.resetDemo);
  const sampleData = useLifeOs((s) => s.sampleData);

  useEffect(() => {
    ensureDays();
    bootstrapJarvis();
  }, [ensureDays, bootstrapJarvis]);

  return (
    <div className="shell">
      <header className="topbar">
        <div className="brand">
          <div className="eyebrow">Personal operating system</div>
          <h1>Life OS</h1>
          <p>
            Три блока жизни, награда временем и вещами, кампания «Китай», Jarvis
            на связи.
          </p>
        </div>
        <div className="meta">
          <span className="pill good">LVL {level}</span>
          <span className="pill">XP {xp}/100</span>
          <span className="pill warn">
            Фонд {campaign.currentRub.toLocaleString("ru-RU")} ₽
          </span>
          {sampleData && <span className="pill">sample data</span>}
        </div>
      </header>

      {tab === "raid" && <RaidView />}
      {tab === "work" && <WorkView />}
      {tab === "life" && <LifeView />}
      {tab === "jarvis" && <JarvisView />}

      <div className="btn-row" style={{ marginTop: 18 }}>
        <button className="btn secondary" onClick={resetDemo}>
          Сбросить демо-данные
        </button>
      </div>

      <nav className="nav" aria-label="Разделы Life OS">
        {tabs.map((t) => (
          <button
            key={t.id}
            className={tab === t.id ? "active" : ""}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </nav>
    </div>
  );
}
