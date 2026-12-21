import { SurfaceCard } from "@/components/ui/surface-card";
import { COLLECTIONS_BLUEPRINT } from "../data/blueprint-catalog";

export function CollectionsLedgerTable() {
  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-xl font-semibold tracking-tight">
          Arsitektur 5 collection utama
        </h2>
        <p className="text-sm text-[var(--ink-muted)]">
          Keseimbangan strategi embedding dan referencing untuk menjaga kecepatan
          baca beranda serta mencegah pembengkakan dokumen.
        </p>
      </div>

      <SurfaceCard className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[var(--border-hairline)] bg-[var(--surface-tint)] text-xs font-semibold text-[var(--ink-primary)]">
              <th className="px-4 py-3">Collection</th>
              <th className="px-4 py-3">Strategi</th>
              <th className="px-4 py-3">Pola &amp; Peran</th>
              <th className="px-4 py-3">Rencana Index</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-hairline)]">
            {COLLECTIONS_BLUEPRINT.map((col) => (
              <tr key={col.name} className="align-top">
                <td className="px-4 py-3.5 font-mono text-[13px] font-semibold text-[var(--brand-evergreen)]">
                  {col.name}
                </td>
                <td className="whitespace-nowrap px-4 py-3.5 text-xs font-medium">
                  {col.strategy}
                </td>
                <td className="px-4 py-3.5">
                  <p className="font-medium">{col.pattern}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-[var(--ink-muted)]">
                    {col.summary}
                  </p>
                </td>
                <td className="px-4 py-3.5 font-mono text-[11px] leading-relaxed text-[var(--ink-muted)]">
                  {col.indexes}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </SurfaceCard>
    </section>
  );
}
