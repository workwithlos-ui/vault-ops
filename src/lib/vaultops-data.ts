/**
 * VAULT Operations — execution detail data model.
 * Dense terminal-HUD: runs progress through phases while a live log streams,
 * artifacts accumulate, and an approval gate appears at the Approve phase.
 * All mock; streaming is simulated client-side.
 */

export type OpsRunStatus = "running" | "approval" | "complete" | "failed" | "queued";

export const OPS_STATUS_META: Record<OpsRunStatus, { label: string; hex: string }> = {
  running: { label: "RUNNING", hex: "#00D4FF" },
  approval: { label: "WAITING APPROVAL", hex: "#F59E0B" },
  complete: { label: "COMPLETE", hex: "#10B981" },
  failed: { label: "FAILED", hex: "#FB7185" },
  queued: { label: "QUEUED", hex: "#8B5CF6" },
};

export const PHASES = ["Research", "Draft", "QA", "Approve", "Export"] as const;
export type Phase = (typeof PHASES)[number];

export type LogLevel = "info" | "ok" | "warn" | "err";
export const LOG_HEX: Record<LogLevel, string> = {
  info: "#00D4FF",
  ok: "#10B981",
  warn: "#F59E0B",
  err: "#FB7185",
};

export type Artifact = { name: string; size: string; status: "ready" | "writing" | "queued"; phase: Phase };

export type Agent = {
  handle: string;
  role: string;
  model: string;
  tokens: number;
  latencyMs: number;
  dept: string;
};

export type OpsRun = {
  id: string;
  name: string;
  status: OpsRunStatus;
  triggeredBy: string;
  target: string;
  startedAt: string; // HH:MM:SS
  elapsedS: number;
  phaseIndex: number; // 0..PHASES.length-1
  agent: Agent;
  artifacts: Artifact[];
  preview: { title: string; lines: string[] };
};

// ── log line templates per phase ────────────────────────────────────────────
export const PHASE_LOGS: Record<Phase, { level: LogLevel; msg: string }[]> = {
  Research: [
    { level: "info", msg: "boot: spinning up sandbox · runtime=edge · region=us-east" },
    { level: "info", msg: "fetch: pulling reference corpus (4 sources)" },
    { level: "ok", msg: "indexed 1,284 snippets · dedup → 612 unique" },
    { level: "info", msg: "embedding query vector · dim=1536" },
    { level: "warn", msg: "source[3] rate-limited · retrying with backoff 1.2s" },
    { level: "ok", msg: "retrieved top-12 passages · mean score 0.81" },
    { level: "info", msg: "synthesizing research brief · outline=6 sections" },
  ],
  Draft: [
    { level: "info", msg: "draft: generating slide copy · model=forge-l" },
    { level: "ok", msg: "slide 1/8 written · hook scored 0.92" },
    { level: "ok", msg: "slide 2/8 written · CTA inserted" },
    { level: "info", msg: "applying brand voice profile · tone=authoritative" },
    { level: "warn", msg: "slide 5 exceeds char budget (148/120) · compressing" },
    { level: "ok", msg: "slides 3-8 written · readability grade 7.4" },
    { level: "info", msg: "rendering PNG assets · 1080x1350 · 8 frames" },
  ],
  QA: [
    { level: "info", msg: "qa: running factual consistency pass" },
    { level: "ok", msg: "claim-check 14/14 grounded · 0 hallucinations" },
    { level: "info", msg: "qa: spell + grammar sweep" },
    { level: "warn", msg: "2 passive-voice flags · auto-rewrite applied" },
    { level: "ok", msg: "brand-safety scan clear · profanity=0 · risk=low" },
    { level: "ok", msg: "accessibility: alt-text generated for 8 assets" },
  ],
  Approve: [
    { level: "info", msg: "approve: packaging preview for human gate" },
    { level: "warn", msg: "HOLD · awaiting reviewer decision" },
  ],
  Export: [
    { level: "info", msg: "export: assembling deliverable bundle" },
    { level: "ok", msg: "zipped 11 files · 4.2 MB" },
    { level: "ok", msg: "wrote manifest.json · checksum verified" },
    { level: "ok", msg: "deliverable ready · handed to Output Library" },
  ],
};

export const PHASE_ARTIFACTS: Record<Phase, Artifact[]> = {
  Research: [
    { name: "research-brief.md", size: "11 KB", status: "ready", phase: "Research" },
    { name: "sources.json", size: "3 KB", status: "ready", phase: "Research" },
  ],
  Draft: [
    { name: "copy.md", size: "6 KB", status: "ready", phase: "Draft" },
    { name: "slide-01.png", size: "412 KB", status: "ready", phase: "Draft" },
    { name: "slide-02.png", size: "388 KB", status: "ready", phase: "Draft" },
    { name: "slide-03.png", size: "401 KB", status: "ready", phase: "Draft" },
  ],
  QA: [
    { name: "qa-report.md", size: "4 KB", status: "ready", phase: "QA" },
    { name: "claim-check.json", size: "2 KB", status: "ready", phase: "QA" },
  ],
  Approve: [{ name: "preview.pdf", size: "1.1 MB", status: "ready", phase: "Approve" }],
  Export: [
    { name: "deliverable.zip", size: "4.2 MB", status: "ready", phase: "Export" },
    { name: "manifest.json", size: "1 KB", status: "ready", phase: "Export" },
  ],
};

const AGENTS: Agent[] = [
  { handle: "ATLAS-07", role: "Content Architect", model: "forge-l · 70B", tokens: 18420, latencyMs: 214, dept: "Content" },
  { handle: "ORION-03", role: "Research Synthesizer", model: "forge-r · 34B", tokens: 12880, latencyMs: 188, dept: "Research" },
  { handle: "VEGA-11", role: "QA Sentinel", model: "forge-q · 8B", tokens: 6240, latencyMs: 96, dept: "Operations" },
  { handle: "NOVA-02", role: "Pipeline Compiler", model: "forge-l · 70B", tokens: 21030, latencyMs: 232, dept: "Operations" },
];

export const SEED_OPS_RUNS: OpsRun[] = [
  {
    id: "VR1A2",
    name: "BUILD CAROUSEL · AI FOLLOW-UP AGENTS",
    status: "running",
    triggeredBy: "los",
    target: "AI for business owners",
    startedAt: "22:08:14",
    elapsedS: 96,
    phaseIndex: 1,
    agent: AGENTS[0],
    artifacts: [...PHASE_ARTIFACTS.Research, PHASE_ARTIFACTS.Draft[0]],
    preview: {
      title: "Carousel · AI Follow-Up Agents",
      lines: [
        "SLIDE 1 — Stop losing leads to slow follow-up.",
        "SLIDE 2 — 78% of buyers pick whoever replies first.",
        "SLIDE 3 — An AI follow-up agent answers in <60s, 24/7.",
        "SLIDE 8 — CTA: Deploy your follow-up agent this week.",
      ],
    },
  },
  {
    id: "CF233",
    name: "CLIENT FACTORY · ACME CAPITAL",
    status: "approval",
    triggeredBy: "ops",
    target: "Acme Capital onboarding",
    startedAt: "22:01:50",
    elapsedS: 372,
    phaseIndex: 3,
    agent: AGENTS[3],
    artifacts: [...PHASE_ARTIFACTS.Research, ...PHASE_ARTIFACTS.Draft, ...PHASE_ARTIFACTS.QA, ...PHASE_ARTIFACTS.Approve],
    preview: {
      title: "Client Package · Acme Capital",
      lines: [
        "INCLUDES — Brand kit, install docs, SOP bundle.",
        "INSTALL — 1-click deploy script + env template.",
        "DOCS — 14-page onboarding guide, QA checklist.",
        "STATUS — Ready for reviewer approval.",
      ],
    },
  },
  {
    id: "PL118",
    name: "PROCESS LEADS · INBOUND Q3",
    status: "complete",
    triggeredBy: "sales",
    target: "inbound_leads_q3.csv",
    startedAt: "21:54:02",
    elapsedS: 218,
    phaseIndex: 4,
    agent: AGENTS[1],
    artifacts: [...PHASE_ARTIFACTS.Research, ...PHASE_ARTIFACTS.QA, ...PHASE_ARTIFACTS.Export],
    preview: {
      title: "Lead Scoring · Q3 Inbound",
      lines: ["412 leads scored.", "38 hot · 121 warm · 253 cold.", "Routed to Sales queue.", "Export complete."],
    },
  },
  {
    id: "FP907",
    name: "FINANCIAL PULSE · Q3 CASH",
    status: "running",
    triggeredBy: "finance",
    target: "Q3 cash position",
    startedAt: "22:09:31",
    elapsedS: 41,
    phaseIndex: 0,
    agent: AGENTS[1],
    artifacts: [PHASE_ARTIFACTS.Research[0]],
    preview: {
      title: "Financial Pulse · Q3",
      lines: ["Pulling ledger inputs…", "Computing runway + burn.", "MRR delta vs Q2.", "Draft pending."],
    },
  },
  {
    id: "CI455",
    name: "CERTIFIED INSTALL · ENGINE V2",
    status: "failed",
    triggeredBy: "los",
    target: "Carousel Engine v2",
    startedAt: "21:47:12",
    elapsedS: 64,
    phaseIndex: 2,
    agent: AGENTS[2],
    artifacts: [...PHASE_ARTIFACTS.Research],
    preview: {
      title: "Certified Install · Engine v2",
      lines: ["Build halted at QA.", "Dependency lock mismatch.", "Retry queued.", "—"],
    },
  },
];

export const seededLogFor = (run: OpsRun): { t: string; level: LogLevel; msg: string }[] => {
  const out: { t: string; level: LogLevel; msg: string }[] = [];
  const base = run.startedAt.split(":").map(Number);
  let sec = base[0] * 3600 + base[1] * 60 + base[2];
  for (let p = 0; p <= run.phaseIndex; p++) {
    const phase = PHASES[p];
    const lines = PHASE_LOGS[phase];
    const take = p < run.phaseIndex ? lines.length : Math.max(2, Math.ceil(lines.length / 2));
    for (let i = 0; i < take; i++) {
      sec += 3 + Math.floor(Math.random() * 6);
      const hh = String(Math.floor(sec / 3600) % 24).padStart(2, "0");
      const mm = String(Math.floor(sec / 60) % 60).padStart(2, "0");
      const ss = String(sec % 60).padStart(2, "0");
      out.push({ t: `${hh}:${mm}:${ss}`, level: lines[i].level, msg: `[${phase.toLowerCase()}] ${lines[i].msg}` });
    }
  }
  return out;
};
