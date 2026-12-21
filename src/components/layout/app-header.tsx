import { Database } from "lucide-react";

export interface AppHeaderProps {
  title: string;
  subtitle: string;
  statusSlot?: React.ReactNode;
}

export function AppHeader({ title, subtitle, statusSlot }: AppHeaderProps) {
  return (
    <header className="border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--brand-evergreen)] text-white">
            <Database className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <p className="text-base font-bold leading-tight tracking-tight">
              {title}
            </p>
            <p className="text-xs text-[var(--ink-muted)]">{subtitle}</p>
          </div>
        </div>

        {statusSlot ? (
          <div className="flex flex-wrap items-center gap-2.5">{statusSlot}</div>
        ) : null}
      </div>
    </header>
  );
}
