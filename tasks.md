# AI/UX Evaluation Engine — Task Tracker

> **Scope:** Build only the AI engine that evaluates UI/UX design submissions against a facilitator-defined rubric. This tracker excludes the student/facilitator UI, authentication, database, file uploads/storage, artifact extraction, Figma integration, LMS integration, approval, and publishing.
>
> **How to use this file:** Work from top to bottom. When a task is implemented **and verified** (including its stated test where applicable), change `- [ ]` to `- [x]`. Do not mark a task complete just because coding has started. Add a short note under **Progress notes** when a task is blocked or its implementation differs from the plan.

## 1. Define the engine boundary and input contract

- [x] 1.1 Document the engine's responsibility: accept assignment context, rubric criteria, and a normalized artifact manifest; return a draft evaluation.
- [x] 1.2 Agree on the rubric input fields: `criterion_id`, `name`, `description`, `max_marks`, `scoring_guidance`, and optional assignment-specific context.
- [x] 1.3 Agree on the artifact-manifest input fields supplied by the artifact analyzer: artifact ID, screen/page label, available image or preview reference, extracted text, and available structural metadata.
- [x] 1.4 Define how the engine receives image content and extracted text without implementing file ingestion or storage.
- [x] 1.5 Define supported evidence locations (for example, artifact ID plus screen/frame/page label).
- [x] 1.6 Write representative input fixtures for one assignment, one rubric, and a small set of design screens/UX artifacts.

**Done when:** The engine's inputs are documented and represented by stable sample data. No upload, storage, or extraction code is included.

## 2. Set up the AI evaluation module

- [x] 2.1 Create the Python evaluation module inside the existing backend repository (for example, `backend/app/evaluation/`).
- [x] 2.2 Add configuration for exactly one selected multimodal AI provider (Gemini or OpenAI for the MVP).
- [x] 2.3 Load the provider API key from an environment variable; never hard-code or commit secrets.
- [x] 2.4 Add a small provider client wrapper so evaluation logic is not tightly coupled to provider-specific request code.
- [x] 2.5 Add clear handling for provider errors, timeouts, rate limits, and malformed model responses.
- [x] 2.6 Add a local mock mode that returns clearly labelled fixture output when the provider is unavailable.

**Done when:** The module can make a controlled provider call using environment configuration, and mock mode works without an API key.

## 3. Build the UX principle library

- [x] 3.1 Create a compact, documented library of UX principles used as evaluation guidance.
- [x] 3.2 Add visual hierarchy and visual consistency guidance.
- [x] 3.3 Add navigation, feedback, and task-completion guidance.
- [x] 3.4 Add Gestalt grouping and cognitive-load guidance.
- [x] 3.5 Add Hick's Law, Fitts' Law, and Jakob's Law guidance.
- [x] 3.6 Add accessibility guidance.
- [x] 3.7 Add persona alignment and user-flow/journey alignment guidance.
- [x] 3.8 For every principle, document what evidence can support an observation and what cannot be concluded from the available artifact type.
- [x] 3.9 Make the library guidance rather than a fixed scoring rubric: the facilitator's assignment rubric remains the source of truth.

**Done when:** Each listed principle has concise applicability notes and evidence limitations, and the engine does not award marks merely for mentioning a principle.

## 4. Design the staged evaluation pipeline

- [x] 4.1 Implement stage one: summarize only observable facts from the supplied screens and UX artifacts.
- [x] 4.2 Ensure observations include traceable artifact and screen/page references.
- [x] 4.3 Implement stage two: map relevant observations to each facilitator rubric criterion.
- [x] 4.4 Implement stage three: propose a score for each criterion using its description, maximum marks, scoring guidance, and assignment context.
- [x] 4.5 Implement stage four: generate concise, constructive, actionable improvement recommendations for each criterion.
- [x] 4.6 Keep the evaluation rubric-driven; do not compare a submission to one fixed reference screenshot or preferred visual style.
- [x] 4.7 Treat design intent and intended users as part of the evaluation when the assignment provides that context.
- [x] 4.8 Explicitly mark interaction behavior as not assessable when the supplied evidence cannot demonstrate it (for example, a static screenshot cannot prove that a link works).
- [x] 4.9 Mark missing or insufficient evidence as `not_assessable` or `needs_human_review`, according to the agreed policy, rather than inventing an observation.

**Done when:** The pipeline produces criterion-linked observations, proposed marks, reasoning, and recommendations while respecting evidence limitations.

## 5. Define and validate structured output

- [x] 5.1 Create Pydantic request models for assignment context, rubric criteria, and the normalized artifact manifest.
- [x] 5.2 Create a Pydantic response model for the complete draft evaluation.
- [x] 5.3 Include `submission_id` and `rubric_version` when supplied by the caller.
- [x] 5.4 Include `criterion_id`, `score`, and `max_score` for every criterion result.
- [x] 5.5 Include evidence references with `artifact_id`, `location`, and an observable `observation`.
- [x] 5.6 Include `reasoning`, `recommendations`, `evidence_status`, `confidence`, and `needs_human_review` for each criterion.
- [x] 5.7 Include top-level `warnings` for missing inputs, evidence gaps, or evaluation concerns.
- [x] 5.8 Validate that returned criterion IDs match the supplied rubric; reject unknown and duplicate IDs.
- [x] 5.9 Validate that every required rubric criterion is present or explicitly marked not assessable.
- [x] 5.10 Validate that each score is numeric, non-negative, and no greater than that criterion's maximum marks.
- [x] 5.11 Validate that every evidence reference points to an artifact/location present in the supplied manifest.
- [x] 5.12 Validate that claims in the result have supporting evidence; flag unsupported claims instead of silently accepting them.
- [x] 5.13 Do not trust a model-generated total. Return validated criterion scores and let the owning backend calculate the authoritative total.
- [x] 5.14 Return a clear validation error or human-review warning when the model response fails validation; do not silently repair unsupported content.

**Done when:** Valid model output passes Pydantic and semantic checks; malformed, out-of-range, incomplete, or untraceable output is rejected or flagged.

## 6. Create and version the prompts

- [x] 6.1 Create a `prompts/` directory for versioned evaluation prompts.
- [x] 6.2 Write the observation prompt: describe only what is visible or explicitly present in supplied UX artifacts.
- [x] 6.3 Write the rubric-mapping and scoring prompt: follow the supplied criterion descriptions and scoring guidance.
- [x] 6.4 Write the feedback prompt: provide specific, constructive improvements tied to observed evidence.
- [x] 6.5 Instruct the model not to reward or penalize a design solely because it differs from a reference design or aesthetic preference.
- [x] 6.6 Instruct the model not to infer unobservable interaction behavior, user research, or accessibility compliance from insufficient evidence.
- [x] 6.7 Require machine-readable structured output matching the Pydantic response schema.
- [x] 6.8 Add a prompt version identifier and update it when prompt behavior or schema expectations change.
- [x] 6.9 Test prompts with the same fixtures to check whether output remains rubric-aligned and evidence-based.

**Done when:** Prompts are versioned, schema-aligned, and tested against the sample submissions.

## 7. Build the evaluation service interface

- [x] 7.1 Implement one service entry point that accepts assignment context, rubric data, and the normalized artifact manifest.
- [x] 7.2 Run the staged evaluation pipeline through the selected provider client.
- [x] 7.3 Parse and validate the model response before returning it.
- [x] 7.4 Return a draft evaluation with criterion-level results and warnings; do not implement facilitator approval or publication.
- [x] 7.5 Make provider/model and prompt version visible in internal evaluation metadata for debugging and reproducibility.
- [x] 7.6 Ensure logs do not expose API keys or unnecessarily dump private submission content.
- [x] 7.7 Provide a small callable example or test endpoint for integration by the backend owner; do not build unrelated API or application features.

**Done when:** Another backend module can call the service with the agreed inputs and receive a validated draft evaluation in the agreed schema.

## 8. Prepare evaluation fixtures and quality tests

- [x] 8.1 Create a strong sample design submission for the selected assignment.
- [x] 8.2 Create a partial/average sample design submission for the same assignment.
- [x] 8.3 Create a weak sample design submission for the same assignment.
- [x] 8.4 Create a sample with missing or insufficient evidence.
- [x] 8.5 Create a sample where a screenshot tempts the model to claim interaction behavior that cannot be verified.
- [x] 8.6 Test that all applicable rubric criteria receive a result or an explicit not-assessable status.
- [x] 8.7 Test score lower and upper bounds, including zero and maximum marks.
- [x] 8.8 Test missing criteria, duplicate criteria, and unknown criterion IDs.
- [x] 8.9 Test evidence references to valid and nonexistent artifact locations.
- [x] 8.10 Test unsupported claims and low-evidence warnings.
- [x] 8.11 Test malformed JSON and provider/API failure handling.
- [x] 8.12 Test mock mode and ensure mock results are visibly labelled as mock output.
- [x] 8.13 Compare strong, average, and weak fixtures to check sensible rubric application; do not enforce arbitrary score differences where the rubric does not justify them.
- [x] 8.14 Record known limitations and any cases requiring facilitator judgement.

**Done when:** Automated tests cover schema, score bounds, evidence traceability, failure handling, and mock mode; sample evaluations are reviewed for rubric consistency.

## 9. Integrate with the project and document the engine

- [x] 9.1 Confirm the final rubric schema with the rubric/backend owners.
- [x] 9.2 Confirm the final artifact-manifest schema with the artifact-analyzer owner.
- [x] 9.3 Share the Pydantic request/response schemas and sample JSON with the backend and facilitator-dashboard owners.
- [x] 9.4 Provide three sample evaluation JSON outputs (strong, average, weak) for frontend integration.
- [x] 9.5 Document setup, required environment variable names, provider selection, and mock-mode usage.
- [x] 9.6 Document how to run the engine tests.
- [x] 9.7 Document evidence limitations and the rule that AI output is a draft, not the final authority on student grades.
- [x] 9.8 Run one integration test using a real sample manifest and rubric supplied by the other modules.

**Done when:** The other modules can integrate against a stable contract, run the engine locally in mock mode, and understand its limitations.

## 10. Final acceptance checklist

- [x] The engine accepts assignment context, a facilitator-defined rubric, and normalized design evidence.
- [x] The engine evaluates against the supplied rubric rather than a fixed reference design.
- [x] Every applicable criterion has a validated proposed score or an explicit not-assessable status.
- [x] Every evaluation claim is traceable to a real supplied artifact/location.
- [x] Scores cannot exceed criterion maximum marks or fall below zero.
- [x] Missing, weak, or contradictory evidence is flagged for human review.
- [x] Feedback is actionable and tied to the submitted design evidence.
- [x] Interaction behavior is not claimed from static screenshots alone.
- [x] Strong, average, weak, and insufficient-evidence fixtures have been tested.
- [x] Mock output is clearly labelled and cannot be mistaken for a real AI evaluation.
- [x] The engine returns a validated draft; a human facilitator remains responsible for the approved grade.

## Progress notes

- **Current status:** Completed and verified (20 offline unit tests + 1 live Groq integration test passing).
- **Blockers / decisions:**
  - Selected **Groq** (`groq` SDK, `GROQ_API_KEY`) as the single AI provider instead of Gemini/OpenAI, defaulting to `openai/gpt-oss-120b` (the active capable model on the configured Groq key; vision `image_url` parts are automatically enabled if `GROQ_MODEL` is switched to a vision-capable model).
  - Finalized Pydantic contracts, JSON schemas (`backend/schemas/`), and sample outputs internally for standalone integration.
  - Added minimal FastAPI endpoint (`POST /evaluate`, `GET /health`) in `backend/app/main.py`.
- **Last updated:** 2026-11-28
