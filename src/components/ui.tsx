import { Check, X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

/* ------------------------------ Sheet ------------------------------ */

export function Sheet({
  open,
  onClose,
  title,
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const [mounted, setMounted] = useState(open);
  const [shown, setShown] = useState(false);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) {
      setMounted(true);
      const r = requestAnimationFrame(() => requestAnimationFrame(() => setShown(true)));
      return () => cancelAnimationFrame(r);
    }
    setShown(false);
    const t = window.setTimeout(() => setMounted(false), 320);
    return () => window.clearTimeout(t);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.body.classList.add("lock");
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.classList.remove("lock");
    };
  }, [open, onClose]);

  if (!mounted) return null;
  return createPortal(
    <div className={`sheet-root ${shown ? "is-open" : ""}`}>
      <div className="sheet-backdrop" onClick={onClose} />
      <div className="sheet" role="dialog" aria-modal="true" ref={panel}>
        <div className="sheet-grip" />
        {title && (
          <header className="sheet-head">
            <h2>{title}</h2>
            <button className="icon-btn" onClick={onClose} aria-label="Fèmen">
              <X size={18} />
            </button>
          </header>
        )}
        <div className="sheet-body">{children}</div>
        {footer && <div className="sheet-foot">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}

/* ------------------------------ Ring ------------------------------- */

export function Ring({
  value,
  size = 120,
  stroke = 12,
  track = "var(--ring-track)",
  color = "var(--c-clay)",
  children,
}: {
  value: number;
  size?: number;
  stroke?: number;
  track?: string;
  color?: string;
  children?: ReactNode;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(1, value));
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - v)}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          className="ring-arc"
        />
      </svg>
      {children && <div className="ring-center">{children}</div>}
    </div>
  );
}

/* ---------------------------- Checkbox ----------------------------- */

export function CheckCircle({
  checked,
  onToggle,
  color = "var(--ink)",
  size = 30,
  label,
}: {
  checked: boolean;
  onToggle: () => void;
  color?: string;
  size?: number;
  label: string;
}) {
  return (
    <button
      type="button"
      className={`check ${checked ? "is-on" : ""}`}
      style={{ width: size, height: size, ["--check" as string]: color }}
      onClick={(e) => {
        e.stopPropagation();
        if (!checked && navigator.vibrate) navigator.vibrate(12);
        onToggle();
      }}
      aria-pressed={checked}
      aria-label={label}
    >
      <Check size={size * 0.56} strokeWidth={3} />
    </button>
  );
}

/* ----------------------------- Avatar ------------------------------ */

export function Avatar({ name, photo, size = 44 }: { name: string; photo: string | null; size?: number }) {
  const initials =
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase())
      .join("") || "CJ";
  return (
    <span className="avatar" style={{ width: size, height: size, fontSize: size * 0.38 }}>
      {photo ? <img src={photo} alt="" /> : initials}
    </span>
  );
}

/* ----------------------------- Empty ------------------------------- */

export function Empty({ title, children, art }: { title: string; children?: ReactNode; art?: ReactNode }) {
  return (
    <div className="empty">
      {art ?? <DoodleArt />}
      <h3>{title}</h3>
      {children}
    </div>
  );
}

function DoodleArt() {
  return (
    <svg width="132" height="78" viewBox="0 0 132 78" fill="none" aria-hidden className="doodle">
      <defs>
        <clipPath id="horizon">
          <rect x="0" y="0" width="132" height="52" />
        </clipPath>
      </defs>
      <circle cx="66" cy="50" r="30" fill="var(--c-clay)" clipPath="url(#horizon)" />
      <path d="M52 40 l9 9 l19 -21" stroke="var(--paper)" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M14 60 H118" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      <path d="M36 70 H96" stroke="currentColor" strokeWidth="3" strokeLinecap="round" opacity=".3" />
    </svg>
  );
}

/* ------------------------------ Segmented -------------------------- */

export function Segmented<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: ReactNode }[];
}) {
  return (
    <div className="seg" role="tablist">
      {options.map((o) => (
        <button
          key={o.value}
          role="tab"
          aria-selected={o.value === value}
          className={o.value === value ? "is-on" : ""}
          onClick={() => onChange(o.value)}
          type="button"
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/* --------------------------- Money input --------------------------- */

export function parseAmount(s: string): number {
  const n = Number(s.replace(/\s/g, "").replace(/,/g, "."));
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : NaN;
}
