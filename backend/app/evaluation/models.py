"""Pydantic request and response contracts for the AI/UX Evaluation Engine."""

from __future__ import annotations

from enum import Enum
from typing import Any
from pydantic import BaseModel, Field, field_validator, model_validator


class EvidenceStatus(str, Enum):
    """Availability and sufficiency of evidence for a rubric criterion."""

    SUFFICIENT = "sufficient"
    PARTIAL = "partial"
    INSUFFICIENT = "insufficient"
    NOT_ASSESSABLE = "not_assessable"


class ConfidenceLevel(str, Enum):
    """Model confidence in the criterion assessment."""

    HIGH = "high"
    MEDIUM = "medium"
    LOW = "low"


class AssignmentContext(BaseModel):
    """Context describing the UX assignment and optional submission metadata."""

    assignment_id: str = Field(..., min_length=1)
    title: str = Field(..., min_length=1)
    description: str = Field(..., min_length=1)
    target_users: str | None = None
    design_intent: str | None = None
    submission_id: str | None = None
    rubric_version: str | None = None


class RubricCriterion(BaseModel):
    """Single facilitator-defined rubric criterion."""

    criterion_id: str = Field(..., min_length=1)
    name: str = Field(..., min_length=1)
    description: str = Field(..., min_length=1)
    max_marks: float = Field(..., gt=0)
    scoring_guidance: str = Field(..., min_length=1)
    assignment_context: str | None = None


class ArtifactItem(BaseModel):
    """Normalized design artifact supplied by the upstream artifact analyzer."""

    artifact_id: str = Field(..., min_length=1)
    screen_label: str = Field(..., min_length=1)
    artifact_type: str = Field(default="screenshot", min_length=1)
    image_content: str | None = Field(
        default=None,
        description="In-memory base64 data URI (data:image/...;base64,...) or HTTPS image URL.",
    )
    extracted_text: str | None = None
    structural_metadata: dict[str, Any] = Field(default_factory=dict)

    @field_validator("image_content")
    @classmethod
    def validate_image_content(cls, value: str | None) -> str | None:
        if value is None:
            return None
        stripped = value.strip()
        if not stripped:
            return None
        if not (
            stripped.startswith("data:image/")
            or stripped.startswith("https://")
            or stripped.startswith("http://")
        ):
            raise ValueError(
                "image_content must be a data:image/... URI or an http(s):// image reference."
            )
        return stripped


class ArtifactManifest(BaseModel):
    """Normalized collection of design artifacts for one submission."""

    artifacts: list[ArtifactItem] = Field(default_factory=list)

    @model_validator(mode="after")
    def validate_unique_artifact_ids(self) -> "ArtifactManifest":
        seen: set[str] = set()
        for item in self.artifacts:
            if item.artifact_id in seen:
                raise ValueError(f"Duplicate artifact_id in manifest: '{item.artifact_id}'.")
            seen.add(item.artifact_id)
        return self

    def valid_locations(self) -> dict[str, set[str]]:
        """Return mapping of artifact_id -> accepted location strings."""
        mapping: dict[str, set[str]] = {}
        for item in self.artifacts:
            mapping[item.artifact_id] = {
                item.screen_label,
                f"screen:{item.screen_label}",
                f"frame:{item.screen_label}",
                f"page:{item.screen_label}",
                f"{item.artifact_type}:{item.screen_label}",
            }
        return mapping


class EvaluationRequest(BaseModel):
    """Top-level input contract for the AI/UX Evaluation Engine."""

    assignment_context: AssignmentContext
    rubric: list[RubricCriterion] = Field(..., min_length=1)
    manifest: ArtifactManifest

    @model_validator(mode="after")
    def validate_unique_criterion_ids(self) -> "EvaluationRequest":
        seen: set[str] = set()
        for criterion in self.rubric:
            if criterion.criterion_id in seen:
                raise ValueError(
                    f"Duplicate criterion_id in rubric: '{criterion.criterion_id}'."
                )
            seen.add(criterion.criterion_id)
        return self


class EvidenceReference(BaseModel):
    """Traceable reference to an observable fact in a supplied artifact."""

    artifact_id: str = Field(..., min_length=1)
    location: str = Field(..., min_length=1)
    observation: str = Field(..., min_length=1)


class CriterionEvaluation(BaseModel):
    """Validated draft evaluation for a single rubric criterion."""

    criterion_id: str = Field(..., min_length=1)
    score: float | None = Field(
        default=None,
        description="Proposed numeric score within [0, max_score], or None if not_assessable.",
    )
    max_score: float = Field(..., gt=0)
    evidence_references: list[EvidenceReference] = Field(default_factory=list)
    reasoning: str = Field(..., min_length=1)
    recommendations: list[str] = Field(default_factory=list)
    evidence_status: EvidenceStatus
    confidence: ConfidenceLevel
    needs_human_review: bool = False


class EvaluationMetadata(BaseModel):
    """Internal reproducibility metadata (never exposes secrets)."""

    provider: str
    model: str
    prompt_version: str
    is_mock: bool = False
    mock_label: str | None = None
    stages_completed: list[str] = Field(default_factory=list)


class DraftEvaluationResponse(BaseModel):
    """Validated draft evaluation returned to the owning backend.

    Intentionally omits any model-generated total score (Task 5.13).
    """

    submission_id: str | None = None
    rubric_version: str | None = None
    is_draft: bool = True
    criteria_results: list[CriterionEvaluation]
    warnings: list[str] = Field(default_factory=list)
    metadata: EvaluationMetadata
