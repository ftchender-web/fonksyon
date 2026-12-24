import { ChevronLeft, ChevronRight, Plus, Target } from "lucide-react";
import { useState } from "react";
import { useApp } from "../App";
import { catFor, COLORS } from "../lib/catalog";
import { addMonths, monthKey, monthLabel, MONTHS, relativeDay, today } from "../lib/date";
import { money } from "../lib/format";
import { goalSaved, monthTotals, totalSaved } from "../lib/stats";
import { actions, useStore } from "../lib/store";
import type { Tx } from "../lib/types";
import { Empty, Segmented } from "../components/ui";
import { Amount } from "./Dashboard";

export function Money() {
  const s = useStore();
  const { open } = useApp();
  const cur = s.settings.currency;
  const thisMonth = monthKey(today());
  const [month, setMonth] = useState(thisMonth);
  const [filter, setFilter] = useState<"all" | "expense" | "income" | "saving">("all");
  const mt = monthTotals(s.txs, month);
  const budget = s.settings.budget;
  const monthTxs = s.txs.filter((t) => monthKey(t.date) === month && (filter === "all" || t.type === filter));

  const history = Array.from({ length: 6 }, (_, i) => {
    const m = addMonths(month, i - 5);
    const x = monthTotals(s.txs, m);
    return { m, ...x };
  });
  const maxH = Math.max(1, ...history.map((h) => Math.max(h.expense, h.saving)));

  const byDay = new Map<string, Tx[]>();
  for (const t of monthTxs) {
    const l = byDay.get(t.date) ?? [];
    l.push(t);
    byDay.set(t.date, l);
  }

  return (
    <div className="screen">
      <header className="page-head reveal" style={{ ["--i" as string]: 0 }}>
        <div>
          <p className="eyebrow">Depans & epay</p>
          <h1 className="display">Lajan</h1>
        </div>
        <button className="btn btn-round" onClick={() => open({ type: "tx", txType: "expense" })} aria-label="Nouvo depans">
          <Plus size={22} />
        </button>
      </header>

      <div className="month-nav reveal" style={{ ["--i" as string]: 1 }}>
        <button className="icon-btn" onClick={() => setMonth(addMonths(month, -1))} aria-label="Mwa pase">
          <ChevronLeft size={18} />
        </button>
        <strong>{monthLabel(month)}</strong>
        <button className="icon-btn" onClick={() => setMonth(addMonths(month, 1))} disabled={month >= thisMonth} aria-label="Mwa pwochen">
          <ChevronRight size={18} />
        </button>
      </div>

      <section className="balance reveal" style={{ ["--i" as string]: 2 }}>
        <p className="eyebrow on-ink">Sa k rete</p>
        <Amount n={mt.balance} cur={cur} size="lg" />
        <div className="balance-grid">
          <div>
            <span className="lg-dot t-income" /> Antre
            <b>{money(mt.income, cur)}</b>
          </div>
          <div>
            <span className="lg-dot t-expense" /> Depans
            <b>{money(mt.expense, cur)}</b>
          </div>
          <div>
            <span className="lg-dot t-saving" /> Epay
            <b>{money(mt.saving, cur)}</b>
          </div>
        </div>
        {budget > 0 && (
          <div className="budget">
            <div className="budget-top">
              <span>Bidjè</span>
              <span>
                {money(mt.expense, cur)} / {money(budget, cur)}
              </span>
            </div>
            <div className={`meter on-ink ${mt.expense > budget ? "over" : ""}`}>
              <i style={{ transform: `scaleX(${Math.min(1, mt.expense / budget)})` }} />
            </div>
          </div>
        )}
      </section>

      <section className="block reveal" style={{ ["--i" as string]: 3 }}>
        <div className="block-head">
          <h2>6 dènye mwa</h2>
          <div className="legend">
            <span>
              <i className="lg-dot t-expense" /> Depans
            </span>
            <span>
              <i className="lg-dot t-saving" /> Epay
            </span>
          </div>
        </div>
        <div className="hist">
          {history.map((h) => (
            <button key={h.m} className={`hist-col ${h.m === month ? "is-on" : ""}`} onClick={() => setMonth(h.m)}>
              <div className="hist-bars">
                <i className="t-expense" style={{ transform: `scaleY(${h.expense / maxH})` }} />
                <i className="t-saving" style={{ transform: `scaleY(${h.saving / maxH})` }} />
              </div>
              <span>{MONTHS[Number(h.m.slice(5)) - 1].slice(0, 3)}</span>
            </button>
          ))}
        </div>
      </section>

      {mt.cats.length > 0 && (
        <section className="block reveal" style={{ ["--i" as string]: 4 }}>
          <div className="block-head">
            <h2>Pa kategori</h2>
          </div>
          <ul className="cat-bars">
            {mt.cats.map(([id, v]) => {
              const c = catFor("expense", id);
              return (
                <li key={id}>
                  <div className="cat-bar-top">
                    <span>
                      <c.icon size={15} /> {c.label}
                    </span>
                    <b>
                      {money(v, cur)} <small className="muted">{Math.round((v / mt.expense) * 100)}%</small>
                    </b>
                  </div>
                  <div className="meter thin">
                    <i style={{ transform: `scaleX(${v / mt.cats[0][1]})` }} />
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section className="block reveal" style={{ ["--i" as string]: 5 }}>
        <div className="block-head">
          <h2>Objektif epay</h2>
          <button className="link-btn" onClick={() => open({ type: "goal" })}>
            <Plus size={15} /> Nouvo
          </button>
        </div>
        <p className="muted small saved-total">Total sou kote: {money(totalSaved(s.txs), cur)}</p>
        {s.goals.length === 0 ? (
          <button className="ghost-card" onClick={() => open({ type: "goal" })}>
            <strong>Bay epay ou yon rezon.</strong>
            <span>Kreye yon objektif — telefòn, lekòl, vwayaj… →</span>
          </button>
        ) : (
          <ul className="goals">
            {s.goals.map((g) => {
              const v = goalSaved(s.txs, g.id);
              const r = Math.min(1, v / g.target);
              return (
                <li key={g.id} className="goal" style={{ ["--gc" as string]: COLORS[g.color]?.v }}>
                  <button className="goal-main" onClick={() => open({ type: "goal", goal: g })}>
                    <div className="goal-top">
                      <span className="goal-icon">
                        <Target size={16} />
                      </span>
                      <strong>{g.name}</strong>
                      <span className="goal-pct">{Math.round(r * 100)}%</span>
                    </div>
                    <div className="meter">
                      <i style={{ transform: `scaleX(${r})` }} />
                    </div>
                    <p className="muted small">
                      {money(v, cur)} sou {money(g.target, cur)}
                      {v < g.target ? ` · manke ${money(g.target - v, cur)}` : " · objektif rive!"}
                    </p>
                  </button>
                  <button className="btn btn-small" onClick={() => open({ type: "tx", txType: "saving", goalId: g.id })}>
                    + Mete
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="block reveal" style={{ ["--i" as string]: 6 }}>
        <div className="block-head">
          <h2>Mouvman</h2>
        </div>
        <Segmented
          value={filter}
          onChange={setFilter}
          options={[
            { value: "all", label: "Tout" },
            { value: "expense", label: "Depans" },
            { value: "income", label: "Antre" },
            { value: "saving", label: "Epay" },
          ]}
        />
        {monthTxs.length === 0 ? (
          <Empty title={`Anyen pou ${monthLabel(month)}.`}>
            <p>Chak goud ou note se yon goud ou kontwole.</p>
            <button className="btn btn-primary" onClick={() => open({ type: "tx", txType: "expense" })}>
              Note yon depans
            </button>
          </Empty>
        ) : (
          [...byDay.entries()].map(([d, list]) => (
            <div key={d} className="tx-day">
              <h4>
                {relativeDay(d)}
                <span>{money(list.reduce((a, t) => a + (t.type === "expense" ? -t.amount : t.type === "income" ? t.amount : 0), 0), cur)}</span>
              </h4>
              <ul className="tx-list">
                {list.map((t) => (
                  <TxRow key={t.id} t={t} />
                ))}
              </ul>
            </div>
          ))
        )}
      </section>
    </div>
  );
}

function TxRow({ t }: { t: Tx }) {
  const s = useStore();
  const cur = s.settings.currency;
  const c = catFor(t.type, t.category);
  const goal = t.goalId ? s.goals.find((g) => g.id === t.goalId) : null;
  const sign = t.type === "expense" ? "−" : "+";
  return (
    <li className={`tx t-${t.type}`}>
      <span className="tx-icon">
        <c.icon size={17} />
      </span>
      <div className="tx-main">
        <strong>{t.note || (t.type === "saving" ? goal?.name ?? "Epay" : c.label)}</strong>
        <span className="muted small">{t.type === "saving" ? (goal ? "Epay · objektif" : "Epay jeneral") : c.label}</span>
      </div>
      <b className="tx-amt">
        {sign}
        {money(t.amount, cur)}
      </b>
      <button
        className="tx-del"
        onClick={() => {
          if (confirm("Efase mouvman sa a?")) actions.deleteTx(t.id);
        }}
        aria-label="Efase"
      >
        ×
      </button>
    </li>
  );
}
