import { Sparkles, WifiOff } from "lucide-react";
import type { Source } from "@/lib/ai";
import { cx } from "@/lib/format";

export function Logo({ light = true, className }: { light?: boolean; className?: string }) {
  return (
    <span className={cx("inline-flex items-center gap-1.5 font-bold tracking-tight", light ? "text-white" : "text-navy", className)}>
      <svg viewBox="0 0 24 24" className="size-[1.1em]" aria-hidden>
        <path d="M12 2 4 5v6c0 5 3.4 9.4 8 11 4.6-1.6 8-6 8-11V5l-8-3Z" fill="currentColor" opacity=".18" />
        <path d="M7 13a5 5 0 0 1 10 0" stroke="#00bac7" strokeWidth="2.2" fill="none" strokeLinecap="round" />
        <circle cx="12" cy="13" r="1.8" fill="#00bac7" />
      </svg>
      forecover
    </span>
  );
}

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "ghost" | "dark" };

export function Button({ variant = "primary", className, ...props }: ButtonProps) {
  return (
    <button
      {...props}
      className={cx(
        "inline-flex items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium transition active:scale-[.98] disabled:cursor-not-allowed disabled:opacity-40",
        variant === "primary" && "bg-teal text-navy hover:bg-teal-dark hover:text-white",
        variant === "secondary" && "border border-navy/15 bg-white text-navy hover:border-teal",
        variant === "ghost" && "text-muted hover:text-navy",
        variant === "dark" && "bg-navy text-white hover:bg-navy-3",
        className,
      )}
    />
  );
}

export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div {...props} className={cx("rounded-2xl border border-line bg-white p-4", className)} />;
}

export function Pill({ tone = "neutral", className, children }: { tone?: "neutral" | "teal" | "sun" | "good" | "alert"; className?: string; children: React.ReactNode }) {
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium",
        tone === "neutral" && "bg-mist text-muted",
        tone === "teal" && "bg-ice text-teal-dark",
        tone === "sun" && "bg-sun/25 text-navy",
        tone === "good" && "bg-good/10 text-good",
        tone === "alert" && "bg-alert/10 text-alert",
        className,
      )}
    >
      {children}
    </span>
  );
}

/** Shows whether a reply came from the live model or a saved demo reply. */
export function SourceBadge({ source }: { source: Source | null }) {
  if (!source) return null;
  return source === "live" ? (
    <Pill tone="teal">
      <Sparkles className="size-3" /> Live AI
    </Pill>
  ) : (
    <Pill>
      <WifiOff className="size-3" /> Saved reply
    </Pill>
  );
}

export function AiLine({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <p className={cx("flex gap-1.5 text-xs leading-snug text-muted", className)}>
      <Sparkles className="mt-0.5 size-3 shrink-0 text-teal" />
      <span>{children}</span>
    </p>
  );
}

export function Typing() {
  return (
    <span className="typing inline-flex gap-1" aria-label="Thinking">
      {[0, 1, 2].map((i) => (
        <span key={i} className="size-1.5 rounded-full bg-lilac" />
      ))}
    </span>
  );
}
