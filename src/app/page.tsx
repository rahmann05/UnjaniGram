import { Suspense } from "react";
import { AppHeader } from "@/components/layout/app-header";
import { CapabilitiesAndDocsGrid } from "@/features/architecture-blueprint/components/capabilities-and-docs-grid";
import { CollectionsLedgerTable } from "@/features/architecture-blueprint/components/collections-ledger-table";
import {
  DatabaseTelemetryPanel,
  DatabaseTelemetrySkeleton,
} from "@/features/architecture-blueprint/components/database-telemetry-panel";
import {
  HeaderDbStatus,
  HeaderDbStatusSkeleton,
} from "@/features/architecture-blueprint/components/header-db-status";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      <AppHeader
        title="UnjaniGram"
        subtitle="Backend Media Sosial · Tugas Besar Basis Data NoSQL"
        statusSlot={
          <Suspense fallback={<HeaderDbStatusSkeleton />}>
            <HeaderDbStatus />
          </Suspense>
        }
      />

      <main id="main-content" className="mx-auto max-w-6xl space-y-10 px-6 py-10">
        <section className="grid gap-8 lg:grid-cols-[1.25fr_0.95fr] lg:items-start">
          <div className="space-y-4">
            <h1 className="max-w-2xl text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
              Fondasi proyek dan rancangan sistem NoSQL untuk UnjaniGram sudah
              siap.
            </h1>
            <p className="max-w-[65ch] text-[15px] leading-relaxed text-[var(--ink-muted)]">
              Repositori ini menerapkan modularitas,{" "}
              <span className="font-medium text-[var(--ink-primary)]">
                Single Responsibility Principle
              </span>
              , dan arsitektur berlapis Next.js (Shared Contracts, Server
              Repository/Mapper/Service, UI Feature Modules, serta Delivery Shell
              tipis) yang terintegrasi langsung dengan Official MongoDB Node.js
              Driver.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1 text-xs font-medium text-[var(--ink-muted)]">
              <span className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1">
                Status: backend selesai · UI sosial menyusul (Tahap 5)
              </span>
              <span className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1">
                Target data: 20+ users, 50+ posts, 150+ comments
              </span>
              <span className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1">
                TTL Notifikasi: 30 hari
              </span>
            </div>
          </div>

          <Suspense fallback={<DatabaseTelemetrySkeleton />}>
            <DatabaseTelemetryPanel />
          </Suspense>
        </section>

        <CollectionsLedgerTable />
        <CapabilitiesAndDocsGrid />
      </main>
    </div>
  );
}
