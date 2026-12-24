import { ArrowUpRight, Flame, PiggyBank } from "lucide-react";
import { useApp } from "../App";
import { COLORS, HABIT_ICONS, catFor } from "../lib/catalog";
import { addDays, DAYS_LETTER, dow, greeting, longDate, monthKey, relativeDay, today } from "../lib/date";
import { money, moneyParts } from "../lib/format";
import { bestStreak, currentStreak, dayProgress, goalSaved, habitDone, isScheduled, monthTotals, taskBuckets, totalSaved } from "../lib/stats";
import { actions, useStore } from "../lib/store";
import { Avatar, CheckCircle, Ring } from "../components/ui";

export function Dashboard() {
  const s = useStore();
  const { open, go } = useApp();
  const t = today();
  const cur = s.settings.currency;

  const todayP = dayProgress(s, t);
  const buckets = taskBuckets(s);
  const tasksDoneToday = buckets.done.filter((x) => x.doneAt && new Date(x.doneAt).toDateString() === new Date().toDateString()).length;
  const tasksDueToday = buckets.today.length + buckets.overdue.length;
  const totalToday = todayP.total + tasksDueToday + tasksDoneToday;
  const doneToday = todayP.done + tasksDoneToday;
  const ratio = totalToday ? doneToday / totalToday : 0;

  const week = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(t, i - 6);
    return { d, ...dayProgress(s, d) };
  });
  const weekScheduled = week.reduce((a, w) => a + w.total, 0);
  const weekDone = week.reduce((a, w) => a + w.done, 0);

  const streaks = s.habits
    .map((h) => ({ h, cur: currentStreak(s, h), best: bestStreak(s, h) }))
    .sort((a, b) => b.cur - a.cur || b.best - a.best);
  const top = streaks[0];

  const month = monthKey(t);
  const mt = monthTotals(s.txs, month);
  const budget = s.settings.budget;
  const saved = totalSaved(s.txs);
  const todays = s.habits.filter((h) => isScheduled(h, t));
  const upcoming = [...buckets.overdue, ...buckets.today, ...buckets.tomorrow, ...buckets.later, ...buckets.someday].slice(0, 3);

  // 5-week consistency grid, aligned so columns are weekdays (Mon → Sun)
  const offset = (dow(t) + 6) % 7; // days since Monday
  const gridStart = addDays(t, -(offset + 28));
  const grid = Array.from({ length: 35 }, (_, i) => {
    const d = addDays(gridStart, i);
    const p = d <= t ? dayProgress(s, d) : null;
    return { d, p };
  });

  const name = s.settings.name.trim().split(/\s+/)[0];
  const heroText =
    totalToday === 0
      ? "Jounen an vid. Ajoute yon abitid oswa yon tach pou kòmanse."
      : ratio === 1
        ? "Ou fini tout sa w te gen pou fè jodi a. Bèl travay."
        : `${todayP.done} sou ${todayP.total} abitid · ${tasksDoneToday} tach fini${tasksDueToday ? ` · ${tasksDueToday} ap tann` : ""}`;

  return (
    <div className="screen dash">
      <header className="dash-head reveal" style={{ ["--i" as string]: 0 }}>
        <div>
          <p className="eyebrow">{longDate(t)}</p>
          <h1 className="display">
            {greeting()}
            {name ? "," : "."}
            {name && (
              <>
                <br />
                <em>{name}</em>
              </>
            )}
          </h1>
        </div>
        <button className="avatar-btn" onClick={() => open({ type: "settings" })} aria-label="Pwofil & paramèt">
          <Avatar name={s.settings.name} photo={s.settings.photo} size={48} />
          <i className={`sync-dot s-${s.sync.status} ${s.sync.pending ? "pending" : ""}`} title="Senkronizasyon" />
        </button>
      </header>

      <section className="hero reveal" style={{ ["--i" as string]: 1 }}>
        <div className="hero-top">
          <div>
            <p className="eyebrow on-ink">Bilan jodi a</p>
            <div className="hero-num">
              {Math.round(ratio * 100)}
              <span>%</span>
            </div>
            <p className="hero-sub">{heroText}</p>
          </div>
          <Ring value={ratio} size={104} stroke={11} track="rgba(243,238,228,.12)" color="var(--c-clay)">
            <span className="ring-label">
              {doneToday}
              <small>/{totalToday}</small>
            </span>
          </Ring>
        </div>
        <div className="week" aria-label="7 dènye jou yo">
          {week.map((w) => (
            <div key={w.d} className={`week-day ${w.d === t ? "is-today" : ""}`}>
              <div className="week-bar">
                <i style={{ transform: `scaleY(${w.total ? Math.max(w.ratio, 0.04) : 0.04})`, opacity: w.total ? 1 : 0.35 }} />
              </div>
              <span>{DAYS_LETTER[dow(w.d)]}</span>
            </div>
          ))}
        </div>
        <p className="hero-foot">
          Semèn sa a: <strong>{weekScheduled ? Math.round((weekDone / weekScheduled) * 100) : 0}%</strong> abitid respekte
        </p>
      </section>

      <section className="tiles">
        <button className="tile tile-streak reveal" style={{ ["--i" as string]: 2 }} onClick={() => go("abitid")}>
          <span className="tile-icon">
            <Flame size={18} />
          </span>
          <p className="tile-label">Pi bon seri kounye a</p>
          <div className="tile-big">
            {top?.cur ?? 0}
            <small> jou</small>
          </div>
          <p className="tile-sub">{top && top.cur > 0 ? top.h.name : "Koche yon abitid jodi a pou kòmanse yon seri."}</p>
          {top && top.best > 0 && <p className="tile-meta">Rekò: {top.best} jou</p>}
        </button>

        <button className="tile tile-tasks reveal" style={{ ["--i" as string]: 3 }} onClick={() => go("tach")}>
          <p className="tile-label">Tach</p>
          <div className="tile-big">
            {buckets.overdue.length + buckets.today.length + buckets.tomorrow.length + buckets.later.length + buckets.someday.length}
            <small> ap tann</small>
          </div>
          <p className="tile-sub">
            {buckets.overdue.length ? <b className="warn">{buckets.overdue.length} an reta</b> : `${buckets.done.length} fini an total`}
          </p>
        </button>

        <button className="tile tile-spend reveal" style={{ ["--i" as string]: 4 }} onClick={() => go("lajan")}>
          <p className="tile-label">Depans mwa a</p>
          <Amount n={mt.expense} cur={cur} />
          {budget > 0 ? (
            <>
              <div className={`meter ${mt.expense > budget ? "over" : ""}`}>
                <i style={{ transform: `scaleX(${Math.min(1, mt.expense / budget)})` }} />
              </div>
              <p className="tile-sub">
                {mt.expense > budget ? `${money(mt.expense - budget, cur)} pi wo pase bidjè a` : `Rete ${money(budget - mt.expense, cur)}`}
              </p>
            </>
          ) : (
            <p className="tile-sub">{mt.income ? `${money(mt.income, cur)} antre` : "Mete yon bidjè nan pwofil ou"}</p>
          )}
        </button>

        <button className="tile tile-save reveal" style={{ ["--i" as string]: 5 }} onClick={() => go("lajan")}>
          <span className="tile-icon">
            <PiggyBank size={18} />
          </span>
          <p className="tile-label">Epay total</p>
          <Amount n={saved} cur={cur} />
          {s.goals.length > 0 ? (
            <div className="goal-pills">
              {s.goals.slice(0, 2).map((g) => {
                const v = goalSaved(s.txs, g.id);
                return (
                  <div key={g.id} className="goal-pill">
                    <span>{g.name}</span>
                    <div className="meter thin">
                      <i style={{ transform: `scaleX(${Math.min(1, v / g.target)})`, background: COLORS[g.color]?.v }} />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="tile-sub">{mt.saving ? `+${money(mt.saving, cur)} mwa sa a` : "Kreye yon objektif epay"}</p>
          )}
        </button>
      </section>

      <section className="block reveal" style={{ ["--i" as string]: 6 }}>
        <div className="block-head">
          <h2>Abitid jodi a</h2>
          <button className="link-btn" onClick={() => go("abitid")}>
            Tout <ArrowUpRight size={15} />
          </button>
        </div>
        {todays.length === 0 ? (
          <button className="ghost-card" onClick={() => open({ type: "habit" })}>
            <strong>Poko gen abitid pou jodi a.</strong>
            <span>Ajoute premye abitid ou →</span>
          </button>
        ) : (
          <ul className="mini-list">
            {todays.map((h) => {
              const done = habitDone(s, h.id, t);
              const I = HABIT_ICONS[h.icon] ?? HABIT_ICONS.sprout;
              return (
                <li key={h.id} className={done ? "is-done" : ""}>
                  <span className="mini-icon" style={{ color: COLORS[h.color]?.v }}>
                    <I size={17} />
                  </span>
                  <span className="grow"><span className="strike">{h.name}</span></span>
                  <CheckCircle checked={done} onToggle={() => actions.toggleHabit(h.id, t)} color={COLORS[h.color]?.v} size={28} label={`Koche ${h.name}`} />
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="block reveal" style={{ ["--i" as string]: 7 }}>
        <div className="block-head">
          <h2>Konsistans</h2>
          <span className="muted small">5 dènye semèn</span>
        </div>
        <div className="heat">
          {["L", "M", "M", "J", "V", "S", "D"].map((l, i) => (
            <span key={i} className="heat-l">
              {l}
            </span>
          ))}
          {grid.map(({ d, p }) => (
            <i
              key={d}
              className={`heat-c ${d === t ? "is-today" : ""} ${!p ? "future" : ""}`}
              style={{ ["--a" as string]: p && p.total ? 0.12 + p.ratio * 0.88 : 0 }}
              title={p ? `${relativeDay(d)}: ${p.done}/${p.total}` : undefined}
            />
          ))}
        </div>
        <div className="heat-legend">
          <span>Mwens</span>
          {[0.12, 0.35, 0.6, 0.85, 1].map((a) => (
            <i key={a} className="heat-c" style={{ ["--a" as string]: a }} />
          ))}
          <span>Plis</span>
        </div>
      </section>

      <div className="split">
        <section className="block reveal" style={{ ["--i" as string]: 8 }}>
          <div className="block-head">
            <h2>Pwochen tach</h2>
            <button className="link-btn" onClick={() => go("tach")}>
              Tout <ArrowUpRight size={15} />
            </button>
          </div>
          {upcoming.length === 0 ? (
            <button className="ghost-card" onClick={() => open({ type: "task" })}>
              <strong>Lis la pwòp.</strong>
              <span>Ajoute yon tach →</span>
            </button>
          ) : (
            <ul className="mini-list">
              {upcoming.map((x) => (
                <li key={x.id}>
                  <CheckCircle checked={x.done} onToggle={() => actions.toggleTask(x.id)} size={26} label={`Fini ${x.title}`} />
                  <span className="grow"><span className="strike">{x.title}</span></span>
                  {x.due && <span className={`due ${x.due < t ? "late" : x.due === t ? "now" : ""}`}>{relativeDay(x.due)}</span>}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="block reveal" style={{ ["--i" as string]: 9 }}>
          <div className="block-head">
            <h2>Kote lajan an ale</h2>
            <span className="muted small">Mwa sa a</span>
          </div>
          {mt.cats.length === 0 ? (
            <button className="ghost-card" onClick={() => open({ type: "tx", txType: "expense" })}>
              <strong>Pa gen depans mwa sa a.</strong>
              <span>Note yon depans →</span>
            </button>
          ) : (
            <ul className="cat-bars">
              {mt.cats.slice(0, 4).map(([id, v]) => {
                const c = catFor("expense", id);
                return (
                  <li key={id}>
                    <div className="cat-bar-top">
                      <span>
                        <c.icon size={15} /> {c.label}
                      </span>
                      <b>{money(v, cur)}</b>
                    </div>
                    <div className="meter thin">
                      <i style={{ transform: `scaleX(${v / mt.cats[0][1]})` }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

export function Amount({ n, cur, size = "md" }: { n: number; cur: "HTG" | "USD"; size?: "md" | "lg" }) {
  const p = moneyParts(n, cur);
  return (
    <div className={`amount amount-${size}`}>
      {p.sign}
      {cur === "USD" && <small className="pre">$</small>}
      {p.value}
      {cur === "HTG" && <small> G</small>}
    </div>
  );
}
