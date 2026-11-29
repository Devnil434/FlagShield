"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ShieldAlert,
  Activity,
  CheckCircle2,
  Key,
} from "lucide-react";

const API = process.env.NEXT_PUBLIC_API_URL;

type Incident = {
  id: number;
  title: string;
  service_name: string;
  severity: string;
  status: string;
  correlation_score: number | null;
  created_at: string;
  resolved_at: string | null;
  remediation: {
    action: string;
    flag_key: string;
    expected_current: boolean;
    restore_to: boolean;
  } | null;
  evidence: {
    metrics?: {
      error_rate: number | null;
      p95_latency_seconds: number | null;
    };
    correlation?: {
      best_candidate?: {
        flag_key: string;
        blast_radius: {
          blast_radius_percentage: number;
          affected_services: {
            id: number;
            name: string;
          }[];
        };
      } | null;
    };
  };
};

type TimelineEvent = {
  id: number;
  event_type: string;
  message: string;
  created_at: string;
};

type IncidentDetail = Incident & {
  timeline: TimelineEvent[];
};

export default function IncidentPage() {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [detail, setDetail] = useState<IncidentDetail | null>(null);
  const [approvalKey, setApprovalKey] = useState(
    process.env.NEXT_PUBLIC_REMEDIATION_APPROVAL_KEY || ""
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    let active = true;
    let polling = false;

    async function refresh() {
      if (polling) return;
      polling = true;
      try {
        const response = await fetch(`${API}/api/incidents/`, {
          cache: "no-store",
        });
        if (!response.ok) {
          throw new Error("Unable to load incidents");
        }
        const data: Incident[] = await response.json();
        if (!active) return;
        setIncidents(data);
        setSelected((previous) => previous ?? data[0]?.id ?? null);
        setError("");
      } catch {
        if (active) setError("Incident API unavailable");
      } finally {
        polling = false;
      }
    }

    refresh();
    const timer = setInterval(refresh, 5000);

    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    if (selected === null) return;
    let active = true;
    let polling = false;

    async function refreshDetail() {
      if (polling) return;
      polling = true;
      try {
        const response = await fetch(`${API}/api/incidents/${selected}`, {
          cache: "no-store",
        });
        if (!response.ok) {
          throw new Error("Incident unavailable");
        }
        const data = await response.json();
        if (active) setDetail(data);
      } catch {
        if (active) setDetail(null);
      } finally {
        polling = false;
      }
    }

    refreshDetail();
    const timer = setInterval(refreshDetail, 5000);

    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [selected]);

  async function executeAction(action: "approve" | "reject") {
    if (!detail || !approvalKey) return;
    if (
      !window.confirm(
        action === "approve"
          ? "Restore the previous Flagsmith flag state?"
          : "Reject this rollback proposal?"
      )
    ) {
      return;
    }

    const incidentId = detail.id;
    setBusy(true);
    setActionError("");

    try {
      const response = await fetch(
        `${API}/api/remediation/${incidentId}/${action}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Approval-Key": approvalKey.trim(),
          },
        }
      );
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.detail ?? "Remediation request failed");
      }

      const updated = await fetch(`${API}/api/incidents/${incidentId}`, {
        cache: "no-store",
      });
      if (updated.ok) {
        setDetail(await updated.json());
      }
      setApprovalKey("");
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Unexpected error"
      );
    } finally {
      setBusy(false);
    }
  }

  const activeCount = incidents.filter(
    (item) => item.status !== "resolved"
  ).length;
  const pendingCount = incidents.filter(
    (item) => item.status === "awaiting_approval"
  ).length;
  const resolvedCount = incidents.filter(
    (item) => item.status === "resolved"
  ).length;

  const candidate = detail?.evidence.correlation?.best_candidate;
  const metrics = detail?.evidence.metrics;

  return (
    <main className="space-y-7 p-5 md:p-8">
      <header className="flex items-center gap-4">
        <ShieldAlert size={38} className="text-amber-400" />
        <div>
          <p className="text-xs font-semibold tracking-widest text-indigo-400">
            FLAGSHIELD RESPONSE
          </p>
          <h1 className="mt-2 text-3xl font-bold text-white">
            Incident Command Center
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            Detect, investigate and safely remediate feature release incidents.
          </p>
        </div>
      </header>

        {error && <p className="text-red-400">{error}</p>}

        <div className="grid gap-4 md:grid-cols-3">
          <Metric label="Active incidents" value={activeCount} />
          <Metric label="Pending approval" value={pendingCount} />
          <Metric label="Resolved incidents" value={resolvedCount} />
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <aside className="space-y-3">
            <h2 className="text-lg font-semibold">Incident history</h2>
            {incidents.length === 0 && (
              <p className="text-slate-400">No incidents detected.</p>
            )}
            {incidents.map((incident) => (
              <button
                key={incident.id}
                disabled={busy}
                onClick={() => {
                  setDetail(null);
                  setSelected(incident.id);
                  setActionError("");
                }}
                className={`w-full rounded-xl border p-4 text-left transition ${
                  selected === incident.id
                    ? "border-blue-500 bg-blue-950/30"
                    : "border-slate-800 bg-slate-900/50 hover:border-slate-700"
                }`}
              >
                <p className="text-xs text-slate-400">
                  INCIDENT #{incident.id}
                </p>
                <p className="mt-2 font-medium">{incident.title}</p>
                <p className="mt-2 text-xs text-amber-400">
                  {incident.status.replaceAll("_", " ")}
                </p>
              </button>
            ))}
          </aside>

          <section className="space-y-6 lg:col-span-2">
            {detail && detail.id === selected ? (
              <>
                <div className="space-y-5 rounded-xl border border-slate-800 bg-slate-900/50 p-6">
                  <div className="flex justify-between">
                    <span className="text-sm text-slate-400">
                      INCIDENT #{detail.id}
                    </span>
                    <span className="text-sm font-semibold uppercase tracking-wider text-amber-400">
                      {detail.status.replaceAll("_", " ")}
                    </span>
                  </div>

                  <h2 className="text-2xl font-semibold">{detail.title}</h2>
                  <p className="text-slate-400">
                    Suspected flag:{" "}
                    <span className="font-mono text-blue-300">
                      {candidate?.flag_key ?? detail.remediation?.flag_key ?? "Unknown"}
                    </span>
                  </p>

                  <div className="grid grid-cols-2 gap-3">
                    <Metric
                      label="Association score"
                      value={
                        detail.correlation_score == null
                          ? "Unknown"
                          : `${detail.correlation_score}/100`
                      }
                    />
                    <Metric
                      label="Potential blast radius"
                      value={
                        candidate
                          ? `${candidate.blast_radius.blast_radius_percentage}%`
                          : "Unknown"
                      }
                    />
                    <Metric
                      label="Error rate at detection"
                      value={
                        metrics?.error_rate == null
                          ? "N/A"
                          : `${(metrics.error_rate * 100).toFixed(1)}%`
                      }
                    />
                    <Metric
                      label="P95 latency at detection"
                      value={
                        metrics?.p95_latency_seconds == null
                          ? "N/A"
                          : `${(metrics.p95_latency_seconds * 1000).toFixed(0)} ms`
                      }
                    />
                  </div>

                  <div>
                    <h3 className="font-medium">Potentially affected services</h3>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {candidate?.blast_radius.affected_services.map(
                        (service) => (
                          <span
                            key={service.id}
                            className="rounded-lg border border-amber-800 bg-amber-950/30 px-3 py-2 text-sm"
                          >
                            {service.name}
                          </span>
                        )
                      )}
                      {!candidate?.blast_radius.affected_services.length && (
                        <span className="text-sm text-slate-500">None identified</span>
                      )}
                    </div>
                  </div>

                  <p className="text-xs text-slate-500">
                    Association scores indicate heuristic evidence, not proven causation.
                  </p>
                </div>

                {detail.remediation && (
                  <div className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/50 p-6">
                    <h3 className="text-lg font-semibold">
                      Recommended remediation
                    </h3>
                    <p className="text-slate-400">
                      Restore <span className="font-mono text-white">{detail.remediation.flag_key}</span>
                    </p>

                    <div className="flex items-center gap-4 text-xl font-semibold">
                      <span className="text-red-400">
                        {detail.remediation.expected_current ? "ON" : "OFF"}
                      </span>
                      <span>→</span>
                      <span className="text-green-400">
                        {detail.remediation.restore_to ? "ON" : "OFF"}
                      </span>
                    </div>

                    {detail.status === "awaiting_approval" && (
                      <>
                        <div className="space-y-1.5">
                          <input
                            type="password"
                            value={approvalKey}
                            onChange={(event) =>
                              setApprovalKey(event.target.value)
                            }
                            placeholder="Operator remediation approval key"
                            className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3 outline-none focus:border-blue-500 text-sm"
                          />
                          <div className="flex items-center justify-between text-xs text-slate-400">
                            <span>Requires REMEDIATION_APPROVAL_KEY from backend .env</span>
                            {process.env.NEXT_PUBLIC_REMEDIATION_APPROVAL_KEY && (
                              <button
                                type="button"
                                onClick={() =>
                                  setApprovalKey(
                                    process.env.NEXT_PUBLIC_REMEDIATION_APPROVAL_KEY || ""
                                  )
                                }
                                className="flex items-center gap-1 text-blue-400 hover:text-blue-300"
                              >
                                <Key size={12} /> Auto-fill key
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="flex gap-3">
                          <button
                            disabled={busy || !approvalKey}
                            onClick={() => executeAction("approve")}
                            className="flex-1 rounded-lg bg-green-700 p-3 font-medium transition hover:bg-green-600 disabled:opacity-40"
                          >
                            {busy ? "Processing..." : "Approve rollback"}
                          </button>
                          <button
                            disabled={busy || !approvalKey}
                            onClick={() => executeAction("reject")}
                            className="rounded-lg border border-slate-700 px-5 transition hover:bg-slate-800 disabled:opacity-40"
                          >
                            Reject
                          </button>
                        </div>
                      </>
                    )}

                    {actionError && (
                      <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">
                        <p className="font-medium">{actionError}</p>
                        {actionError.toLowerCase().includes("stale") && (
                          <p className="mt-1 text-xs text-slate-300">
                            The feature flag was modified after this incident was generated. Click <strong className="text-white">Reject</strong> to dismiss this outdated proposal.
                          </p>
                        )}
                      </div>
                    )}

                    {detail.status === "verifying_recovery" && (
                      <p className="flex items-center gap-2 text-blue-400">
                        <Activity size={18} className="animate-spin" /> Rollback verified. Monitoring recovery.
                      </p>
                    )}

                    {detail.status === "resolved" && (
                      <p className="flex items-center gap-2 text-green-400">
                        <CheckCircle2 size={18} /> Service recovery verified.
                      </p>
                    )}
                  </div>
                )}

                <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
                  <h3 className="mb-5 text-lg font-semibold">Incident timeline</h3>
                  <div className="space-y-5 border-l border-slate-700 pl-5">
                    {detail.timeline.map((event) => (
                      <div key={event.id}>
                        <p className="text-xs text-slate-400">
                          {new Date(event.created_at).toLocaleString()}
                        </p>
                        <p className="mt-1 font-medium capitalize">
                          {event.event_type.replaceAll("_", " ")}
                        </p>
                        <p className="mt-1 text-sm text-slate-400">
                          {event.message}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              <div className="rounded-xl border border-slate-800 bg-slate-900/30 p-12 text-center">
                <p className="text-slate-400">Select an incident to investigate.</p>
              </div>
            )}
          </section>
        </div>
    </main>
  );
}

function Metric({
  label,
  value,
}: {
  label: string;
  value: string | number;
}) {
  return (
    <div className="rounded-xl border border-slate-800 bg-[#111827] p-5">
      <p className="text-sm text-slate-400">{label}</p>
      <p className="mt-2 text-2xl font-semibold">{value}</p>
    </div>
  );
}
