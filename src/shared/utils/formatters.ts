import { NOTIFICATION_TTL_SECONDS } from "@/shared/constants/domain.constants";

const ONE_DECIMAL_ID = new Intl.NumberFormat("id-ID", {
  maximumFractionDigits: 1,
});

function formatUnit(value: number, suffix: string): string {
  return `${ONE_DECIMAL_ID.format(value)} ${suffix}`;
}

export function formatCompactNumber(value: number): string {
  const abs = Math.abs(value);
  if (abs >= 1_000_000_000) {
    return formatUnit(value / 1_000_000_000, "M");
  }
  if (abs >= 1_000_000) {
    return formatUnit(value / 1_000_000, "jt");
  }
  if (abs >= 1_000) {
    return formatUnit(value / 1_000, "rb");
  }
  return String(value);
}

export function formatRelativeTimeId(
  isoDate: string,
  now: Date = new Date()
): string {
  const targetMs = Date.parse(isoDate);
  if (Number.isNaN(targetMs)) return "-";

  const diffSeconds = Math.floor((now.getTime() - targetMs) / 1000);
  if (diffSeconds < 60) return "baru saja";

  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes} mnt lalu`;

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours} jam lalu`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return `${diffDays} hari lalu`;

  const diffMonths = Math.floor(diffDays / 30);
  if (diffMonths < 12) return `${diffMonths} bln lalu`;

  const diffYears = Math.floor(diffMonths / 12);
  return `${diffYears} thn lalu`;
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
