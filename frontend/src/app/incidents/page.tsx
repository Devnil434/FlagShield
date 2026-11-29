"use client";

import { useEffect, useState } from "react";
import { Key, Activity, CheckCircle2 } from "lucide-react";

const API = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8001";

type Incident = {
  id: number;
  title: string;
  service_name: string;
  severity: string;
  status: string;
  correlation_score: number | null;
  remediation?: {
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
  created_at: string;
  resolved_at?: string | null;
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

const DEMO_KEY =
  process.env.NEXT_PUBLIC_REMEDIATION_APPROVAL_KEY ||
  "oZk57Pa1v9jSYkR0c8Tm3Z541jVHbY_x52Z4EwRUUVw";

export default function IncidentPage() {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [detail, setDetail] = useState<IncidentDetail | null>(null);
  const [approvalKey, setApprovalKey] = useState(DEMO_KEY);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    let active = true;
    let polling = false;

    async function loadIncidents() {
      if (polling) return;
      polling = true;

      try {
        const response = await fetch(`${API}/api/incidents/`, {
          cache: "no-store",
        });
        if (!response.ok) {
          throw new Error("Unable to retrieve incidents log");
        }
        const data: Incident[] = await response.json();
        if (active) {
          setIncidents(data);
          setError("");

          if (selected === null && data.length > 0) {
            setSelected(data[0].id);
          }
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Incidents stream unavailable"
          );
        }
      } finally {
        polling = false;
      }
    }

    loadIncidents();
    const timer = setInterval(loadIncidents, 5000);

    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [selected]);

  useEffect(() => {
    if (selected === null) {
      setDetail(null);
      return;
    }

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
          throw new Error("Unable to retrieve incident details");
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
    if (!detail) return;
    const keyToUse = (approvalKey || DEMO_KEY).trim();
    if (!keyToUse) return;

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
            "X-Approval-Key": keyToUse,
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
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Unexpected remediation error"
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
    <main className="container py-8 space-y-8">
      {/* Header */}
      <header className="border-b border-[var(--color-rule)] pb-5">
        <h1 className="text-2xl font-medium tracking-tight text-[var(--color-ink)]">
          Incident command center
        </h1>
        <p className="mt-1 text-sm text-[var(--color-muted)]">
          Closed-loop anomaly correlation, risk blast radius investigation, and operator approval.
        </p>
      </header>

      {error && (
        <div className="chip chip-bad measured w-full justify-center py-2.5">
          {error}
        </div>
      )}

      {/* Counters Grid */}
      <section className="panels-grid grid-cols-3">
        <div className="p-4">
          <div className="text-xs text-[var(--color-muted)]">active incidents</div>
          <div className="measured mt-1 text-2xl text-[var(--color-bad)]">
            {activeCount}
          </div>
        </div>

        <div className="p-4">
          <div className="text-xs text-[var(--color-muted)]">pending approval</div>
          <div className="measured mt-1 text-2xl text-[var(--color-accent)]">
            {pendingCount}
          </div>
        </div>

        <div className="p-4">
          <div className="text-xs text-[var(--color-muted)]">resolved incidents</div>
          <div className="measured mt-1 text-2xl text-[var(--color-ok)]">
            {resolvedCount}
          </div>
        </div>
      </section>

      {/* Master Detail Section */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Incident List */}
        <aside className="panel p-4 space-y-3">
          <div className="flex items-center justify-between border-b border-[var(--color-rule)] pb-3">
            <h2 className="text-sm font-medium text-[var(--color-ink)]">
              Incident log
            </h2>
            <span className="chip chip-cool measured">{incidents.length}</span>
          </div>

          {incidents.length === 0 ? (
            <div className="py-12 text-center text-xs text-[var(--color-muted)]">
              No incidents detected in the current window.
            </div>
          ) : (
            <div className="space-y-1.5">
              {incidents.map((incident) => {
                const isSelected = selected === incident.id;
                return (
                  <button
                    key={incident.id}
                    disabled={busy}
                    onClick={() => {
                      setDetail(null);
                      setSelected(incident.id);
                      setActionError("");
                    }}
                    className={`w-full text-left p-3 rounded-[var(--radius-pill)] border transition-colors ${
                      isSelected
                        ? "bg-[var(--color-paper-3)] border-[var(--color-rule-2)]"
                        : "bg-[var(--color-paper-2)] border-[var(--color-rule)] hover:border-[var(--color-rule-2)]"
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="measured text-[var(--color-muted)]">
                        #{incident.id}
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
                    <div className="mt-1.5 text-sm font-medium text-[var(--color-ink)] leading-snug">
                      {incident.title}
                    </div>
                    <div className="mt-1 text-xs text-[var(--color-muted)] measured">
                      {new Date(incident.created_at).toLocaleTimeString()}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </aside>

        {/* Incident Investigation Detail */}
        <section className="lg:col-span-2 space-y-6">
          {detail ? (
            <>
              {/* Overview Detail Panel */}
              <div className="panel p-5 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-rule)] pb-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="measured text-xs text-[var(--color-muted)]">
                        incident #{detail.id}
                      </span>
                      <span
                        className={`chip measured ${
                          detail.status === "resolved"
                            ? "chip-ok"
                            : detail.status === "awaiting_approval"
                            ? "chip-amber"
                            : "chip-bad"
                        }`}
                      >
                        {detail.status.replace("_", " ")}
                      </span>
                    </div>
                    <h2 className="mt-1 text-lg font-medium text-[var(--color-ink)]">
                      {detail.title}
                    </h2>
                  </div>

                  <div className="text-right text-xs text-[var(--color-muted)]">
                    <div>detected:</div>
                    <div className="measured text-[var(--color-ink-2)]">
                      {new Date(detail.created_at).toLocaleString()}
                    </div>
                  </div>
                </div>

                {/* Suspected Flag info */}
                <div className="flex items-center justify-between text-sm py-1">
                  <span className="text-[var(--color-muted)]">Suspected feature flag:</span>
                  <span className="font-mono text-[var(--color-accent)] font-medium">
                    {candidate?.flag_key ?? detail.remediation?.flag_key ?? "None identified"}
                  </span>
                </div>

                {/* Evidence Metrics Grid */}
                <div className="panels-grid grid-cols-2 md:grid-cols-4">
                  <div className="p-3">
                    <div className="text-xs text-[var(--color-muted)]">association score</div>
                    <div className="measured mt-1 text-lg text-[var(--color-ink)]">
                      {detail.correlation_score == null
                        ? "Unknown"
                        : `${detail.correlation_score}/100`}
                    </div>
                  </div>

                  <div className="p-3">
                    <div className="text-xs text-[var(--color-muted)]">potential blast radius</div>
                    <div className="measured mt-1 text-lg text-[var(--color-accent)]">
                      {candidate
                        ? `${candidate.blast_radius.blast_radius_percentage}%`
                        : "Unknown"}
                    </div>
                  </div>

                  <div className="p-3">
                    <div className="text-xs text-[var(--color-muted)]">error rate @ detection</div>
                    <div className="measured mt-1 text-lg text-[var(--color-bad)]">
                      {metrics?.error_rate == null
                        ? "N/A"
                        : `${(metrics.error_rate * 100).toFixed(1)}%`}
                    </div>
                  </div>

                  <div className="p-3">
                    <div className="text-xs text-[var(--color-muted)]">P95 latency @ detection</div>
                    <div className="measured mt-1 text-lg text-[var(--color-cool)]">
                      {metrics?.p95_latency_seconds == null
                        ? "N/A"
                        : `${(metrics.p95_latency_seconds * 1000).toFixed(0)} ms`}
                    </div>
                  </div>
                </div>

                {/* Affected Services */}
                <div className="space-y-2 pt-2 border-t border-[var(--color-rule)]">
                  <div className="text-xs font-medium text-[var(--color-muted)]">
                    potentially affected services
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {candidate?.blast_radius.affected_services.map((service) => (
                      <span key={service.id} className="chip chip-cool measured">
                        {service.name}
                      </span>
                    ))}
                    {!candidate?.blast_radius.affected_services.length && (
                      <span className="text-xs text-[var(--color-muted)]">None identified</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Recommended Remediation Action Panel */}
              {detail.remediation && (
                <div className="panel p-5 space-y-4 border-[var(--color-rule-2)]">
                  <div className="flex items-center justify-between border-b border-[var(--color-rule)] pb-3">
                    <h3 className="text-sm font-medium text-[var(--color-ink)]">
                      Recommended remediation
                    </h3>
                    <span className="chip chip-amber measured">automated rollback proposal</span>
                  </div>

                  <div className="flex items-center justify-between text-sm py-2 bg-[var(--color-paper-3)] px-4 rounded-[var(--radius-pill)] border border-[var(--color-rule)]">
                    <span className="font-mono text-[var(--color-ink)] font-medium">
                      {detail.remediation.flag_key}
                    </span>
                    <span className="measured text-sm flex items-center gap-2">
                      <span className="chip chip-bad">
                        {detail.remediation.expected_current ? "ON" : "OFF"}
                      </span>
                      <span className="text-[var(--color-rule-2)]">→</span>
                      <span className="chip chip-ok">
                        {detail.remediation.restore_to ? "ON" : "OFF"}
                      </span>
                    </span>
                  </div>

                  {detail.status === "awaiting_approval" && (
                    <div className="space-y-3 pt-2">
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs text-[var(--color-muted)]">
                          <span>Operator approval key</span>
                          <button
                            type="button"
                            onClick={() => setApprovalKey(DEMO_KEY)}
                            className="flex items-center gap-1 text-[var(--color-accent)] hover:underline"
                          >
                            <Key size={12} /> Auto-fill demo key
                          </button>
                        </div>
                        <input
                          type="text"
                          autoComplete="off"
                          data-1p-ignore="true"
                          data-lpignore="true"
                          spellCheck={false}
                          value={approvalKey}
                          onChange={(e) => setApprovalKey(e.target.value)}
                          placeholder="Enter remediation approval key"
                          className="w-full rounded-[var(--radius-pill)] border border-[var(--color-rule)] bg-[var(--color-paper-3)] px-3 py-2 text-sm text-[var(--color-ink)] font-mono outline-none focus:border-[var(--color-focus)]"
                        />
                      </div>

                      <div className="flex gap-3 pt-1">
                        <button
                          disabled={busy}
                          onClick={() => executeAction("approve")}
                          className="btn-console flex-1 py-2.5 font-semibold text-black bg-[#f59e0b] hover:bg-[#d97706] active:scale-[0.99] cursor-pointer shadow-sm transition-all disabled:opacity-50"
                        >
                          {busy ? "Executing rollback..." : "Approve rollback"}
                        </button>
                        <button
                          disabled={busy}
                          onClick={() => executeAction("reject")}
                          className="btn-console px-5 py-2.5 text-[var(--color-muted)] hover:text-[var(--color-ink)] cursor-pointer disabled:opacity-50"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  )}

                  {actionError && (
                    <div className="chip chip-bad measured w-full flex-col items-start gap-1 p-3">
                      <span className="font-medium">{actionError}</span>
                      {actionError.toLowerCase().includes("stale") && (
                        <span className="text-xs font-normal opacity-90">
                          The feature flag was changed in Flagsmith after this incident was generated. Click Reject to dismiss this proposal.
                        </span>
                      )}
                    </div>
                  )}

                  {detail.status === "verifying_recovery" && (
                    <div className="chip chip-cool measured w-full justify-center py-2.5 gap-2">
                      <Activity size={15} className="animate-spin text-[var(--color-cool)]" />
                      <span>Rollback executed in Flagsmith. Monitoring telemetry recovery...</span>
                    </div>
                  )}

                  {detail.status === "resolved" && (
                    <div className="chip chip-ok measured w-full justify-center py-2.5 gap-2">
                      <CheckCircle2 size={15} className="text-[var(--color-ok)]" />
                      <span>Incident remediated. Service telemetry stabilized.</span>
                    </div>
                  )}
                </div>
              )}

              {/* Timeline Audit Trail */}
              <div className="panel p-5 space-y-4">
                <h3 className="text-sm font-medium text-[var(--color-ink)] border-b border-[var(--color-rule)] pb-3">
                  Incident audit timeline
                </h3>

                <div className="space-y-4 pl-3 border-l border-[var(--color-rule-2)] ml-2">
                  {detail.timeline.map((event) => (
                    <div key={event.id} className="relative space-y-1">
                      <div className="absolute -left-[19px] top-1.5 h-2 w-2 rounded-full bg-[var(--color-accent)]" />
                      <div className="measured text-xs text-[var(--color-muted)]">
                        {new Date(event.created_at).toLocaleString()}
                      </div>
                      <div className="text-xs font-medium capitalize text-[var(--color-ink)]">
                        {event.event_type.replace(/_/g, " ")}
                      </div>
                      <div className="text-xs text-[var(--color-muted)]">
                        {event.message}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div className="panel p-12 text-center text-xs text-[var(--color-muted)]">
              Select an incident from the log to inspect correlation evidence and remediation proposals.
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
