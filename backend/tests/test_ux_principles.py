"""Tests for the UX principle library (Section 3)."""

from __future__ import annotations

from backend.app.evaluation.ux_principles import (
    UX_PRINCIPLES,
    format_ux_principles_for_prompt,
)


def test_required_ux_principles_present_with_evidence_boundaries() -> None:
    keys = {p.key for p in UX_PRINCIPLES}
    expected = {
        "visual_hierarchy",
        "visual_consistency",
        "navigation_feedback_task_completion",
        "gestalt_and_cognitive_load",
        "hicks_law",
        "fitts_law",
        "jakobs_law",
        "accessibility",
        "persona_and_journey_alignment",
    }
    assert expected.issubset(keys)

    for principle in UX_PRINCIPLES:
        assert principle.guidance.strip()
        assert principle.supported_evidence.strip()
        assert principle.evidence_limitations.strip()


def test_prompt_rendering_enforces_rubric_as_source_of_truth() -> None:
    rendered = format_ux_principles_for_prompt()
    assert "sole scoring authority" in rendered
    assert "never award marks just for naming a principle" in rendered
