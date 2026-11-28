# AI/UX Evaluation Engine — Boundary, Contract & Usage

> **Authority Notice:** All AI outputs are **draft evaluations** intended to assist human facilitators. The human facilitator remains the final authority on student grades. The engine does **not** calculate or return an authoritative total score; the owning backend computes totals from validated criterion scores.

## 1. Engine Boundary (Scope)

### Responsibilities
The evaluation engine:
- Accepts **assignment context**, **facilitator-defined rubric criteria**, and a **normalized artifact manifest**.
- Runs a staged evaluation pipeline (Observation -> Rubric Mapping & Scoring -> Constructive Feedback).
- Returns a **validated draft evaluation** with criterion-level scores, traceable evidence references, reasoning, recommendations, confidence, human-review flags, and top-level warnings.

### Out of Scope
This module intentionally excludes:
- Student/facilitator UI, authentication, and authorization
- Database persistence, file uploads, and blob/object storage
- Artifact extraction, PDF/Figma parsing, or LMS integration
- Facilitator approval workflows and grade publishing

## 2. Input Contract

### 2.1 Assignment Context (`AssignmentContext`)
- `assignment_id` (str): Identifier of the assignment.
- `title` (str): Assignment title.
- `description` (str): Problem statement / brief.
- `target_users` (str | None): Intended persona or audience.
- `design_intent` (str | None): Expected user goals or design objectives.
- `submission_id` (str | None): Caller-supplied submission identifier (echoed in response).
- `rubric_version` (str | None): Caller-supplied rubric version (echoed in response).

### 2.2 Rubric Criteria (`RubricCriterion`)
- `criterion_id` (str): Unique criterion identifier.
- `name` (str): Short criterion name.
- `description` (str): What the criterion evaluates.
- `max_marks` (float > 0): Maximum achievable marks for this criterion.
- `scoring_guidance` (str): Facilitator guidance for awarding marks.
- `assignment_context` (str | None): Optional criterion-specific context.

### 2.3 Normalized Artifact Manifest (`ArtifactManifest` / `ArtifactItem`)
Supplied by the upstream artifact analyzer (no file ingestion or storage in this engine):
- `artifact_id` (str): Unique artifact identifier within the submission.
- `screen_label` (str): Screen, frame, or page label (e.g. `"Login Screen"`, `"Page 2: Checkout"`).
- `artifact_type` (str): e.g. `"screenshot"`, `"wireframe"`, `"user_flow"`, `"persona_doc"`, `"prototype_notes"`.
- `image_content` (str | None): In-memory base64 data URI (`data:image/png;base64,...`) or pre-signed/public HTTPS image URL.
- `extracted_text` (str | None): Text extracted from the artifact by the upstream analyzer.
- `structural_metadata` (dict): Available structural metadata (e.g. `{"viewport": "390x844", "interactive_elements": ["Submit Button"]}`).

### 2.4 Supported Evidence Locations
Every evidence reference must point to an `artifact_id` and `location` present in the supplied manifest:
- Primary format: exact `screen_label` from the matching `ArtifactItem` (e.g. `"Login Screen"`), or prefixed `<type>:<screen_label>` where `<screen_label>` matches the artifact's `screen_label`.

## 3. Provider Configuration & Mock Mode (Groq)

- **Provider:** Groq (`groq` Python SDK)
- **Default Model:** `openai/gpt-oss-120b` (configurable via `GROQ_MODEL`; vision `image_url` parts are sent automatically when `GROQ_MODEL` is a vision-capable model)
- **Environment Variables:**
  - `GROQ_API_KEY`: Required for live Groq calls. Never hard-coded or logged.
  - `GROQ_MODEL`: Optional override for the Groq model ID.
  - `GROQ_TIMEOUT_SECONDS`: Request timeout in seconds (default `45`).
  - `GROQ_MAX_RETRIES`: Retry attempts for transient errors/rate limits (default `2`).
  - `EVALUATION_MOCK_MODE`: Set to `true` to force local mock mode. If `GROQ_API_KEY` is unset, mock mode is used automatically when `allow_mock_fallback=True`, and all mock outputs are explicitly labelled (`is_mock=True` and a `[MOCK OUTPUT]` warning).

## 4. Known Evidence Limitations

- **Static screenshots** cannot prove interactive behavior (working links, form validation, hover/transition states, or backend persistence). The engine marks interaction-dependent claims as `not_assessable` or `needs_human_review`.
- **Missing artifacts** or sparse text/metadata cannot be guessed; the engine flags `insufficient` / `not_assessable` and sets `needs_human_review=True`.
- **UX principles** (visual hierarchy, Gestalt, Hick's/Fitts'/Jakob's Law, accessibility, persona/flow alignment) serve only as analytical guidance—the facilitator's rubric is always the sole scoring authority.

## 5. Running the Engine & Tests

```powershell
# Run all unit & integration tests (offline/mocked + live if GROQ_API_KEY is set)
.\venv\Scripts\python.exe -m pytest backend/tests -v

# Start the minimal FastAPI test endpoint (Task 7.7)
.\venv\Scripts\python.exe -m uvicorn backend.app.main:app --reload --port 8000
```
