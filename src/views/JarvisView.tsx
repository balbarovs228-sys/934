import { useEffect, useState } from "react";
import { useLifeOs } from "../store";

export function JarvisView() {
  const jarvisLog = useLifeOs((s) => s.jarvisLog);
  const askJarvis = useLifeOs((s) => s.askJarvis);
  const bootstrapJarvis = useLifeOs((s) => s.bootstrapJarvis);
  const [text, setText] = useState("");

  useEffect(() => {
    bootstrapJarvis();
  }, [bootstrapJarvis]);

  return (
    <section className="panel">
      <div className="section-label">Jarvis</div>
      <h2>Ассистент на связи</h2>
      <p className="sub">
        Утренний бриф, Китай, награды, план дня. Пока на правилах системы — без
        облачного ключа. Можно спросить: «Китай», «награда», «работа», «план».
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
          placeholder="Спроси Jarvis…"
        />
        <button className="btn primary" type="submit">
          Send
        </button>
      </form>

      <div className="btn-row">
        {["Китай", "Награда", "Работа", "План на сегодня"].map((q) => (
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
