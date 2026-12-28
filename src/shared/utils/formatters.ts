import { NOTIFICATION_TTL_SECONDS } from "@/shared/constants/domain.constants";

const ONE_DECIMAL_ID = new Intl.NumberFormat("id-ID", {
  maximumFractionDigits: 1,
});

const COMPACT_TIERS = [
  { threshold: 1_000_000_000, suffix: "M" },
  { threshold: 1_000_000, suffix: "jt" },
  { threshold: 1_000, suffix: "rb" },
] as const;

export function formatCompactNumber(value: number): string {
  if (!Number.isFinite(value)) return "0";

  const sign = value < 0 ? -1 : 1;
  const abs = Math.abs(value);

  for (let i = 0; i < COMPACT_TIERS.length; i++) {
    const tier = COMPACT_TIERS[i];
    if (abs >= tier.threshold) {
      const rounded = Math.round((abs / tier.threshold) * 10) / 10;
      const higher = i > 0 ? COMPACT_TIERS[i - 1] : undefined;
      if (higher && rounded * tier.threshold >= higher.threshold) {
        return `${ONE_DECIMAL_ID.format(sign * Math.round((abs / higher.threshold) * 10) / 10)} ${higher.suffix}`;
      }
      return `${ONE_DECIMAL_ID.format(sign * rounded)} ${tier.suffix}`;
    }
  }

  return String(value);
}

function calendarMonthDiff(earlier: Date, later: Date): number {
  const raw =
    (later.getFullYear() - earlier.getFullYear()) * 12 +
    (later.getMonth() - earlier.getMonth()) -
    (later.getDate() < earlier.getDate() ? 1 : 0);
  return Math.max(1, raw);
}

export function formatRelativeTimeId(
  dateInput: string | Date,
  now: Date = new Date()
): string {
  const targetMs =
    dateInput instanceof Date ? dateInput.getTime() : Date.parse(dateInput);
  if (Number.isNaN(targetMs)) return "-";

  const diffSeconds = Math.floor((now.getTime() - targetMs) / 1000);
  if (diffSeconds < -5) {
    const ahead = Math.abs(diffSeconds);
    if (ahead < 60) return `dalam ${ahead} dtk`;
    const aheadMin = Math.floor(ahead / 60);
    if (aheadMin < 60) return `dalam ${aheadMin} mnt`;
    const aheadHours = Math.floor(aheadMin / 60);
    if (aheadHours < 24) return `dalam ${aheadHours} jam`;
    return `dalam ${Math.floor(aheadHours / 24)} hari`;
  }

  if (diffSeconds < 60) return "baru saja";

  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes} mnt lalu`;

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours} jam lalu`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return `${diffDays} hari lalu`;

  const diffMonths = calendarMonthDiff(new Date(targetMs), now);
  if (diffMonths < 12) return `${diffMonths} bln lalu`;

  return `${Math.floor(diffMonths / 12)} thn lalu`;
}

export function formatGeoCoordinates(coordinates: [number, number]): string {
  const [lng, lat] = coordinates;
  return `${lng.toFixed(4)}, ${lat.toFixed(4)}`;
}

export function formatRemainingTtlDays(
  createdAtIso: string,
  ttlSeconds: number = NOTIFICATION_TTL_SECONDS,
  now: Date = new Date()
): number {
  const createdMs = Date.parse(createdAtIso);
  if (Number.isNaN(createdMs)) return 0;

  const expiresAtMs = createdMs + ttlSeconds * 1000;
  const remainingMs = expiresAtMs - now.getTime();
  if (remainingMs <= 0) return 0;

  return Math.ceil(remainingMs / (24 * 60 * 60 * 1000));
}
