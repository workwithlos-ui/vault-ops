/**
 * VAULT Operations — Execution detail view (Dashboard #6)
 * Dense terminal-HUD. The selected run streams a live log (~1.5s cadence),
 * advances through phases, accumulates artifacts, and surfaces an approval
 * gate at the Approve phase. Bloomberg/VS-Code-terminal energy. Mock only.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "wouter";
import { toast } from "sonner";
import {
  RunList, RunHeader, PhasePipeline, LiveLog, Artifacts, ApprovalGate, AgentCard, OpsStatusBar, type LogEntry,
} from "@/components/vaultops/OpsComponents";
import { FaintMesh } from "@/components/vaultops/FaintMesh";
import {
  SEED_OPS_RUNS, PHASES, PHASE_LOGS, PHASE_ARTIFACTS, seededLogFor, type OpsRun, type Artifact,
} from "@/lib/vaultops-data";

const clockStr = () => new Date().toLocaleTimeString("en-GB", { hour12: false });

export default function VaultOps() {
  const [runs, setRuns] = useState<OpsRun[]>(SEED_OPS_RUNS);
  const [activeId, setActiveId] = useState(SEED_OPS_RUNS[0].id);
  const [logs, setLogs] = useState<Record<string, LogEntry[]>>(() => {
    const init: Record<string, LogEntry[]> = {};
    for (const r of SEED_OPS_RUNS) init[r.id] = seededLogFor(r);
    return init;
  });
  // per-run cursor of how many lines of the current phase have been emitted
  const cursor = useRef<Record<string, number>>({});

  const active = useMemo(() => runs.find((r) => r.id === activeId) ?? runs[0], [runs, activeId]);
  const activeLog = logs[activeId] ?? [];
  const streaming = active.status === "running";

  // ── live streaming loop for the ACTIVE running run ─────────────────────────
  useEffect(() => {
    if (active.status !== "running") return;
    const id = active.id;
    const tick = window.setInterval(() => {
      setRuns((prev) =>
        prev.map((r) => {
          if (r.id !== id || r.status !== "running") return r;
          const phase = PHASES[r.phaseIndex];
          const lines = PHASE_LOGS[phase];
          const emitted = cursor.current[id] ?? 0;

          if (emitted < lines.length) {
            // emit next log line for this phase
            const line = lines[emitted];
            setLogs((lg) => ({
              ...lg,
              [id]: [...(lg[id] ?? []), { t: clockStr(), level: line.level, msg: `[${phase.toLowerCase()}] ${line.msg}` }],
            }));
            cursor.current[id] = emitted + 1;
            return { ...r, elapsedS: r.elapsedS + 2 };
          }

          // phase complete → add artifacts, advance phase
          const isLast = r.phaseIndex >= PHASES.length - 1;
          const newArtifacts = mergeArtifacts(r.artifacts, PHASE_ARTIFACTS[phase]);
          if (isLast) {
            setLogs((lg) => ({ ...lg, [id]: [...(lg[id] ?? []), { t: clockStr(), level: "ok", msg: `[done] run complete · all phases passed` }] }));
            return { ...r, status: "complete", artifacts: newArtifacts, elapsedS: r.elapsedS + 2 };
          }
          const nextPhase = PHASES[r.phaseIndex + 1];
          cursor.current[id] = 0;
          // entering Approve → pause for human gate
          if (nextPhase === "Approve") {
            setLogs((lg) => ({ ...lg, [id]: [...(lg[id] ?? []), { t: clockStr(), level: "warn", msg: `[approve] HOLD · awaiting reviewer decision` }] }));
            return { ...r, status: "approval", phaseIndex: r.phaseIndex + 1, artifacts: mergeArtifacts(newArtifacts, PHASE_ARTIFACTS.Approve), elapsedS: r.elapsedS + 2 };
          }
          return { ...r, phaseIndex: r.phaseIndex + 1, artifacts: newArtifacts, elapsedS: r.elapsedS + 2 };
        }),
      );
    }, 1500);
    return () => window.clearInterval(tick);
  }, [active.status, active.id, active.phaseIndex]);

  // elapsed ticker for all running/approval runs
  useEffect(() => {
    const t = window.setInterval(() => {
      setRuns((prev) => prev.map((r) => (r.status === "running" || r.status === "approval" ? { ...r, elapsedS: r.elapsedS + 1 } : r)));
    }, 1000);
    return () => window.clearInterval(t);
  }, []);

  const approve = useCallback(() => {
    setRuns((prev) =>
      prev.map((r) => {
        if (r.id !== activeId) return r;
        cursor.current[r.id] = 0;
        return { ...r, status: "running" as const };
      }),
    );
    setLogs((lg) => ({ ...lg, [activeId]: [...(lg[activeId] ?? []), { t: clockStr(), level: "ok", msg: `[approve] APPROVED by reviewer · resuming → export` }] }));
    toast.success("Approved", { description: "Run resumed → Export phase." });
  }, [activeId]);

  const reject = useCallback(() => {
    setRuns((prev) => prev.map((r) => (r.id === activeId ? { ...r, status: "failed" as const } : r)));
    setLogs((lg) => ({ ...lg, [activeId]: [...(lg[activeId] ?? []), { t: clockStr(), level: "err", msg: `[approve] REJECTED by reviewer · run halted` }] }));
    toast.error("Rejected", { description: "Run halted at approval gate." });
  }, [activeId]);

  const runningCount = useMemo(() => runs.filter((r) => r.status === "running").length, [runs]);
  const approvalCount = useMemo(() => runs.filter((r) => r.status === "approval").length, [runs]);

  return (
    <div className="vops-root flex flex-col gap-2 p-2.5">
      {/* top strip */}
      <div className="vops-panel flex items-center justify-between px-4 py-2">
        <div className="flex items-baseline gap-3">
          <Link href="/" className="font-head text-base font-bold tracking-[0.28em] text-[#E6F3FF] transition-colors hover:text-[#00D4FF]">VAULT</Link>
          <span className="text-[0.56rem] uppercase tracking-[0.3em] text-[#00D4FF]/70">Operations · Execution Detail</span>
        </div>
        <div className="flex items-center gap-4 text-[0.56rem] uppercase tracking-wider text-[var(--vops-tx-dim)]">
          <span className="hidden sm:inline">runner <span className="text-[#10B981]">alive</span></span>
          <span className="hidden sm:inline">node <span className="text-[#00D4FF]">us-east</span></span>
          <Clock />
        </div>
      </div>

      {/* main grid */}
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-2 lg:grid-cols-[250px_minmax(0,1fr)_290px]">
        {/* LEFT */}
        <div className="hidden min-h-0 lg:flex">
          <RunList runs={runs} activeId={activeId} onSelect={setActiveId} />
        </div>

        {/* CENTER */}
        <div className="vops-panel vops-panel-cy relative flex min-h-0 flex-col overflow-hidden">
          <div className="pointer-events-none absolute inset-0 opacity-[0.55]"><FaintMesh /></div>
          <div className="relative z-10 flex min-h-0 flex-1 flex-col">
            <RunHeader run={active} />
            <PhasePipeline phaseIndex={active.phaseIndex} failed={active.status === "failed"} />
            <LiveLog entries={activeLog} streaming={streaming} />
          </div>
        </div>

        {/* RIGHT */}
        <div className="hidden min-h-0 grid-rows-[auto_1fr_auto] gap-2 lg:grid">
          <AgentCard run={active} />
          <div className="min-h-0">
            <Artifacts artifacts={active.artifacts} />
          </div>
          {active.status === "approval" ? (
            <ApprovalGate run={active} onApprove={approve} onReject={reject} />
          ) : (
            <GateIdle status={active.status} />
          )}
        </div>
      </div>

      <OpsStatusBar runCount={runningCount} approvals={approvalCount} elapsed={fmt(active.elapsedS)} throughput={active.agent.tokens} />
    </div>
  );
}

function GateIdle({ status }: { status: OpsRun["status"] }) {
  const map: Record<string, { t: string; hex: string }> = {
    running: { t: "Pipeline in motion · no gate pending", hex: "#00D4FF" },
    complete: { t: "Run complete · deliverable shipped", hex: "#10B981" },
    failed: { t: "Run halted · awaiting retry", hex: "#FB7185" },
    queued: { t: "Queued · awaiting slot", hex: "#8B5CF6" },
  };
  const m = map[status] ?? map.running;
  return (
    <div className="vops-panel flex items-center gap-2 px-3 py-3">
      <span className="inline-block h-1.5 w-1.5 rounded-full" style={{ background: m.hex, boxShadow: `0 0 6px ${m.hex}` }} />
      <span className="text-[0.6rem] uppercase tracking-wider text-[var(--vops-tx-dim)]">{m.t}</span>
    </div>
  );
}

function Clock() {
  const [t, setT] = useState(clockStr());
  useEffect(() => {
    const id = setInterval(() => setT(clockStr()), 1000);
    return () => clearInterval(id);
  }, []);
  return <span className="font-semibold text-[#E6F3FF]">{t}</span>;
}

const fmt = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

function mergeArtifacts(current: Artifact[], add: Artifact[]): Artifact[] {
  const names = new Set(current.map((a) => a.name));
  return [...current, ...add.filter((a) => !names.has(a.name))];
}
