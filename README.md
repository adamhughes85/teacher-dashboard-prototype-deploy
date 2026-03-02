# Next.js Teacher Dashboard Prototype

React + Next.js + TypeScript implementation of the Teacher Dashboard mock, including:

- `Overview` and `Classroom tools` views (header toggle)
- Classroom atmosphere tool
- Noise meter tool (Web Audio API)
- Random student selector
  - Spotlight reveal with selected-row highlight
- Timer with optional atmosphere stop + end chime link
- Responsive layout for desktop/tablet/mobile

## Tech Stack

- Next.js (App Router)
- React
- TypeScript
- Global CSS with `studio-sys-color-*` token variables

## Run Locally

```bash
cd /Users/adamhughes/Desktop/Codex/Teacher Dashboard/mockups/next-teacher-dashboard-prototype
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Quality Checks

```bash
npm run typecheck
npm run lint
npm run test
```

## Project Structure

- `src/app/page.tsx`: app entry page
- `src/components/dashboard/DashboardPrototype.tsx`: top-level dashboard composition
- `src/components/dashboard/overview/OverviewTab.tsx`: overview tab content
- `src/components/dashboard/tools/ToolsTab.tsx`: classroom tools tab content
- `src/hooks/useDashboardMockState.ts`: typed state/actions + event bus wiring
- `src/lib/types.ts`: domain and event contracts
- `src/lib/mockData.ts`: seeded class and student data

## Notes

- Noise Meter requests microphone permission in browser; no raw audio is stored.
