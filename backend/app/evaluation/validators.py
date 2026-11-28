"""Semantic and contract validators for AI/UX Evaluation Engine outputs."""

from __future__ import annotations

from typing import Any

from pydantic import ValidationError

from backend.app.evaluation.models import (
    CriterionEvaluation,
    DraftEvaluationResponse,
    EvaluationMetadata,
    EvaluationRequest,
    EvidenceStatus,
    ConfidenceLevel,
)


class EvaluationValidationError(ValueError):
    """Raised when a model response violates structural or semantic rules."""

    def __init__(self, errors: list[str]) -> None:
        self.errors = errors
        super().__init__("Evaluation validation failed: " + "; ".join(errors))


def validate_and_build_response(
    raw_payload: dict[str, Any],
    request: EvaluationRequest,
    metadata: EvaluationMetadata,
) -> DraftEvaluationResponse:
    """Validate raw model output against rubric, manifest, and semantic rules.

    Never silently repairs invalid scores, missing/unknown/duplicate criteria,
    or untraceable evidence references (Tasks 5.8 - 5.14).
    """
    errors: list[str] = []
    warnings: list[str] = []

    if not isinstance(raw_payload, dict):
        raise EvaluationValidationError(["Model response must be a JSON object."])

    # Task 5.13: Never trust a model-generated total_score.
    if "total_score" in raw_payload:
        warnings.append(
            "Model included an unrequested 'total_score' field; ignored per policy "
            "(authoritative totals must be computed by the owning backend)."
        )

    raw_warnings = raw_payload.get("warnings", [])
    if isinstance(raw_warnings, list):
        warnings.extend(str(w) for w in raw_warnings if str(w).strip())
    elif raw_warnings is not None:
        errors.append("'warnings' must be a list of strings.")

    raw_criteria = raw_payload.get("criteria_results")
    if not isinstance(raw_criteria, list):
        raise EvaluationValidationError(["'criteria_results' must be a list."])

    rubric_by_id = {c.criterion_id: c for c in request.rubric}
    valid_locations = request.manifest.valid_locations()

    seen_ids: set[str] = set()
    validated_criteria: list[CriterionEvaluation] = []

    for idx, item in enumerate(raw_criteria):
        try:
            criterion = CriterionEvaluation.model_validate(item)
        except ValidationError as exc:
            errors.append(f"criteria_results[{idx}] schema error: {exc.errors()}")
            continue

        cid = criterion.criterion_id

        # Task 5.8: Reject duplicate and unknown criterion IDs.
        if cid in seen_ids:
            errors.append(f"Duplicate criterion_id '{cid}' in model response.")
            continue
        seen_ids.add(cid)

        if cid not in rubric_by_id:
            errors.append(f"Unknown criterion_id '{cid}' not present in supplied rubric.")
            continue

        expected_max = rubric_by_id[cid].max_marks

        # Task 5.10: Validate max_score and numeric score bounds [0, max_marks].
        if abs(criterion.max_score - expected_max) > 1e-6:
            errors.append(
                f"Criterion '{cid}' max_score ({criterion.max_score}) does not match "
                f"rubric max_marks ({expected_max})."
            )

        if criterion.evidence_status == EvidenceStatus.NOT_ASSESSABLE:
            if criterion.score is not None and (
                criterion.score < 0 or criterion.score > expected_max
            ):
                errors.append(
                    f"Criterion '{cid}' score ({criterion.score}) out of bounds [0, {expected_max}]."
                )
            if not criterion.needs_human_review:
                warnings.append(
                    f"Criterion '{cid}' is not_assessable and has been flagged for human review."
                )
                criterion = criterion.model_copy(update={"needs_human_review": True})
        else:
            if criterion.score is None:
                errors.append(
                    f"Criterion '{cid}' has evidence_status '{criterion.evidence_status.value}' "
                    "but score is null."
                )
            elif criterion.score < 0 or criterion.score > expected_max:
                errors.append(
                    f"Criterion '{cid}' score ({criterion.score}) must be between 0 and {expected_max}."
                )

        # Task 5.11: Every evidence reference must point to a real artifact/location in manifest.
        for ref_idx, ref in enumerate(criterion.evidence_references):
            if ref.artifact_id not in valid_locations:
                errors.append(
                    f"Criterion '{cid}' evidence_references[{ref_idx}] references unknown "
                    f"artifact_id '{ref.artifact_id}'."
                )
            elif ref.location not in valid_locations[ref.artifact_id]:
                errors.append(
                    f"Criterion '{cid}' evidence_references[{ref_idx}] references unknown "
                    f"location '{ref.location}' for artifact '{ref.artifact_id}'."
                )

        # Task 5.12: Claims must have supporting evidence; flag unsupported claims.
        if (
            criterion.evidence_status in {EvidenceStatus.SUFFICIENT, EvidenceStatus.PARTIAL}
            and not criterion.evidence_references
        ):
            errors.append(
                f"Criterion '{cid}' claims evidence_status '{criterion.evidence_status.value}' "
                "without any traceable evidence_references."
            )

        if (
            criterion.evidence_status == EvidenceStatus.INSUFFICIENT
            or criterion.confidence == ConfidenceLevel.LOW
        ) and not criterion.needs_human_review:
            warnings.append(
                f"Criterion '{cid}' has low confidence or insufficient evidence; "
                "flagged for human review."
            )
            criterion = criterion.model_copy(update={"needs_human_review": True})

        validated_criteria.append(criterion)

    # Task 5.9: Every required rubric criterion must be present.
    missing_ids = [cid for cid in rubric_by_id if cid not in seen_ids]
    if missing_ids:
        errors.append(
            f"Missing required rubric criteria in model response: {', '.join(missing_ids)}."
        )

    if errors:
        raise EvaluationValidationError(errors)

    # Order results to match the supplied rubric order.
    order_index = {c.criterion_id: i for i, c in enumerate(request.rubric)}
    validated_criteria.sort(key=lambda c: order_index[c.criterion_id])

    return DraftEvaluationResponse(
        submission_id=request.assignment_context.submission_id,
        rubric_version=request.assignment_context.rubric_version,
        is_draft=True,
        criteria_results=validated_criteria,
        warnings=warnings,
        metadata=metadata,
    )
