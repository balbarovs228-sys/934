import { useEffect, useState } from "react";
import { useLifeOs } from "../store";

export function JarvisView() {
  const jarvisLog = useLifeOs((s) => s.jarvisLog);
  const askJarvis = useLifeOs((s) => s.askJarvis);
  const bootstrapJarvis = useLifeOs((s) => s.bootstrapJarvis);
  const uiMode = useLifeOs((s) => s.uiMode);
  const [text, setText] = useState("");

  useEffect(() => {
    bootstrapJarvis();
  }, [bootstrapJarvis]);

  return (
    <section className="panel">
      <div className="section-label">Jarvis · агент в приложении</div>
      <h2>Может менять интерфейс</h2>
      <p className="sub">
        Текущий режим UI: <strong>{uiMode}</strong>. Скажи «сон», «работа»,
        «жизнь», «награда», «финансы» или «сброс».
      </p>

      <div className="jarvis-log">
        {jarvisLog.map((m, i) => (
          <div key={`${m.at}-${i}`} className={`bubble ${m.role}`}>
            <div className="who">{m.role === "jarvis" ? "Jarvis" : "You"}</div>
            <div>{m.text}</div>
          </div>
        ))}
      </div>

      <form
        className="composer"
        onSubmit={(e) => {
          e.preventDefault();
          askJarvis(text);
          setText("");
        }}
      >
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Скажи Jarvis…"
        />
        <button className="btn primary" type="submit">
          Send
        </button>
      </form>

      <div className="btn-row">
        {["Сон", "Работа", "Жизнь", "Награда", "Финансы", "Сброс"].map((q) => (
          <button
            key={q}
            type="button"
            className="btn secondary"
            onClick={() => askJarvis(q)}
          >
            {q}
          </button>
        ))}
      </div>
    </section>
  );
}
