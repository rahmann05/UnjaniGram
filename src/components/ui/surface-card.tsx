import { cn } from "@/lib/utils";

export interface SurfaceCardProps {
  className?: string;
  children: React.ReactNode;
}

export function SurfaceCard({ className, children }: SurfaceCardProps) {
  return (
    <div
      className={cn(
        "rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]",
        className
      )}
    >
      {children}
    </div>
  );
}
