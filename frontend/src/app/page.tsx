"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { apiGet } from "@/lib/api";

type Overview = {
  services: number;
  dependencies: number;
  mapped_flags: number;
  active_incidents: number;
  pending_approvals: number;
  resolved_incidents: number;

  recent_incidents: {
    id: number;
    title: string;
    severity: string;
    status: string;
    created_at: string;
  }[];

  recent_changes: {
    id: number;
    flag_key: string;
    previous_enabled: boolean;
    new_enabled: boolean;
    observed_at: string;
  }[];
};

export default function OverviewPage() {
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    let pending = false;

    async function refresh() {
      if (pending) return;
      pending = true;

      try {
        const result = await apiGet<Overview>(
          "/api/overview/",
          controller.signal
        );

        if (!controller.signal.aborted) {
          setData(result);
          setError("");
        }
      } catch {
        if (!controller.signal.aborted) {
          setError("Overview telemetry stream disconnected.");
        }
      } finally {
        pending = false;
      }
    }

    refresh();
    const timer = setInterval(refresh, 5000);

    return () => {
      controller.abort();
      clearInterval(timer);
    };
  }, []);

  return (
    <main className="container py-8 space-y-8">
      {/* Header */}
      <header className="flex flex-wrap items-baseline justify-between gap-4 border-b border-[var(--color-rule)] pb-5">
        <div>
          <h1 className="text-2xl font-medium tracking-tight text-[var(--color-ink)]">
            Release intelligence console
          </h1>
          <p className="mt-1 text-sm text-[var(--color-muted)]">
            Observability and automated rollback safety across service dependencies.
          </p>
        </div>

        <div className="flex items-center gap-3 text-xs">
          <span className="text-[var(--color-muted)]">telemetry source:</span>
          {error ? (
            <span className="chip chip-bad measured">{error}</span>
          ) : data ? (
            <span className="chip chip-ok measured">Prometheus & Flagsmith live</span>
          ) : (
            <span className="chip chip-cool measured">connecting...</span>
          )}
        </div>
      </header>

      {/* Primary Metrics Grid (Hairline Panels) */}
      <section className="panels-grid grid-cols-2 md:grid-cols-4">
        <div className="p-5">
          <div className="text-xs text-[var(--color-muted)]">
            mapped feature flags
          </div>
          <div className="measured mt-3 text-3xl font-normal text-[var(--color-ink)]">
            {data?.mapped_flags ?? "—"}
          </div>
          <div className="mt-2 text-xs text-[var(--color-muted)]">
            monitored in Flagsmith
          </div>
        </div>

        <div className="p-5">
          <div className="text-xs text-[var(--color-muted)]">
            registered services
          </div>
          <div className="measured mt-3 text-3xl font-normal text-[var(--color-ink)]">
            {data?.services ?? "—"}
          </div>
          <div className="mt-2 text-xs text-[var(--color-cool)]">
            {data?.dependencies ?? "—"} dependency edges
          </div>
        </div>

        <div className="p-5">
          <div className="text-xs text-[var(--color-muted)]">
            active incidents
          </div>
          <div className="measured mt-3 text-3xl font-normal text-[var(--color-bad)]">
            {data?.active_incidents ?? "—"}
          </div>
          <div className="mt-2 text-xs text-[var(--color-muted)]">
            {data?.pending_approvals ?? 0} awaiting operator review
          </div>
        </div>

        <div className="p-5">
          <div className="text-xs text-[var(--color-muted)]">
            resolved incidents
          </div>
          <div className="measured mt-3 text-3xl font-normal text-[var(--color-ok)]">
            {data?.resolved_incidents ?? "—"}
          </div>
          <div className="mt-2 text-xs text-[var(--color-muted)]">
            remediated & verified
          </div>
        </div>
      </section>

      {/* Feature Nav Panels */}
      <section className="grid gap-6 md:grid-cols-2">
        <Link
          href="/intelligence"
          className="panel p-6 transition hover:border-[var(--color-rule-2)] group"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-medium text-[var(--color-ink)]">
              Dependency blast radius intelligence
            </h2>
            <ArrowUpRight size={16} className="text-[var(--color-muted)] group-hover:text-[var(--color-accent)] transition-colors" />
          </div>
          <p className="mt-2 text-sm text-[var(--color-muted)]">
            Interactive graph topology simulating downstream failure risk and telemetry coverage before rolling out flags.
          </p>
          <div className="mt-4 flex items-center gap-2">
            <span className="chip chip-cool measured">
              {data?.dependencies ?? 0} active edges
            </span>
            <span className="text-xs text-[var(--color-muted)]">explore graph →</span>
          </div>
        </Link>

        <Link
          href="/incidents"
          className="panel p-6 transition hover:border-[var(--color-rule-2)] group"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-medium text-[var(--color-ink)]">
              Incident command center
            </h2>
            <ArrowUpRight size={16} className="text-[var(--color-muted)] group-hover:text-[var(--color-accent)] transition-colors" />
          </div>
          <p className="mt-2 text-sm text-[var(--color-muted)]">
            Closed-loop anomaly detection correlating Prometheus telemetry spikes with recent feature flag releases.
          </p>
          <div className="mt-4 flex items-center gap-2">
            {data?.pending_approvals ? (
              <span className="chip chip-amber measured">
                {data.pending_approvals} pending approval
              </span>
            ) : (
              <span className="chip chip-ok measured">no open anomalies</span>
            )}
            <span className="text-xs text-[var(--color-muted)]">investigate incidents →</span>
          </div>
        </Link>
      </section>

      {/* Audit Logs: Recent Incidents and Flag Activity */}
      <section className="grid gap-6 lg:grid-cols-2">
        {/* Recent Incidents Panel */}
        <div className="panel p-5">
          <div className="flex items-center justify-between border-b border-[var(--color-rule)] pb-3 mb-3">
            <h2 className="text-sm font-medium text-[var(--color-ink)]">
              Recent incidents
            </h2>
            <Link href="/incidents" className="text-xs text-[var(--color-muted)] hover:text-[var(--color-ink)]">
              view all
            </Link>
          </div>

          {!data ? (
            <div className="py-8 text-center text-xs text-[var(--color-muted)]">
              Loading incident log...
            </div>
          ) : data.recent_incidents.length === 0 ? (
            <div className="py-8 text-center text-xs text-[var(--color-muted)]">
              No incidents recorded in the database.
            </div>
          ) : (
            <div className="divide-y divide-[var(--color-rule)]">
              {data.recent_incidents.map((incident) => (
                <Link
                  key={incident.id}
                  href="/incidents"
                  className="block py-3 hover:bg-[var(--color-paper-3)] px-2 -mx-2 rounded-[var(--radius-pill)] transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-[var(--color-ink)]">
                      {incident.title}
                    </span>
                    <span
                      className={`chip measured ${
                        incident.status === "resolved"
                          ? "chip-ok"
                          : incident.status === "awaiting_approval"
                          ? "chip-amber"
                          : "chip-bad"
                      }`}
                    >
                      {incident.status.replace("_", " ")}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center gap-3 text-xs text-[var(--color-muted)]">
                    <span className="measured">#{incident.id}</span>
                    <span>·</span>
                    <span className="measured">
                      {new Date(incident.created_at).toLocaleString()}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Recent Flag Changes Panel */}
        <div className="panel p-5">
          <div className="flex items-center justify-between border-b border-[var(--color-rule)] pb-3 mb-3">
            <h2 className="text-sm font-medium text-[var(--color-ink)]">
              Observed flag transitions
            </h2>
            <span className="text-xs text-[var(--color-muted)]">audit trail</span>
          </div>

          {!data ? (
            <div className="py-8 text-center text-xs text-[var(--color-muted)]">
              Loading flag change log...
            </div>
          ) : data.recent_changes.length === 0 ? (
            <div className="py-8 text-center text-xs text-[var(--color-muted)]">
              No recent flag change events detected.
            </div>
          ) : (
            <div className="divide-y divide-[var(--color-rule)]">
              {data.recent_changes.map((change) => (
                <div key={change.id} className="py-3 px-2 -mx-2">
                  <div className="flex items-center justify-between">
                    <span className="measured text-sm font-medium text-[var(--color-ink)]">
                      {change.flag_key}
                    </span>
                    <span className="measured text-xs">
                      <span className={change.previous_enabled ? "text-[var(--color-ok)]" : "text-[var(--color-muted)]"}>
                        {change.previous_enabled ? "ON" : "OFF"}
                      </span>
                      <span className="text-[var(--color-rule-2)] mx-1">→</span>
                      <span className={change.new_enabled ? "text-[var(--color-ok)]" : "text-[var(--color-muted)]"}>
                        {change.new_enabled ? "ON" : "OFF"}
                      </span>
                    </span>
                  </div>
                  <div className="mt-1 flex items-center gap-3 text-xs text-[var(--color-muted)]">
                    <span className="measured">event #{change.id}</span>
                    <span>·</span>
                    <span className="measured">
                      {new Date(change.observed_at).toLocaleString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
