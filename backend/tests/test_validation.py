"""Tests for semantic and schema validation (Tasks 5.8-5.14, 8.6-8.10)."""

from __future__ import annotations

import copy
import pytest

from backend.app.evaluation.models import EvaluationMetadata
from backend.app.evaluation.validators import (
    EvaluationValidationError,
    validate_and_build_response,
)
from backend.fixtures.sample_data import build_strong_submission


def _base_valid_payload() -> dict:
    return {
        "criteria_results": [
            {
                "criterion_id": "crit_hierarchy",
                "score": 9.0,
                "max_score": 10.0,
                "evidence_references": [
                    {
                        "artifact_id": "art-home",
                        "location": "Home - Weekly Recipes",
                        "observation": "Heading is 24px vs 16px body with 48px primary CTA.",
                    }
                ],
                "reasoning": "Strong visual hierarchy and grouping.",
                "recommendations": ["Maintain spacing on secondary cards."],
                "evidence_status": "sufficient",
                "confidence": "high",
                "needs_human_review": False,
            },
            {
                "criterion_id": "crit_navigation",
                "score": 10.0,
                "max_score": 10.0,
                "evidence_references": [
                    {
                        "artifact_id": "art-flow",
                        "location": "User Flow Diagram",
                        "observation": "End-to-end flow from Home to Confirmation is documented.",
                    }
                ],
                "reasoning": "Complete task flow.",
                "recommendations": [],
                "evidence_status": "sufficient",
                "confidence": "high",
                "needs_human_review": False,
            },
            {
                "criterion_id": "crit_accessibility",
                "score": 0.0,
                "max_score": 5.0,
                "evidence_references": [
                    {
                        "artifact_id": "art-checkout",
                        "location": "Checkout & Delivery Slot",
                        "observation": "Observed labels in checkout.",
                    }
                ],
                "reasoning": "Testing lower bound score of 0.",
                "recommendations": ["Verify contrast ratios."],
                "evidence_status": "partial",
                "confidence": "medium",
                "needs_human_review": False,
            },
            {
                "criterion_id": "crit_interaction",
                "score": None,
                "max_score": 5.0,
                "evidence_references": [
                    {
                        "artifact_id": "art-checkout",
                        "location": "Checkout & Delivery Slot",
                        "observation": "Static screenshot only.",
                    }
                ],
                "reasoning": "Static screens cannot prove runtime click behavior.",
                "recommendations": ["Submit interactive prototype recording."],
                "evidence_status": "not_assessable",
                "confidence": "low",
                "needs_human_review": True,
            },
        ],
        "warnings": [],
    }


def _metadata() -> EvaluationMetadata:
    return EvaluationMetadata(
        provider="groq",
        model="meta-llama/llama-4-scout-17b-16e-instruct",
        prompt_version="v1.0.0",
        is_mock=False,
        stages_completed=["stage_1_observation"],
    )


def test_valid_payload_with_zero_and_max_bounds_passes() -> None:
    req = build_strong_submission()
    resp = validate_and_build_response(_base_valid_payload(), req, _metadata())
    assert resp.submission_id == "sub-strong-01"
    assert resp.rubric_version == "2026.1"
    scores = {c.criterion_id: c.score for c in resp.criteria_results}
    assert scores["crit_navigation"] == 10.0  # upper bound
    assert scores["crit_accessibility"] == 0.0  # lower bound
    assert scores["crit_interaction"] is None  # not_assessable


def test_score_above_max_or_negative_rejected() -> None:
    req = build_strong_submission()

    over = copy.deepcopy(_base_valid_payload())
    over["criteria_results"][0]["score"] = 10.5
    with pytest.raises(EvaluationValidationError, match="must be between 0 and 10.0"):
        validate_and_build_response(over, req, _metadata())

    neg = copy.deepcopy(_base_valid_payload())
    neg["criteria_results"][0]["score"] = -1.0
    with pytest.raises(EvaluationValidationError, match="must be between 0 and 10.0"):
        validate_and_build_response(neg, req, _metadata())


def test_missing_duplicate_and_unknown_criterion_ids_rejected() -> None:
    req = build_strong_submission()

    missing = copy.deepcopy(_base_valid_payload())
    missing["criteria_results"].pop()
    with pytest.raises(EvaluationValidationError, match="Missing required rubric criteria"):
        validate_and_build_response(missing, req, _metadata())

    dup = copy.deepcopy(_base_valid_payload())
    dup["criteria_results"].append(copy.deepcopy(dup["criteria_results"][0]))
    with pytest.raises(EvaluationValidationError, match="Duplicate criterion_id"):
        validate_and_build_response(dup, req, _metadata())

    unknown = copy.deepcopy(_base_valid_payload())
    unknown["criteria_results"][0]["criterion_id"] = "crit_invented"
    with pytest.raises(EvaluationValidationError, match="Unknown criterion_id"):
        validate_and_build_response(unknown, req, _metadata())


def test_nonexistent_artifact_or_location_rejected() -> None:
    req = build_strong_submission()

    bad_art = copy.deepcopy(_base_valid_payload())
    bad_art["criteria_results"][0]["evidence_references"][0]["artifact_id"] = "art-ghost"
    with pytest.raises(EvaluationValidationError, match="unknown artifact_id"):
        validate_and_build_response(bad_art, req, _metadata())

    bad_loc = copy.deepcopy(_base_valid_payload())
    bad_loc["criteria_results"][0]["evidence_references"][0]["location"] = "Nonexistent Page"
    with pytest.raises(EvaluationValidationError, match="unknown location"):
        validate_and_build_response(bad_loc, req, _metadata())


def test_unsupported_claim_without_evidence_rejected() -> None:
    req = build_strong_submission()
    payload = copy.deepcopy(_base_valid_payload())
    payload["criteria_results"][0]["evidence_references"] = []
    with pytest.raises(EvaluationValidationError, match="without any traceable evidence_references"):
        validate_and_build_response(payload, req, _metadata())


def test_model_generated_total_score_is_ignored_with_warning() -> None:
    req = build_strong_submission()
    payload = copy.deepcopy(_base_valid_payload())
    payload["total_score"] = 999
    resp = validate_and_build_response(payload, req, _metadata())
    assert any("total_score" in w for w in resp.warnings)
