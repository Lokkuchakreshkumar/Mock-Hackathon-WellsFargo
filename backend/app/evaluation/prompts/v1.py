"""Version 1.0.0 prompts for the staged AI/UX Evaluation Engine."""

from __future__ import annotations

import json
from typing import Any

from backend.app.evaluation.models import EvaluationRequest
from backend.app.evaluation.ux_principles import format_ux_principles_for_prompt

PROMPT_VERSION = "v1.0.0"

COMMON_GUARDRAILS = """STRICT EVALUATION RULES:
1. Evaluate ONLY against the supplied facilitator rubric criteria, scoring guidance, and assignment context.
2. Do NOT reward or penalize a design solely because it differs from a fixed reference screenshot or personal aesthetic preference.
3. Do NOT infer unobservable interaction behavior (e.g., working links, form validation, transitions), user research, or full WCAG/ARIA accessibility compliance from static screenshots alone.
4. Every claim MUST reference an exact artifact_id and screen_label/location present in the supplied artifact manifest.
5. If evidence is missing or cannot demonstrate a criterion (such as interaction behavior on static screens), mark evidence_status as "not_assessable" or "insufficient" and set needs_human_review to true rather than inventing observations.
6. Never award marks merely for mentioning UX principle names.
7. Output MUST be valid JSON only — no markdown fences, no commentary outside JSON."""


def _serialize_manifest_for_prompt(request: EvaluationRequest) -> str:
    """Serialize non-binary artifact metadata/text for prompt context (omits raw base64 blobs)."""
    items: list[dict[str, Any]] = []
    for art in request.manifest.artifacts:
        items.append(
            {
                "artifact_id": art.artifact_id,
                "screen_label": art.screen_label,
                "artifact_type": art.artifact_type,
                "has_image": bool(art.image_content),
                "extracted_text": art.extracted_text,
                "structural_metadata": art.structural_metadata,
            }
        )
    return json.dumps(items, indent=2)


def build_observation_prompt(request: EvaluationRequest) -> tuple[str, str]:
    """Stage 1 prompt: summarize only observable facts from supplied artifacts."""
    system_prompt = (
        "You are a UX design evidence observer (Stage 1 of an evaluation pipeline).\n"
        "Your ONLY job is to record strictly observable facts from the supplied screens, "
        "extracted text, and structural metadata.\n"
        f"{COMMON_GUARDRAILS}\n\n"
        "Return JSON with shape:\n"
        '{\n'
        '  "observations": [\n'
        '    {"artifact_id": "...", "location": "<exact screen_label>", "observation": "..."}\n'
        '  ],\n'
        '  "evidence_gaps": ["..."]\n'
        '}'
    )

    user_prompt = (
        f"PROMPT_VERSION: {PROMPT_VERSION}\n"
        f"ASSIGNMENT CONTEXT:\n{request.assignment_context.model_dump_json(indent=2)}\n\n"
        f"ARTIFACT MANIFEST (images attached separately when provided):\n"
        f"{_serialize_manifest_for_prompt(request)}\n\n"
        "List concrete, verifiable visual and textual observations for each artifact. "
        "Note any gaps where static artifacts cannot show interaction behavior or missing screens."
    )
    return system_prompt, user_prompt


def build_rubric_scoring_prompt(
    request: EvaluationRequest,
    observations_payload: dict[str, Any],
) -> tuple[str, str]:
    """Stage 2 & 3 prompt: map observations to rubric criteria and propose scores."""
    system_prompt = (
        "You are a rubric-driven UX evaluator (Stages 2 & 3: Rubric Mapping & Scoring).\n"
        "Map the Stage 1 observable facts to EACH facilitator rubric criterion and propose a score "
        "strictly following each criterion's description, max_marks, scoring_guidance, and the assignment's "
        "target_users and design_intent.\n"
        f"{COMMON_GUARDRAILS}\n\n"
        f"{format_ux_principles_for_prompt()}\n\n"
        "Return JSON with shape:\n"
        '{\n'
        '  "criteria_results": [\n'
        '    {\n'
        '      "criterion_id": "...",\n'
        '      "score": <number between 0 and max_marks, or null if not_assessable>,\n'
        '      "max_score": <criterion max_marks>,\n'
        '      "evidence_references": [\n'
        '        {"artifact_id": "...", "location": "<exact screen_label>", "observation": "..."}\n'
        '      ],\n'
        '      "reasoning": "...",\n'
        '      "evidence_status": "sufficient | partial | insufficient | not_assessable",\n'
        '      "confidence": "high | medium | low",\n'
        '      "needs_human_review": true | false\n'
        '    }\n'
        '  ],\n'
        '  "warnings": ["..."]\n'
        '}\n'
        "Do NOT include a total_score field."
    )

    rubric_json = json.dumps(
        [c.model_dump() for c in request.rubric],
        indent=2,
    )
    user_prompt = (
        f"PROMPT_VERSION: {PROMPT_VERSION}\n"
        f"ASSIGNMENT CONTEXT:\n{request.assignment_context.model_dump_json(indent=2)}\n\n"
        f"FACILITATOR RUBRIC CRITERIA:\n{rubric_json}\n\n"
        f"STAGE 1 OBSERVATIONS:\n{json.dumps(observations_payload, indent=2)}\n\n"
        "Evaluate every criterion_id in the rubric. Ensure every score is within [0, max_marks] "
        "(or null when evidence_status is 'not_assessable')."
    )
    return system_prompt, user_prompt


def build_feedback_prompt(
    request: EvaluationRequest,
    scored_payload: dict[str, Any],
) -> tuple[str, str]:
    """Stage 4 prompt: generate concise, constructive, evidence-tied recommendations."""
    system_prompt = (
        "You are a constructive UX feedback coach (Stage 4: Improvement Recommendations).\n"
        "For each criterion in the scored draft, write concise, actionable improvement recommendations "
        "tied directly to the observed evidence and the assignment's target_users/design_intent.\n"
        f"{COMMON_GUARDRAILS}\n\n"
        "Return JSON with shape:\n"
        '{\n'
        '  "recommendations_by_criterion": {\n'
        '    "<criterion_id>": ["actionable recommendation 1", "..."]\n'
        '  }\n'
        '}'
    )

    user_prompt = (
        f"PROMPT_VERSION: {PROMPT_VERSION}\n"
        f"ASSIGNMENT CONTEXT:\n{request.assignment_context.model_dump_json(indent=2)}\n\n"
        f"SCORED CRITERIA DRAFT:\n{json.dumps(scored_payload, indent=2)}\n\n"
        "Provide 1-3 specific, constructive recommendations per criterion. "
        "If evidence_status is not_assessable or insufficient, recommend what evidence the student should submit."
    )
    return system_prompt, user_prompt
