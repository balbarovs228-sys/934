import { useState } from "react";
import { useLifeOs } from "../store";
import type { ExpenseCategory } from "../types";

const cats: ExpenseCategory[] = [
  "еда",
  "транспорт",
  "себе",
  "дом",
  "здоровье",
  "другое",
];

export function ExpenseSheet() {
  const open = useLifeOs((s) => s.expenseSheetOpen);
  const closeExpenseSheet = useLifeOs((s) => s.closeExpenseSheet);
  const addExpense = useLifeOs((s) => s.addExpense);
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState(300);
  const [category, setCategory] = useState<ExpenseCategory>("еда");
  const [planned, setPlanned] = useState(false);

  if (!open) return null;

  return (
    <div className="sheet-backdrop" onClick={closeExpenseSheet}>
      <div
        className="sheet"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="Быстрый расход"
      >
        <div className="notch" />
        <div className="section-label">Уведомление · кошелёк</div>
        <h2 style={{ marginTop: 0 }}>Новый расход</h2>
        <p className="sub">Как шторка на телефоне: вбил и закрыл.</p>

        <div className="fields">
          <div className="field" style={{ gridColumn: "1 / -1" }}>
            <label>Название</label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Кофе / такси / продукты"
              autoFocus
            />
          </div>
          <div className="field">
            <label>Сумма ₽</label>
            <input
              type="number"
              min={1}
              value={amount}
              onChange={(e) => setAmount(Number(e.target.value) || 0)}
            />
          </div>
          <div className="field">
            <label>Категория</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
            >
              {cats.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        <label
          style={{
            display: "flex",
            gap: 8,
            alignItems: "center",
            marginTop: 12,
            color: "var(--muted)",
          }}
        >
          <input
            type="checkbox"
            checked={planned}
            onChange={(e) => setPlanned(e.target.checked)}
          />
          Планируемый расход (не списывать с баланса сейчас)
        </label>

        <div className="btn-row">
          <button className="btn secondary" onClick={closeExpenseSheet}>
            Отмена
          </button>
          <button
            className="btn primary"
            onClick={() => {
              addExpense({ title, amount, category, planned });
              setTitle("");
              setAmount(300);
              setPlanned(false);
            }}
          >
            Сохранить
          </button>
        </div>
      </div>
    </div>
  );
}
