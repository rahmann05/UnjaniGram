import { cn } from "@/lib/utils";

export type StatusPillTone = "success" | "warning" | "danger" | "neutral";

const TONE_CLASSES: Record<StatusPillTone, string> = {
  success: "border-emerald-200 bg-emerald-50 text-emerald-900",
  warning: "border-amber-200 bg-[var(--warn-bg)] text-[var(--warn-amber)]",
  danger: "border-red-200 bg-red-50 text-red-900",
  neutral: "border-[var(--border-hairline)] bg-[var(--surface-tint)] text-[var(--ink-muted)]",
};

const DOT_CLASSES: Record<StatusPillTone, string> = {
  success: "bg-[var(--brand-leaf)]",
  warning: "bg-amber-500",
  danger: "bg-red-500",
  neutral: "bg-slate-400",
};

export interface StatusPillProps {
  tone?: StatusPillTone;
  withDot?: boolean;
  className?: string;
  children: React.ReactNode;
}

export function StatusPill({
  tone = "neutral",
  withDot = false,
  className,
  children,
}: StatusPillProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium",
        TONE_CLASSES[tone],
        className
      )}
    >
      {withDot ? (
        <span
          className={cn("h-2 w-2 rounded-full", DOT_CLASSES[tone])}
          aria-hidden="true"
        />
      ) : null}
      {children}
    </span>
  );
}
