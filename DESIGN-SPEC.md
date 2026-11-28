# Mock-Hackathon-WellsFargo — Frontend Design Spec

Status: implementation-ready spec. Frontend only — the evaluation engine is out of scope. Single-page site. Working branch `chakresh_working`.

Evidence note (honest): the design-reference workers did not produce screenshots this run, so no contact sheet was reviewed. Visual direction below is grounded in (a) observed Wells Fargo brand values from published brand references and Wells Fargo's own history page and (b) design-principle inference, each labelled. Figma-link rules are observed from Figma's official developer docs. No screen is claimed as seen.

---

## 1. Page architecture

One scrollable page, top to bottom:

1. Header / wordmark bar
2. Hero — what this is + primary CTA
3. How it works — 3 steps
4. Two evaluation paths — deterministic + AI-assisted
5. Submit your design — the core submission panel
6. What happens next — reassurance strip
7. Footer — mock disclaimer

Navigation: wordmark left ("Mock Hackathon" with a small gold rule beneath — brand-adjacent, not the Wells Fargo logo); one anchor "Submit your design" right. On mobile the single text link stays visible; no hamburger needed.

---

## 2. Section-by-section layout

### 2.1 Header
- Full-width bar, 64px desktop / 56px mobile; content max-width 1200px centred.
- Left: wordmark. Right: text link "How it works" and primary button "Submit your design".
- Mobile: wordmark + compact "Submit" button.

### 2.2 Hero (explainer)
- Desktop: two columns ~55/45; mobile: single column. Padding 96px desktop / 56px mobile.
- Left column:
  - Eyebrow pill: `MOCK HACKATHON · WELLS FARGO DESIGN EDITION`
  - H1: `Design it. Submit it. See how it holds up.`
  - Subhead: `A practice challenge: submit a Figma design or an exported image, and get a structured read on how it holds up.`
  - Primary CTA `Submit your design`; secondary text link `See how evaluation works`.
  - Trust line: `PNG, JPG or PDF · or paste a Figma link`.
- Right column: a static preview card showing an abstract design frame with two status badges — `Rules check` and `AI review` — so the evaluation idea is visible without an engine.

### 2.3 How it works
- Heading `Three steps, from file to feedback`; three equal cards in a row (stacked on mobile).
  1. `Create or pick a design` — "Work in Figma, or have a PNG, JPG or PDF ready."
  2. `Submit it` — "Paste a Figma link or upload a file. We check the format and read the right parts."
  3. `Get evaluated` — "See deterministic rule results and an AI-assisted design review."
- Each card: number badge (01/02/03), icon, title, 1–2 sentence body. 1px border, 12px radius, no heavy shadow.

### 2.4 Two evaluation paths
- Heading `Two ways your design gets evaluated`; two equal side-by-side cards (stacked on mobile).
  - `Deterministic checks`: "Fast, repeatable rules. We verify the file opens, the frame is present, required screens exist, naming and structure are consistent, and basic contrast and sizing rules pass. Same input, same result every time."
  - `AI-assisted review`: "A qualitative read of layout hierarchy, clarity, consistency and accessibility. It produces comments and suggestions — it does not replace a human decision."
- Caption under both: "Both paths run on the submission you make here. This mock site shows the submission experience; the evaluation engine is out of scope for this build."
- Cards are visually symmetrical — neither is presented as the premium option.

### 2.5 Submission area (core)
- One elevated panel, max-width 760px desktop, full-width minus gutters on mobile. Heading `Submit your design`.
- Segmented control at top: `Upload a file` | `Paste a Figma link`.

**Mode A — Upload a file**
- Dropzone: min-height 200px desktop / 168px mobile, 2px dashed neutral border, centred content: upload icon, `Drag and drop your design here`, `or`, secondary button `Browse files`, format line `PNG, JPG or PDF · up to 10 MB`.
- Visually hidden but keyboard/label-reachable `<input type="file">` with `accept=".png,.jpg,.jpeg,.pdf,image/png,image/jpeg,application/pdf"`.
- Drag-active: solid brand-red border, light red/gold tint background, label changes to `Drop to attach`.

**Mode B — Paste a Figma link**
- Labelled full-width text input: label `Figma link`, placeholder `https://www.figma.com/design/...`.
- Helper: "Paste a link to a design file or a specific frame. We read the file key and, if present, the selected frame."
- Primary button `Preview design` (or `Evaluate design` if no preview step).
- Small "What links work?" disclosure listing accepted formats (§8).

**Selected source summary (shared)**
- Valid file: row with file type icon, file name, formatted size, `Remove`/`Change` text button.
- Valid Figma link: row with file key and, when present, node id.
- Submit button `Evaluate design`, disabled until a valid source exists.

### 2.6 What happens next
- Three inline items with icons: `Format checked`, `No account needed`, `You can resubmit`. Only claim what the build actually does.

### 2.7 Footer
- `Mock Hackathon · A practice exercise, not affiliated with Wells Fargo.` plus `Rules` / `Privacy` placeholder links.

---

## 3. States

All states are shared across both submission modes and announced through a live region.

| State | Trigger | Visual | Copy |
| --- | --- | --- | --- |
| Idle | Load | Dashed neutral dropzone; empty link input; submit disabled | `Drag and drop your design here` / `Paste a Figma link to get started` |
| Drag-active | File dragged over | Solid brand-red border, tinted bg, icon lifts | `Drop to attach` |
| Uploading / Reading | Valid file chosen or preview requested | Progress bar (indeterminate while reading); row spinner; inputs disabled; button spinner `Uploading…` | `Uploading your design…` |
| Validating | File received / link parsed | Step labels with checks appearing in sequence: `Checking file type` → `Reading design structure` → `Preparing preview` | `Validating your submission…` |
| Success | Validation passes | Teal success callout with check; summary persists; preview thumbnail when available; CTA becomes `Submit another design` | `Looks good — your design is ready for evaluation.` plus, when a node exists, `We found a frame at node 4185:3778.` |
| Error — invalid type | Extension/MIME not PNG/JPG/PDF | Red inline alert under dropzone; red border | `That file type isn't supported. Upload a PNG, JPG or PDF.` |
| Error — too large | Size > 10 MB | Same pattern | `That file is over 10 MB. Try a smaller export.` |
| Error — invalid Figma link | URL fails §8 rules | Red alert under input; red input border | `That doesn't look like a Figma design link. Paste a link like https://www.figma.com/design/...` |
| Error — preview unavailable | Parse OK, embed fails to load | Amber warning callout, not hard failure; retry allowed | `We could read the link but couldn't load a preview. You can still submit.` |
| Error — network/server | Request fails | Red alert with retry button | `Something went wrong on our side. Try again.` + `Retry` |

Rules: switching modes resets the active panel to idle but keeps the other mode's input in memory (no silent loss); file and link are mutually exclusive; format errors reject immediately, links are checked character-for-character per §8; errors appear inline next to the field, not only at page top; success never claims evaluation results.

---

## 4. Responsive behavior

| Breakpoint | Layout |
| --- | --- |
| ≥1024px desktop | Max width 1200px centred. Hero 55/45 two columns. How-it-works 3 columns. Evaluation 2 columns. Submission panel max-width 760px. |
| 640–1023px tablet | Hero 60/40, stacking below ~800px. How-it-works 3→1 column below ~800px. Evaluation 2→1 column below ~720px. Submission panel full width minus 32px gutters. |
| <640px mobile | All single column. Header 56px. Hero padding 56px; H1 drops one scale step. Dropzone min-height 168px. Buttons and segmented control full width. Inputs 16px font (no iOS zoom). Gutters 20px. |

Spacing scale (4px base): 4, 8, 12, 16, 24, 32, 48, 64, 96. Section spacing 96px desktop → 64px tablet → 48px mobile. Touch targets ≥44×44px. Focus ring 2px solid with 2px offset on every interactive element.

---

## 5. Visual direction

**Palette** — brand values observed from published Wells Fargo brand references (`brandcolor.dev`, `brands.nickharty.com`, `brandfetch.com`) and the Wells Fargo history page confirming red+gold heritage;Roles are inferred for this UI:
- Brand red `#D71E28` — primary buttons, active segment, key accents. Hover `#B01C24`.
- Gold `#FFCD41` — thin rule/underline and highlights only; tint `#FFF7E2` for a highlight panel. Caution observed from a brand-analysis source: red-on-gold is ~3.4:1, so use that pair only for large text/blocks, never small text.
- Warm black `#141414` headings; body `#3B3331`; muted `#787070`; disabled `#B5ADAD`.
- Border `#E2DEDE`; linen `#F9F7F6`; sand `#F4F0ED` section background; white `#FFFFFF` surfaces.
- Feedback (inferred): success teal `#0F766E`, warning amber `#B45309`, error red `#B91C1C` (kept distinct from brand red so errors aren't mistaken for branding). Focus blue `#5174B8` and link purple `#5A469B` are observed Wells Fargo web values.

**Typography** — inferred (the real Wells Fargo font is proprietary; these are open substitutes chosen for a trustworthy, friendly financial tone):
- Headings: `Plus Jakarta Sans` or `Inter`, weight 600–700, letter-spacing −0.02em.
- Body/UI: `Inter` 400, line-height 1.5.
- Mono for file keys and node ids: `JetBrains Mono` or `ui-monospace`.
- Scale: H1 48/56 desktop → 36/44 tablet → 30/38 mobile; H2 32/40 → 26/34 → 22/30; H3 20/28 → 18/26; body 16/24; small 14/20; caption 12/16.

**Shape & elevation** — inferred: radii 8px (buttons/inputs), 12px (cards/dropzone), 999px (pills); 1px `#E2DEDE` borders; minimal shadow (`0 1px 2px rgba(20,20,20,.05)` cards, `0 8px 24px rgba(20,20,20,.06)` active panel). No heavy drop shadows or glass effects.

**Iconography** — inferred: 1.75px stroke icons, 20px, Lucide-style set (open, consistent stroke weight).

**Motion** — inferred: 150–250ms ease-out for state changes; determinate/indeterminate progress for upload/validation; respect `prefers-reduced-motion`; no decorative animation that competes with the form.

Note: do not reproduce the Wells Fargo logo or imply official affiliation — the brand's published third-party logo standards restrict both. This is a mock exercise.

---

## 6. Component specs

| Component | Spec |
| --- | --- |
| Primary button | Brand-red fill, white 600-weight text, 8px radius, 12×20px padding, darken on hover, depressed on active, neutral-grey + `not-allowed` when disabled, full width on mobile. |
| Secondary button / text link | Transparent with 1px border or underlined text; link purple or brand red; underline thickens on hover. |
| Segmented control | Two equal segments on tinted track; active segment white surface, subtle shadow, brand-red text; arrow-key navigation. |
| Dropzone | 2px dashed neutral border, 12px radius, 200/168px min-height, centred flex column; drag-active solid brand red + tint; error solid red + alert below. |
| File input | Visually hidden, label-linked, keyboard reachable; `accept` limited to PNG/JPG/PDF. |
| Text input | 1px neutral border, 8px radius, 12×14px padding, 16px font on mobile; focus = 2px focus-blue ring; error = red border + red helper text. |
| Progress bar | 4–6px track, brand-red fill, indeterminate animation while reading, labelled `Uploading your design…`. |
| Status badge | Small pill, 12px text, icon + label; neutral / success teal / warning amber / error red. Used in hero preview and success state. |
| Inline alert | Icon + 1–2 lines, tinted by variant, 8px radius, adjacent to field, `role="alert"`. |
| Card | White, 1px border, 12px radius, 24px padding; hover lift 2px only if interactive. |
| Number badge | 32×32px circle, tinted bg, bold 01/02/03. |

---

## 7. Microcopy (canonical strings)

Use exactly; do not paraphrase in the build.
- Eyebrow `MOCK HACKATHON · WELLS FARGO DESIGN EDITION`
- H1 `Design it. Submit it. See how it holds up.`
- Hero subhead `A practice challenge: submit a Figma design or an exported image, and get a structured read on how it holds up.`
- CTAs `Submit your design`, `See how evaluation works`
- Trust line `PNG, JPG or PDF · or paste a Figma link`
- How-it-works heading `Three steps, from file to feedback`; steps per §2.3
- Evaluation heading `Two ways your design gets evaluated`; cards per §2.4
- Submission heading `Submit your design`; segments `Upload a file` / `Paste a Figma link`
- Dropzone `Drag and drop your design here` / `or` / `Browse files` / `PNG, JPG or PDF · up to 10 MB`; drag-active `Drop to attach`
- Link label `Figma link`; placeholder `https://www.figma.com/design/...`; disclosure `What links work?`
- Buttons `Preview design`, `Evaluate design`, `Submit another design`, `Retry`
- Success `Looks good — your design is ready for evaluation.`; with node `We found a frame at node 4185:3778.`
- Invalid type `That file type isn't supported. Upload a PNG, JPG or PDF.`
- Too large `That file is over 10 MB. Try a smaller export.`
- Invalid link `That doesn't look like a Figma design link. Paste a link like https://www.figma.com/design/...`
- Preview warning `We could read the link but couldn't load a preview. You can still submit.`
- Network `Something went wrong on our side. Try again.`
- Footer `Mock Hackathon · A practice exercise, not affiliated with Wells Fargo.`

---

## 8. Figma-link parsing rules

Source: Figma official developer docs — `developers.figma.com/docs/embeds/embed-figma-file/`, `/docs/embeds/resources/`, `/docs/embeds/embed-kit-2.0/`, `/docs/embeds/embed-figma-prototype/`, `/docs/rest-api/file-endpoints/`, and Figma's `mcp-server-guide` code-connect skill. All rules in this section are **observed** from those docs; the frontend validation choices are labelled **inferred**.

**Accepted URL formats (observed)**
| Shape | Meaning |
| --- | --- |
| `figma.com/design/:file_key/:file_name` | Design file |
| `figma.com/file/:file_key/:file_name` | Design file (legacy form used in REST API docs) |
| `figma.com/design/:file_key/:file_name?m=dev` | Design file in Dev Mode |
| `figma.com/proto/:file_key/:file_name` | Prototype |
| `figma.com/board/:file_key/:file_name` | FigJam board |
| `figma.com/slides/:file_key/:file_name`, `.../deck/...` | Slides |
| `.../design/:fileKey/branch/:branchKey/:name` | Branch — use the branch key |
| `?node-id=X-Y` (e.g. `0-3`, `4185-3778`) | Optional node/frame selection, hyphenated |

Figma's own validation regex (quoted): `/https:\/\/[\w\.-]+\.?figma.com\/([\w-]+)\/([0-9a-zA-Z]{22,128})(?:\/.*)?$/`

**What to extract (observed)**: `fileType` (`design|file|proto|board|slides|deck`), `fileKey` (or `branchKey`), and `nodeId` from `node-id`. File key is 22–128 `[0-9a-zA-Z]`. File name is optional and may change without affecting the embed. Node ids are hyphenated in URLs; Figma docs say convert hyphen to colon (`5-3` → `5:3`) **for the Embed API / REST API**, while the iframe URL keeps the hyphen.

**Build embed/preview URL (observed)**: replace `www`/bare `figma.com` with `embed.figma.com`; base `https://embed.figma.com/{fileType}/{fileKey}`; required `embed-host=<unique-host-name>`; optional `node-id=<hyphenated>`, `mode=m` with value `dev`, `footer`, `viewport-controls`, `page-selector`, `theme=light|dark|system`, and for prototypes `starting-point-node-id`. Docs' example: `https://embed.figma.com/design/BAZsTPbh6W1r66Bdo?embed-host=example-product&node-id=0-3`.

**Frontend validation (inferred from the above)**
1. Host is `figma.com` or a `*.figma.com` subdomain.
2. First path segment is an allowed file type; second is a 22–128 char alphanumeric key.
3. Optional `node-id` matches `\d+-\d+`.
4. Reject `figma.com/community/...`, profile links, missing/short keys, malformed node ids.
5. Normalize: strip the file-name segment; keep `node-id` hyphenated for the iframe `src`, convert to colons only for API calls; handle branch URLs by using the branch key.
6. On success show the parsed key and node id in the summary row (§2.5), then enable `Evaluate design`.

---

## 9. Accessibility & validation notes

- Every state change announced through an `aria-live` region; inline alerts use `role="alert"`.
- Dropzone is operable by keyboard via a labelled file input; drag-and-drop is an enhancement, not the only path.
- The segmented control supports arrow keys; tabs expose `aria-selected`.
- All text meets 4.5:1 contrast on its background; gold is used only as a rule/underline or with large text, per the observed contrast caution.
- Error messages are specific and adjacent to the field; focus moves to the first error on failed submit.
- Respect `prefers-reduced-motion`.

---

## 10. Evidence summary

- **Observed from official docs**: Figma URL formats, file-key/node-id extraction rules, node hyphen→colon conversion, embed URL construction and query parameters (Figma developer docs).
- **Observed from published brand references**: Wells Fargo red `#D71E28` / gold `#FFCD41` / neutral values, red/gold heritage (Wells Fargo history page), and the red-on-gold contrast caution from a brand-analysis source.
- **Inferred**: component roles, layout, typography substitutions, spacing, motion, feedback colors, and frontend validation choices — design decisions for this mock site, not claims about any inspected screen.
- **Not verified**: no reference screenshots were captured or contact sheets reviewed in this run, so no pattern is attributed to a specific reference site.
