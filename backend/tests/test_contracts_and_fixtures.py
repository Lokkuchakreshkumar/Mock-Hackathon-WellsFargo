"""Tests for Pydantic input/output contracts and representative fixtures."""

from __future__ import annotations

import pytest
from pydantic import ValidationError

from backend.app.evaluation.models import (
    ArtifactItem,
    ArtifactManifest,
    AssignmentContext,
    DraftEvaluationResponse,
    EvaluationRequest,
    RubricCriterion,
)
from backend.fixtures.sample_data import (
    build_average_submission,
    build_insufficient_evidence_submission,
    build_static_tempting_submission,
    build_strong_submission,
    build_weak_submission,
)


def test_all_five_fixtures_validate_against_request_contract() -> None:
    fixtures = [
        build_strong_submission(),
        build_average_submission(),
        build_weak_submission(),
        build_insufficient_evidence_submission(),
        build_static_tempting_submission(),
    ]
    for req in fixtures:
        assert isinstance(req, EvaluationRequest)
        assert len(req.rubric) >= 1


def test_duplicate_criterion_id_rejected() -> None:
    ctx = AssignmentContext(
        assignment_id="a1", title="Test", description="Desc"
    )
    crit = RubricCriterion(
        criterion_id="c1",
        name="C1",
        description="Desc",
        max_marks=5,
        scoring_guidance="Guidance",
    )
    with pytest.raises(ValidationError, match="Duplicate criterion_id"):
        EvaluationRequest(
            assignment_context=ctx,
            rubric=[crit, crit],
            manifest=ArtifactManifest(artifacts=[]),
        )


def test_duplicate_artifact_id_rejected() -> None:
    art = ArtifactItem(artifact_id="art-1", screen_label="Home")
    with pytest.raises(ValidationError, match="Duplicate artifact_id"):
        ArtifactManifest(artifacts=[art, art])


def test_invalid_image_content_rejected() -> None:
    with pytest.raises(ValidationError, match="image_content"):
        ArtifactItem(
            artifact_id="art-1",
            screen_label="Home",
            image_content="/local/file/path.png",
        )


def test_draft_response_has_no_total_score_field() -> None:
    assert "total_score" not in DraftEvaluationResponse.model_fields
