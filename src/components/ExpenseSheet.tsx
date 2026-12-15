import { useState } from "react";
import { useLifeOs } from "../store";
import type { ExpenseCategory, IncomeCategory } from "../types";

const expenseCats: ExpenseCategory[] = [
  "еда",
  "транспорт",
  "себе",
  "дом",
  "здоровье",
  "другое",
];

const incomeCats: IncomeCategory[] = [
  "зарплата",
  "подработка",
  "подарок",
  "возврат",
  "другое",
];

export function ExpenseSheet() {
  const open = useLifeOs((s) => s.expenseSheetOpen);
  const kind = useLifeOs((s) => s.moneySheetKind);
  const closeExpenseSheet = useLifeOs((s) => s.closeExpenseSheet);
  const addExpense = useLifeOs((s) => s.addExpense);
  const addIncome = useLifeOs((s) => s.addIncome);
  const openExpenseSheet = useLifeOs((s) => s.openExpenseSheet);
  const openIncomeSheet = useLifeOs((s) => s.openIncomeSheet);

  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState(kind === "income" ? 50000 : 300);
  const [expenseCategory, setExpenseCategory] =
    useState<ExpenseCategory>("еда");
  const [incomeCategory, setIncomeCategory] =
    useState<IncomeCategory>("зарплата");
  const [planned, setPlanned] = useState(false);

  if (!open) return null;

  const isIncome = kind === "income";

  return (
    <div className="sheet-backdrop" onClick={closeExpenseSheet}>
      <div
        className="sheet"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label={isIncome ? "Приход" : "Расход"}
      >
        <div className="notch" />
        <div className="section-label">Уведомление · кошелёк</div>
        <h2 style={{ marginTop: 0 }}>
          {isIncome ? "Приход денег" : "Новый расход"}
        </h2>
        <p className="sub">
          {isIncome
            ? "ЗП, подработка, подарок — сразу на баланс."
            : "Как шторка на телефоне: вбил и закрыл."}
        </p>

        <div className="btn-row" style={{ marginTop: 0 }}>
          <button
            type="button"
            className={`btn ${!isIncome ? "primary" : "secondary"}`}
            onClick={openExpenseSheet}
          >
            Расход
          </button>
          <button
            type="button"
            className={`btn ${isIncome ? "primary" : "secondary"}`}
            onClick={() => {
              openIncomeSheet();
              setAmount(50000);
              setTitle("");
            }}
          >
            Приход
          </button>
        </div>

        <div className="fields" style={{ marginTop: 12 }}>
          <div className="field" style={{ gridColumn: "1 / -1" }}>
            <label>Название</label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                isIncome ? "Зарплата / аванс / фриланс" : "Кофе / такси / продукты"
              }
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
            {isIncome ? (
              <select
                value={incomeCategory}
                onChange={(e) =>
                  setIncomeCategory(e.target.value as IncomeCategory)
                }
              >
                {incomeCats.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            ) : (
              <select
                value={expenseCategory}
                onChange={(e) =>
                  setExpenseCategory(e.target.value as ExpenseCategory)
                }
              >
                {expenseCats.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        {!isIncome && (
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
        )}

        <div className="btn-row">
          <button className="btn secondary" onClick={closeExpenseSheet}>
            Отмена
          </button>
          <button
            className="btn primary"
            onClick={() => {
              if (isIncome) {
                addIncome({
                  title,
                  amount,
                  category: incomeCategory,
                });
                setTitle("");
                setAmount(50000);
                setIncomeCategory("зарплата");
              } else {
                addExpense({
                  title,
                  amount,
                  category: expenseCategory,
                  planned,
                });
                setTitle("");
                setAmount(300);
                setPlanned(false);
              }
            }}
          >
            {isIncome ? "Зачислить" : "Сохранить"}
          </button>
        </div>
      </div>
    </div>
  );
}
