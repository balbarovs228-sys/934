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

/** Digits + optional comma/dot; empty stays empty so 0 is not forced in. */
function sanitizeAmountInput(raw: string): string {
  const cleaned = raw.replace(/[^\d.,]/g, "");
  const sep = cleaned.search(/[.,]/);
  if (sep === -1) return cleaned.replace(/^0+(?=\d)/, "");
  const intPart = cleaned.slice(0, sep).replace(/^0+(?=\d)/, "");
  const frac = cleaned.slice(sep + 1).replace(/[.,]/g, "").slice(0, 2);
  return `${intPart || "0"}${cleaned[sep]}${frac}`;
}

function parseAmount(raw: string): number {
  const n = Number(raw.replace(/\s/g, "").replace(",", "."));
  return Number.isFinite(n) ? n : NaN;
}

export function ExpenseSheet() {
  const open = useLifeOs((s) => s.expenseSheetOpen);
  const kind = useLifeOs((s) => s.moneySheetKind);
  if (!open) return null;
  return <MoneySheet key={kind} />;
}

function MoneySheet() {
  const kind = useLifeOs((s) => s.moneySheetKind);
  const closeExpenseSheet = useLifeOs((s) => s.closeExpenseSheet);
  const addExpense = useLifeOs((s) => s.addExpense);
  const addIncome = useLifeOs((s) => s.addIncome);
  const openExpenseSheet = useLifeOs((s) => s.openExpenseSheet);
  const openIncomeSheet = useLifeOs((s) => s.openIncomeSheet);

  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [expenseCategory, setExpenseCategory] =
    useState<ExpenseCategory>("еда");
  const [incomeCategory, setIncomeCategory] =
    useState<IncomeCategory>("зарплата");
  const [planned, setPlanned] = useState(false);

  const isIncome = kind === "income";
  const parsed = parseAmount(amount);
  const canSave = Boolean(title.trim()) && Number.isFinite(parsed) && parsed > 0;

  const save = () => {
    if (!canSave) return;
    if (isIncome) {
      addIncome({
        title,
        amount: parsed,
        category: incomeCategory,
      });
    } else {
      addExpense({
        title,
        amount: parsed,
        category: expenseCategory,
        planned,
      });
    }
  };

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
            onClick={openIncomeSheet}
          >
            Приход
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            save();
          }}
        >
          <div className="fields" style={{ marginTop: 12 }}>
            <div className="field" style={{ gridColumn: "1 / -1" }}>
              <label>Название</label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  isIncome
                    ? "Зарплата / аванс / фриланс"
                    : "Кофе / такси / продукты"
                }
                autoFocus
              />
            </div>
            <div className="field">
              <label>Сумма ₽</label>
              <input
                type="text"
                inputMode="decimal"
                autoComplete="off"
                value={amount}
                placeholder="1500"
                onChange={(e) => setAmount(sanitizeAmountInput(e.target.value))}
                onFocus={(e) => e.target.select()}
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
            <button
              className="btn secondary"
              type="button"
              onClick={closeExpenseSheet}
            >
              Отмена
            </button>
            <button className="btn primary" type="submit" disabled={!canSave}>
              {isIncome ? "Зачислить" : "Сохранить"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
