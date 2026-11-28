"""Compact UX principle library used strictly as analytical guidance.

The facilitator's assignment rubric remains the sole scoring authority (Task 3.9).
Marks must never be awarded merely for naming a UX principle.
"""

from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class UXPrinciple:
    """Guidance entry with explicit evidence boundaries."""

    key: str
    name: str
    guidance: str
    supported_evidence: str
    evidence_limitations: str


UX_PRINCIPLES: tuple[UXPrinciple, ...] = (
    UXPrinciple(
        key="visual_hierarchy",
        name="Visual Hierarchy",
        guidance=(
            "Assess how scale, weight, contrast, spacing, and placement guide attention "
            "from primary actions/headings to secondary details."
        ),
        supported_evidence=(
            "Visible typography scale, heading-to-body contrast, focal CTA placement, "
            "and structural metadata (e.g., font sizes or element roles)."
        ),
        evidence_limitations=(
            "Static screens cannot prove reading order under dynamic scrolling, "
            "responsive breakpoints not shown, or actual user eye-tracking behavior."
        ),
    ),
    UXPrinciple(
        key="visual_consistency",
        name="Visual Consistency",
        guidance=(
            "Check whether recurring controls, spacing, color tokens, and iconography "
            "behave and look consistent across supplied screens."
        ),
        supported_evidence=(
            "Side-by-side comparison of components, labels, button styles, and layout "
            "grids across multiple screens in the manifest."
        ),
        evidence_limitations=(
            "Cannot infer consistency with unsubmitted screens, design system tokens "
            "absent from metadata, or interactive hover/active state styles."
        ),
    ),
    UXPrinciple(
        key="navigation_feedback_task_completion",
        name="Navigation, Feedback & Task Completion",
        guidance=(
            "Evaluate clarity of wayfinding labels, visible system status/feedback cues, "
            "and whether the depicted steps support completing the intended task."
        ),
        supported_evidence=(
            "Visible navigation bars, breadcrumbs, step indicators, error/success states "
            "explicitly depicted, and annotated user-flow arrows or labels."
        ),
        evidence_limitations=(
            "Static screenshots CANNOT prove that links/buttons work, that transitions "
            "fire, or that form validation actually executes."
        ),
    ),
    UXPrinciple(
        key="gestalt_and_cognitive_load",
        name="Gestalt Grouping & Cognitive Load",
        guidance=(
            "Look for clear proximity, similarity, and enclosure grouping related items, "
            "and whether density/information chunking avoids overwhelming the user."
        ),
        supported_evidence=(
            "Visible card/container boundaries, whitespace separation, aligned groups, "
            "and count of competing elements on a screen."
        ),
        evidence_limitations=(
            "Cannot determine domain-specific comprehension or cognitive load for real "
            "users without usability testing data."
        ),
    ),
    UXPrinciple(
        key="hicks_law",
        name="Hick's Law",
        guidance=(
            "Consider whether the number and organization of choices on decision screens "
            "are structured to avoid unnecessary decision friction."
        ),
        supported_evidence=(
            "Visible option counts in menus, filters, or action bars, and progressive "
            "disclosure cues shown across screens."
        ),
        evidence_limitations=(
            "Cannot measure actual decision time or conclude whether all options are "
            "domain-necessary without task-frequency data."
        ),
    ),
    UXPrinciple(
        key="fitts_law",
        name="Fitts' Law",
        guidance=(
            "Check whether primary interactive targets appear adequately sized and "
            "positioned within logical reach relative to adjacent controls."
        ),
        supported_evidence=(
            "Visible target proportions, spacing between controls, and viewport/element "
            "dimensions when provided in structural metadata."
        ),
        evidence_limitations=(
            "Without explicit pixel/dp dimensions or device context, exact tap-target "
            "compliance (e.g., 44x44px) cannot be verified from a scaled preview alone."
        ),
    ),
    UXPrinciple(
        key="jakobs_law",
        name="Jakob's Law",
        guidance=(
            "Observe whether standard conventions (e.g., search placement, back navigation, "
            "cart/profile icons) match familiar patterns for the target audience."
        ),
        supported_evidence=(
            "Recognizable UI patterns, standard icon+label pairings, and familiar layout "
            "structures visible in the submitted screens."
        ),
        evidence_limitations=(
            "Novel patterns may be intentional for specialized users; cannot penalize "
            "unconventional layouts without checking assignment design intent."
        ),
    ),
    UXPrinciple(
        key="accessibility",
        name="Accessibility",
        guidance=(
            "Check observable readability, text contrast, label clarity, non-color status "
            "cues, and form field labeling."
        ),
        supported_evidence=(
            "Visible text legibility, explicit form labels vs placeholder-only inputs, "
            "icon+text pairings, and color/contrast metadata if supplied."
        ),
        evidence_limitations=(
            "Static images CANNOT prove WCAG AA/AAA exact contrast ratios (unless hex "
            "values are in metadata), keyboard focus order, or screen-reader ARIA support."
        ),
    ),
    UXPrinciple(
        key="persona_and_journey_alignment",
        name="Persona & User-Flow Alignment",
        guidance=(
            "Evaluate how well language, task priorities, and screen sequence align with "
            "the assignment's target users and intended journey."
        ),
        supported_evidence=(
            "Submitted persona/flow artifacts, assignment target_users/design_intent, "
            "and visible copy/steps across the artifact manifest."
        ),
        evidence_limitations=(
            "Cannot claim user research was conducted or validated unless research "
            "artifacts are explicitly included in the manifest."
        ),
    ),
)


def format_ux_principles_for_prompt() -> str:
    """Render concise UX principle guidance for system/stage prompts."""
    lines = [
        "UX PRINCIPLE REFERENCE (Analytical guidance ONLY — the facilitator rubric is the sole scoring authority; never award marks just for naming a principle):"
    ]
    for p in UX_PRINCIPLES:
        lines.append(
            f"- {p.name}: {p.guidance} "
            f"[Supported by: {p.supported_evidence} | Cannot conclude: {p.evidence_limitations}]"
        )
    return "\n".join(lines)
