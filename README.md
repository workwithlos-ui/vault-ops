# VAULT Operations

Standalone React + Vite + Tailwind + Framer Motion dashboard.
Extracted from the VAULT AI Agent Command Center suite.

## Quick Start

```bash
npm install
npm run dev
```

Then open http://localhost:5173

## Stack
- React 19 + TypeScript
- Vite 7
- Tailwind CSS 4
- Framer Motion 12
- Recharts 2
- shadcn/ui primitives (Radix UI)
- Lucide React icons

## Structure
```
src/
  components/
    vaultops/      ← dashboard-specific components
    ui/          ← shadcn/ui primitives
  contexts/      ← ThemeContext
  hooks/         ← useMobile, usePersistFn, useComposition
  lib/
    utils.ts     ← cn() helper
    *-data.ts    ← mock data
  pages/
    Dashboard.tsx ← main page
  App.tsx
  main.tsx
  index.css
```
