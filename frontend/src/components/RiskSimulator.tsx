
"use client";

import { useState } from "react";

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

const API = process.env.NEXT_PUBLIC_API_URL;

export default function RiskSimulator({
    flags,
    projectId,
    onResult,
}: Props) {
    const [flag, setFlag] = useState(flags[0] ?? "");
    const [rollout, setRollout] = useState(25);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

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
                throw new Error("Risk simulation failed");
            }

            onResult(await response.json());
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Unknown error"
            );
        } finally {
            setLoading(false);
        }
    }

    return (
        <section className="space-y-5 rounded-xl border border-slate-800 bg-slate-900/50 p-6">
            <div>
                <h2 className="text-lg font-semibold">
                    Release risk simulator
                </h2>
                <p className="text-sm text-slate-400">
                    Analyze a proposed rollout without changing Flagsmith.
                </p>
            </div>

            <div>
                <label className="mb-2 block text-sm text-slate-400">
                    Feature flag
                </label>
                <select
                    value={flag || flags[0] || ""}
                    onChange={(event) => setFlag(event.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3"
                >
                    {flags.map((name) => (
                        <option key={name} value={name}>
                            {name}
                        </option>
                    ))}
                </select>
            </div>

            <div>
                <label className="flex justify-between text-sm">
                    <span>Proposed rollout</span>
                    <span>{rollout}%</span>
                </label>
                <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={rollout}
                    onChange={(event) =>
                        setRollout(Number(event.target.value))
                    }
                    className="mt-3 w-full accent-blue-500"
                />
            </div>

            {error && (
                <p className="text-sm text-red-400">{error}</p>
            )}

            <button
                onClick={simulate}
                disabled={loading || flags.length === 0}
                className="w-full rounded-lg bg-blue-600 px-4 py-3 font-medium disabled:opacity-50"
            >
                {loading ? "Analyzing..." : "Analyze release"}
            </button>
        </section>
    );
}
