import { useEffect, useState, type ReactNode, type ButtonHTMLAttributes } from "react";
import { cn } from "@/utils/cn";
import { setToaster } from "@/lib/actions";

export function Button({ variant = "primary", className, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "ghost" | "danger" | "soft" }) {
  const styles = {
    primary: "bg-brand text-brand-ink shadow-sm",
    soft: "bg-brand/15 text-brand",
    ghost: "border border-line bg-card text-ink",
    danger: "bg-danger text-white",
  }[variant];
  return (
    <button
      {...p}
      className={cn("min-h-12 rounded-xl px-4 py-2 text-base font-semibold transition active:scale-[0.97] disabled:opacity-50 disabled:active:scale-100", styles, className)}
    />
  );
}

export function Card({ className, children, ...p }: { className?: string; children: ReactNode } & React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div {...p} className={cn("rounded-2xl border border-line bg-card p-4 shadow-sm", className)}>
      {children}
    </div>
  );
}

export function Bar({ pct, className, label }: { pct: number; className?: string; label?: string }) {
  return (
    <div
      role="progressbar"
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
      className={cn("h-3 w-full overflow-hidden rounded-full bg-line", className)}
    >
      <div className="h-full rounded-full bg-brand transition-[width] duration-500" style={{ width: `${Math.max(0, Math.min(100, pct))}%` }} />
    </div>
  );
}

export function PageHeader({ title, subtitle, right }: { title: string; subtitle?: string; right?: ReactNode }) {
  return (
    <header className="mb-4 flex items-start justify-between gap-3">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-0.5 text-sm text-muted">{subtitle}</p>}
      </div>
      {right}
    </header>
  );
}

export function Chip({ active, children, ...p }: { active?: boolean; children: ReactNode } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...p}
      aria-pressed={active}
      className={cn("min-h-10 shrink-0 rounded-full border px-3.5 text-sm font-semibold", active ? "border-brand bg-brand text-brand-ink" : "border-line bg-card text-ink")}
    >
      {children}
    </button>
  );
}

/** Clau, la mascota original: un peón con corona. */
export function Mascot({ size = 64, mood = "happy" }: { size?: number; mood?: "happy" | "think" | "cheer" | "sad" }) {
  const mouth = { happy: "M-18 -18 Q0 -2 18 -18", cheer: "M-20 -22 Q0 6 20 -22 Z", think: "M-12 -14 L12 -14", sad: "M-16 -10 Q0 -24 16 -10" }[mood];
  return (
    <svg width={size} height={size} viewBox="-120 -190 240 360" aria-hidden="true" className="shrink-0">
      <path d="M-70 -120 L-42 -166 L-16 -126 L0 -176 L16 -126 L42 -166 L70 -120 L60 -94 L-60 -94 Z" fill="#f6b73c" stroke="#b97d0a" strokeWidth="5" strokeLinejoin="round" />
      <circle cx="0" cy="-42" r="62" fill="#fbf7ec" stroke="#1f3b4a" strokeWidth="6" />
      <path d="M-52 10 Q-30 30 -60 120 L60 120 Q30 30 52 10 Z" fill="#fbf7ec" stroke="#1f3b4a" strokeWidth="6" strokeLinejoin="round" />
      <rect x="-100" y="120" width="200" height="34" rx="14" fill="#fbf7ec" stroke="#1f3b4a" strokeWidth="6" />
      <circle cx="-22" cy="-46" r="9" fill="#0f2a33" />
      <circle cx="22" cy="-46" r="9" fill="#0f2a33" />
      <g transform="translate(0 -8)">
        <path d={mouth} stroke="#0f2a33" strokeWidth="7" fill={mood === "cheer" ? "#d9534f" : "none"} strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <circle cx="-40" cy="-26" r="8" fill="#f4a6a0" opacity="0.7" />
      <circle cx="40" cy="-26" r="8" fill="#f4a6a0" opacity="0.7" />
    </svg>
  );
}

interface ToastItem {
  id: number;
  msg: string;
  tone: "ok" | "info";
}
export function Toaster() {
  const [items, setItems] = useState<ToastItem[]>([]);
  useEffect(() => {
    let n = 0;
    setToaster((msg, tone = "info") => {
      const id = ++n;
      setItems((x) => [...x.slice(-2), { id, msg, tone }]);
      setTimeout(() => setItems((x) => x.filter((i) => i.id !== id)), 2800);
    });
  }, []);
  return (
    <div className="pointer-events-none fixed inset-x-0 top-3 z-50 flex flex-col items-center gap-2 px-4" role="status" aria-live="polite">
      {items.map((t) => (
        <div key={t.id} className={cn("pop rounded-full px-4 py-2 text-sm font-bold shadow-lg", t.tone === "ok" ? "bg-brand text-brand-ink" : "bg-ink text-bg")}>
          {t.msg}
        </div>
      ))}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-xl border border-dashed border-line p-4 text-center text-sm text-muted">{children}</p>;
}
