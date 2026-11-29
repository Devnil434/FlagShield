"use client";

import { useState, useEffect } from "react";

type Props = {
  flags: string[];
  projectId: string;
  onResult: (result: SimulationResult) => void;
};

export type SimulationResult = {
  flag_key: string;
  rollout_percentage: number;
  blast_radius: {
    direct_services: { id: number; name: string }[];
    indirect_services: { id: number; name: string }[];
    affected_count: number;
    blast_radius_percentage: number;
  };
  risk: {
    risk_score: number | null;
    risk_level: string;
    provisional?: boolean;
    telemetry_coverage_percentage: number;
    recommendations?: string[];
    contributions?: Record<string, number>;
  };
};

const API = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8001";

export default function RiskSimulator({
  flags,
  projectId,
  onResult,
}: Props) {
  const [flag, setFlag] = useState(flags[0] ?? "");
  const [rollout, setRollout] = useState(25);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!flag && flags.length > 0) {
      const initialFlag = flags[0];
      setFlag(initialFlag);

      // Automatically run initial simulation so assessment renders immediately
      fetch(`${API}/api/intelligence/simulate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          flag_key: initialFlag,
          project_id: projectId,
          rollout_percentage: rollout,
        }),
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data) onResult(data);
        })
        .catch(() => {});
    }
  }, [flags, flag, projectId, rollout, onResult]);

  async function simulate() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        `${API}/api/intelligence/simulate`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            flag_key: flag || flags[0],
            project_id: projectId,
            rollout_percentage: rollout,
          }),
        }
      );

      if (!response.ok) {
        throw new Error("Risk simulation calculation failed");
      }

      onResult(await response.json());
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unexpected simulation error"
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="panel p-5 space-y-5">
      <div>
        <h2 className="text-base font-medium text-[var(--color-ink)]">
          Rollout risk simulation
        </h2>
        <p className="mt-1 text-xs text-[var(--color-muted)]">
          Compute potential blast radius and telemetry coverage before applying changes.
        </p>
      </div>

      <div className="space-y-1.5">
        <label className="text-xs text-[var(--color-muted)]">
          Target feature flag
        </label>
        <select
          value={flag || flags[0] || ""}
          onChange={(event) => setFlag(event.target.value)}
          className="w-full rounded-[var(--radius-pill)] border border-[var(--color-rule)] bg-[var(--color-paper-3)] px-3 py-2 text-sm text-[var(--color-ink)] font-mono outline-none focus:border-[var(--color-focus)]"
        >
          {flags.map((name) => (
            <option key={name} value={name} className="bg-[var(--color-paper-3)] text-[var(--color-ink)]">
              {name}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-1.5">
        <div className="flex justify-between text-xs text-[var(--color-muted)]">
          <span>Proposed rollout</span>
          <span className="measured text-[var(--color-ink)]">{rollout}%</span>
        </div>
        <input
          type="range"
          min={0}
          max={100}
          step={5}
          value={rollout}
          onChange={(event) => setRollout(Number(event.target.value))}
          className="w-full accent-[var(--color-accent)] cursor-pointer"
        />
      </div>

      {error && (
        <div className="chip chip-bad measured w-full justify-center py-2">
          {error}
        </div>
      )}

      <button
        onClick={simulate}
        disabled={loading || flags.length === 0}
        className="btn-console w-full py-2.5 font-semibold text-black bg-[#f59e0b] hover:bg-[#d97706] active:scale-[0.99] cursor-pointer shadow-sm transition-all disabled:opacity-50"
      >
        {loading ? "Simulating blast radius..." : "Simulate blast radius"}
      </button>
    </div>
  );
}
