/**
 * VAULT Operations components — dense terminal-HUD pieces.
 */
import { useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Link } from "wouter";
import { toast } from "sonner";
import {
  Activity, Box, CheckCircle2, XCircle, Cpu, Zap, Clock, FileText, FileImage, FileJson, FileArchive, File as FileIcon,
} from "lucide-react";
import {
  OPS_STATUS_META, LOG_HEX, PHASES, type OpsRun, type LogLevel, type Phase, type Artifact,
} from "@/lib/vaultops-data";

const fmtElapsed = (s: number) => {
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
};

/* ── LEFT · run list ───────────────────────────────────────────────────────── */
export function RunList({
  runs, activeId, onSelect,
}: { runs: OpsRun[]; activeId: string; onSelect: (id: string) => void }) {
  return (
    <div className="vops-panel flex min-h-0 flex-col">
      <Header label="ACTIVE RUNS" right={`${runs.length}`} />
      <div className="vops-scroll flex min-h-0 flex-1 flex-col gap-px overflow-y-auto p-1.5">
        {runs.map((r) => {
          const meta = OPS_STATUS_META[r.status];
          return (
            <button
              key={r.id}
              data-active={r.id === activeId}
              onClick={() => onSelect(r.id)}
              className="vops-row rounded-md px-2.5 py-2 text-left"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-[0.66rem] font-semibold text-[#DCE8F7]">{r.name}</span>
              </div>
              <div className="mt-1.5 flex items-center justify-between">
                <span className="vops-badge" style={{ color: meta.hex }}>
                  {r.status === "running" && <span className="mr-1 inline-block h-1 w-1 animate-pulse rounded-full align-middle" style={{ background: meta.hex }} />}
                  {meta.label}
                </span>
                <span className="text-[0.56rem] text-[var(--vops-tx-dim)]">{fmtElapsed(r.elapsedS)}</span>
              </div>
              <div className="mt-1 flex items-center gap-1.5 text-[0.54rem] text-[var(--vops-tx-dim)]">
                <Cpu className="h-2.5 w-2.5" style={{ color: meta.hex }} /> {r.agent.handle} · {r.id}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ── CENTER · run header ───────────────────────────────────────────────────── */
export function RunHeader({ run }: { run: OpsRun }) {
  const meta = OPS_STATUS_META[run.status];
  return (
    <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[var(--vops-line-soft)] px-4 py-3">
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <span className="vops-badge" style={{ color: meta.hex }}>{meta.label}</span>
          <span className="text-[0.56rem] text-[var(--vops-tx-dim)]">{run.id}</span>
        </div>
        <h1 className="font-head mt-1.5 truncate text-lg font-bold tracking-tight text-[#E6F3FF]">{run.name}</h1>
      </div>
      <div className="flex gap-5 text-[0.6rem] text-[var(--vops-tx-dim)]">
        <Meta k="TRIGGERED BY" v={run.triggeredBy} />
        <Meta k="STARTED" v={run.startedAt} />
        <Meta k="TARGET" v={run.target} />
        <Meta k="ELAPSED" v={fmtElapsed(run.elapsedS)} hex="#00D4FF" />
      </div>
    </div>
  );
}
function Meta({ k, v, hex }: { k: string; v: string; hex?: string }) {
  return (
    <div className="leading-tight">
      <div className="text-[0.5rem] uppercase tracking-[0.16em] text-[var(--vops-tx-dim)]">{k}</div>
      <div className="mt-0.5 max-w-[140px] truncate text-[0.68rem] font-semibold" style={{ color: hex ?? "#DCE8F7" }}>{v}</div>
    </div>
  );
}

/* ── CENTER · phase pipeline ───────────────────────────────────────────────── */
export function PhasePipeline({ phaseIndex, failed }: { phaseIndex: number; failed?: boolean }) {
  return (
    <div className="px-4 py-3">
      <div className="flex items-center">
        {PHASES.map((p, i) => {
          const done = i < phaseIndex;
          const current = i === phaseIndex;
          const hex = failed && current ? "#FB7185" : done ? "#10B981" : current ? "#00D4FF" : "rgba(150,173,204,0.35)";
          return (
            <div key={p} className="flex flex-1 items-center last:flex-none">
              <div className="flex flex-col items-center gap-1.5">
                <div
                  className="flex h-7 w-7 items-center justify-center rounded-full border text-[0.6rem] font-bold"
                  style={{
                    color: hex, borderColor: hex,
                    background: done ? "rgba(16,185,129,0.12)" : current ? "rgba(0,212,255,0.12)" : "transparent",
                    boxShadow: current ? `0 0 12px ${hex}66` : "none",
                  }}
                >
                  {done ? "✓" : i + 1}
                </div>
                <span className="text-[0.54rem] uppercase tracking-wider" style={{ color: current ? hex : "var(--vops-tx-dim)" }}>{p}</span>
              </div>
              {i < PHASES.length - 1 && (
                <div className="vops-phase-line mx-2 flex-1">
                  <div className={`vops-phase-line-fill ${current ? "vops-phase-flow" : ""}`} style={{ width: done ? "100%" : current ? "50%" : "0%" }} />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ── CENTER · live log ─────────────────────────────────────────────────────── */
export type LogEntry = { t: string; level: LogLevel; msg: string };
export function LiveLog({ entries, streaming }: { entries: LogEntry[]; streaming: boolean }) {
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [entries.length]);
  return (
    <div className="relative flex min-h-0 flex-1 flex-col border-t border-[var(--vops-line-soft)]">
      <div className="flex items-center justify-between px-4 py-1.5">
        <span className="flex items-center gap-1.5 text-[0.56rem] uppercase tracking-[0.18em] text-[#00D4FF]">
          <Activity className="h-3 w-3" /> Live Log
        </span>
        <span className="text-[0.54rem] text-[var(--vops-tx-dim)]">{entries.length} lines · stdout</span>
      </div>
      <div className="vops-scroll vops-log min-h-0 flex-1 overflow-y-auto px-4 pb-3">
        {entries.map((e, i) => (
          <div key={i} className="vops-log-line flex gap-2.5">
            <span className="shrink-0 text-[var(--vops-tx-dim)]">{e.t}</span>
            <span className="shrink-0" style={{ color: LOG_HEX[e.level] }}>
              {e.level === "ok" ? "✓" : e.level === "warn" ? "!" : e.level === "err" ? "✗" : "›"}
            </span>
            <span style={{ color: e.level === "info" ? "#B8C9E0" : LOG_HEX[e.level] }}>{e.msg}</span>
          </div>
        ))}
        {streaming && <div className="vops-log-line vops-caret pl-[3.4rem] text-[#00D4FF]" />}
        <div ref={endRef} />
      </div>
    </div>
  );
}

/* ── RIGHT · artifacts ─────────────────────────────────────────────────────── */
const iconFor = (name: string) => {
  if (name.endsWith(".png") || name.endsWith(".jpg")) return FileImage;
  if (name.endsWith(".json")) return FileJson;
  if (name.endsWith(".zip")) return FileArchive;
  if (name.endsWith(".md") || name.endsWith(".pdf")) return FileText;
  return FileIcon;
};
export function Artifacts({ artifacts }: { artifacts: Artifact[] }) {
  return (
    <div className="vops-panel flex min-h-0 flex-col">
      <Header label="ARTIFACTS" right={`${artifacts.length}`} icon={<Box className="h-3 w-3" />} />
      <div className="vops-scroll flex min-h-0 flex-1 flex-col gap-px overflow-y-auto p-1.5">
        <AnimatePresence initial={false}>
          {artifacts.map((a) => {
            const Icon = iconFor(a.name);
            const hex = a.status === "ready" ? "#10B981" : a.status === "writing" ? "#00D4FF" : "#F59E0B";
            return (
              <motion.button
                key={a.name}
                layout
                initial={{ opacity: 0, x: 8 }}
                animate={{ opacity: 1, x: 0 }}
                onClick={() => toast(a.name, { description: `${a.size} · ${a.status} · phase ${a.phase}` })}
                className="vops-row flex items-center gap-2 rounded-md px-2.5 py-2 text-left"
              >
                <Icon className="h-3.5 w-3.5 shrink-0" style={{ color: hex }} />
                <span className="min-w-0 flex-1 truncate text-[0.64rem] text-[#DCE8F7]">{a.name}</span>
                <span className="shrink-0 text-[0.54rem] text-[var(--vops-tx-dim)]">{a.size}</span>
              </motion.button>
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );
}

/* ── RIGHT · approval gate ─────────────────────────────────────────────────── */
export function ApprovalGate({
  run, onApprove, onReject,
}: { run: OpsRun; onApprove: () => void; onReject: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="vops-panel vops-panel-cy flex flex-col"
      style={{ borderColor: "rgba(245,158,11,0.4)" }}
    >
      <Header label="APPROVAL GATE" right="HOLD" rightHex="#F59E0B" icon={<Clock className="h-3 w-3" style={{ color: "#F59E0B" }} />} />
      <div className="p-3">
        <div className="text-[0.6rem] font-semibold uppercase tracking-wider text-[#F59E0B]">{run.preview.title}</div>
        <div className="vops-panel mt-2 space-y-1 p-2.5">
          {run.preview.lines.map((l, i) => (
            <div key={i} className="text-[0.62rem] leading-snug text-[#B8C9E0]">{l}</div>
          ))}
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            onClick={onApprove}
            className="flex items-center justify-center gap-1.5 rounded-md py-2 text-[0.62rem] font-bold uppercase tracking-wider text-[#03100A] transition-all hover:brightness-110 active:scale-95"
            style={{ background: "#10B981", boxShadow: "0 0 16px -4px #10B981" }}
          >
            <CheckCircle2 className="h-3.5 w-3.5" /> Approve
          </button>
          <button
            onClick={onReject}
            className="flex items-center justify-center gap-1.5 rounded-md border py-2 text-[0.62rem] font-bold uppercase tracking-wider transition-all hover:bg-[#FB7185]/10 active:scale-95"
            style={{ borderColor: "rgba(251,113,133,0.5)", color: "#FB7185" }}
          >
            <XCircle className="h-3.5 w-3.5" /> Reject
          </button>
        </div>
      </div>
    </motion.div>
  );
}

/* ── RIGHT · agent card ────────────────────────────────────────────────────── */
export function AgentCard({ run }: { run: OpsRun }) {
  const a = run.agent;
  return (
    <div className="vops-panel">
      <Header label="AGENT" right={a.dept} icon={<Cpu className="h-3 w-3" />} />
      <div className="p-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-md border border-[var(--vops-line)] text-[0.6rem] font-bold text-[#00D4FF]" style={{ background: "rgba(0,212,255,0.08)" }}>
            {a.handle.split("-")[0].slice(0, 2)}
          </div>
          <div className="min-w-0">
            <div className="truncate text-[0.72rem] font-semibold text-[#E6F3FF]">{a.handle}</div>
            <div className="truncate text-[0.56rem] text-[var(--vops-tx-dim)]">{a.role}</div>
          </div>
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2 text-center">
          <Stat icon={<Cpu className="h-3 w-3" />} label="MODEL" value={a.model.split(" · ")[0]} />
          <Stat icon={<Zap className="h-3 w-3" />} label="TOKENS" value={`${(a.tokens / 1000).toFixed(1)}k`} />
          <Stat icon={<Clock className="h-3 w-3" />} label="LATENCY" value={`${a.latencyMs}ms`} />
        </div>
      </div>
    </div>
  );
}
function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="vops-panel px-1.5 py-2">
      <div className="flex justify-center text-[#00D4FF]">{icon}</div>
      <div className="mt-1 truncate text-[0.62rem] font-semibold text-[#DCE8F7]">{value}</div>
      <div className="text-[0.46rem] uppercase tracking-wider text-[var(--vops-tx-dim)]">{label}</div>
    </div>
  );
}

/* ── BOTTOM · status bar ───────────────────────────────────────────────────── */
export function OpsStatusBar({
  runCount, approvals, elapsed, throughput,
}: { runCount: number; approvals: number; elapsed: string; throughput: number }) {
  return (
    <div className="vops-panel flex items-center justify-between px-4 py-2">
      <div className="flex items-center gap-5 text-[0.58rem] uppercase tracking-wider">
        <BItem label="RUNS" value={`${runCount}`} hex="#00D4FF" pulse />
        <BItem label="APPROVALS" value={`${approvals}`} hex="#F59E0B" />
        <BItem label="ELAPSED" value={elapsed} hex="#B8C9E0" />
        <BItem label="THROUGHPUT" value={`${throughput.toLocaleString()} tok/s`} hex="#10B981" />
      </div>
      <Link href="/vault" className="text-[0.56rem] uppercase tracking-wider text-[var(--vops-tx-dim)] transition-colors hover:text-[#00D4FF]">
        ‹ back to cockpit
      </Link>
    </div>
  );
}
function BItem({ label, value, hex, pulse }: { label: string; value: string; hex: string; pulse?: boolean }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className="inline-block h-1.5 w-1.5 rounded-full" style={{ background: hex, boxShadow: `0 0 6px ${hex}`, animation: pulse ? "v-bar 1.5s ease-in-out infinite" : undefined }} />
      <span className="text-[var(--vops-tx-dim)]">{label}</span>
      <span className="font-semibold" style={{ color: hex }}>{value}</span>
    </span>
  );
}

function Header({ label, right, rightHex, icon }: { label: string; right?: string; rightHex?: string; icon?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between border-b border-[var(--vops-line-soft)] px-3 py-2">
      <span className="flex items-center gap-1.5 text-[0.56rem] uppercase tracking-[0.18em] text-[#DCE8F7]">
        {icon && <span className="text-[#00D4FF]">{icon}</span>}{label}
      </span>
      {right && <span className="text-[0.54rem] uppercase tracking-wider" style={{ color: rightHex ?? "var(--vops-tx-dim)" }}>{right}</span>}
    </div>
  );
}
