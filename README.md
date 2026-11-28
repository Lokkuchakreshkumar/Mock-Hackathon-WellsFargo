# Mock-Hackathon-WellsFargo

Mock hackathon platform where participants submit Figma designs for evaluation.

## Goal

Participants submit a Figma design (uploaded image/PDF or a Figma link). Submitted designs are evaluated in two ways:

- **Deterministic** — rule-based checks
- **AI-assisted** — model-driven review

## Status

Frontend only: explainer + submission interface. The evaluation engine, backend, sign-in, and calls to evaluation services are out of scope for this build. This is a mock exercise and is not affiliated with Wells Fargo.

## Stack

Next.js (App Router), React, and Tailwind CSS. Plain JSX, no TypeScript and no extra runtime dependencies.

The team's project doc recommends Next.js App Router + TypeScript + Tailwind + shadcn/ui. This member build deliberately stays on the current working stack (Next.js 16 + React 19 + Tailwind 4, plain JSX); the TypeScript/shadcn migration is not part of this scope.

## Scope

This is Member 1's workstream only: the student-facing submission experience for the group project "AI-Assisted UX Assignment Evaluation" (Barabari Collective | Code for Good 2026 — Hyderabad). Upload of PNG/JPG/PDF plus an optional Figma URL is in scope. Full Canva and other third-party design-platform integrations, evaluation logic, scoring, rubric builder, facilitator dashboard, approval/publish flow, student login/auth, backend, database, LMS rebuild, and Supabase are out of scope. No evaluation results are produced or claimed here.

## Run locally

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

Production build (optional):

```bash
npm run build
npm run start
```

## Files

- `app/page.jsx` — page sections: header, hero, three steps, two evaluation paths, submission area, "what happens next", footer.
- `app/layout.jsx` — root layout and metadata.
- `app/globals.css` — Tailwind import, design tokens, indeterminate progress animation, reduced-motion rules.
- `components/SubmissionPanel.jsx` — interactive submission flow: upload/Figma modes, validation states, Figma link parsing, embed preview.
- `components/Icon.jsx`, `components/IconSprite.jsx` — inline SVG icon set (works offline).
- `components/PlaceholderLink.jsx` — footer placeholder links.

## QA note

The network-error state is deterministic and has no random failures. To view it, open `http://localhost:3000/?state=network`, attach a source, and choose **Evaluate design**. **Retry** clears the flag and completes the flow.

Embed previews are created from the parsed Figma URL. If the iframe does not report a load within 8 seconds, the amber "preview unavailable" state appears and submission stays enabled. No evaluation results are ever produced or claimed.
