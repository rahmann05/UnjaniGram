import { FileText, Terminal } from "lucide-react";
import { SurfaceCard } from "@/components/ui/surface-card";
import {
  ARCHITECTURE_LAYERS_SUMMARY,
  CORE_CAPABILITIES,
  DOC_FILES,
} from "../data/blueprint-catalog";

export function CapabilitiesAndDocsGrid() {
  return (
    <section className="grid gap-8 lg:grid-cols-2">
      <div className="space-y-6">
        <div className="space-y-4">
          <h2 className="text-xl font-semibold tracking-tight">
            Arsitektur berlapis &amp; SRP
          </h2>
          <SurfaceCard>
            <ul className="divide-y divide-[var(--border-hairline)]">
              {ARCHITECTURE_LAYERS_SUMMARY.map((item) => (
                <li
                  key={item.layer}
                  className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4"
                >
                  <div className="shrink-0">
                    <span className="text-xs font-semibold">{item.layer}</span>{" "}
                    <code className="font-mono text-xs text-[var(--brand-evergreen)]">
                      {item.path}
                    </code>
                  </div>
                  <p className="text-xs text-[var(--ink-muted)] sm:text-right">
                    {item.responsibility}
                  </p>
                </li>
              ))}
            </ul>
          </SurfaceCard>
        </div>

        <div className="space-y-4">
          <h2 className="text-xl font-semibold tracking-tight">
            Cakupan rekayasa inti
          </h2>
          <SurfaceCard>
            <ul className="divide-y divide-[var(--border-hairline)]">
              {CORE_CAPABILITIES.map(({ icon: Icon, title, detail }) => (
                <li key={title} className="flex items-start gap-3.5 p-4">
                  <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[var(--surface-tint)] text-[var(--brand-evergreen)]">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold">{title}</h3>
                    <p className="mt-0.5 text-xs leading-relaxed text-[var(--ink-muted)]">
                      {detail}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </SurfaceCard>
        </div>
      </div>

      <div className="space-y-6">
        <div className="space-y-4">
          <h2 className="text-xl font-semibold tracking-tight">
            Dokumentasi PRD &amp; rancangan
          </h2>
          <SurfaceCard>
            <ul className="divide-y divide-[var(--border-hairline)]">
              {DOC_FILES.map((doc) => (
                <li
                  key={doc.path}
                  className="flex items-start justify-between gap-4 px-4 py-3"
                >
                  <div className="flex items-start gap-2.5">
                    <FileText
                      className="mt-0.5 h-4 w-4 shrink-0 text-[var(--brand-evergreen)]"
                      aria-hidden="true"
                    />
                    <div>
                      <code className="font-mono text-xs font-semibold">
                        {doc.path}
                      </code>
                      <p className="text-xs text-[var(--ink-muted)]">{doc.desc}</p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </SurfaceCard>
        </div>

        <div className="rounded-xl border border-[var(--border-hairline)] bg-[#0f1f17] p-4 text-emerald-50">
          <div className="mb-2.5 flex items-center gap-2 text-xs font-semibold text-emerald-200">
            <Terminal className="h-3.5 w-3.5" aria-hidden="true" />
            Perintah cepat
          </div>
          <pre className="overflow-x-auto font-mono text-xs leading-6">
            <code>{`npm run db:check             # Cek koneksi & status RS
.\\scripts\\start-local-rs.ps1 # Aktifkan Replica Set rs0 (27018)
npm run db:init              # Skema + 12 index
npm run db:seed              # Data simulasi
npm run db:benchmark         # COLLSCAN vs IXSCAN
.\\scripts\\start-local-redis.ps1 # Redis lokal (opsional)
npm run dev                  # Jalankan Next.js app
npm run lint                 # Audit gaya & boundary arsitektur
npm run build                # Production build check`}</code>
          </pre>
        </div>
      </div>
    </section>
  );
}
