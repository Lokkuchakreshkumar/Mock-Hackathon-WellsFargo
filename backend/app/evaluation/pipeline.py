"""Staged AI/UX evaluation pipeline (Observation -> Rubric Mapping & Scoring -> Feedback)."""

from __future__ import annotations

from typing import Any

from backend.app.evaluation.client import BaseEvaluationClient, MockEvaluationClient
from backend.app.evaluation.models import (
    DraftEvaluationResponse,
    EvaluationMetadata,
    EvaluationRequest,
)
from backend.app.evaluation.prompts import (
    PROMPT_VERSION,
    build_feedback_prompt,
    build_observation_prompt,
    build_rubric_scoring_prompt,
)
from backend.app.evaluation.validators import validate_and_build_response


class StagedEvaluationPipeline:
    """Executes the 4-stage rubric-driven evaluation workflow."""

    def __init__(self, client: BaseEvaluationClient) -> None:
        self.client = client

    def run(self, request: EvaluationRequest) -> DraftEvaluationResponse:
        stages_completed: list[str] = []

        # Stage 1: Observable facts only (multimodal if images are supplied).
        obs_sys, obs_user = build_observation_prompt(request)
        observations_payload = self.client.complete_json(
            stage="observation",
            system_prompt=obs_sys,
            user_prompt=obs_user,
            request=request,
            include_images=True,
        )
        stages_completed.append("stage_1_observation")

        # Stage 2 & 3: Map observations to rubric criteria and propose scores.
        score_sys, score_user = build_rubric_scoring_prompt(request, observations_payload)
        scored_payload = self.client.complete_json(
            stage="rubric_scoring",
            system_prompt=score_sys,
            user_prompt=score_user,
            request=request,
            include_images=False,
        )
        stages_completed.append("stage_2_rubric_mapping")
        stages_completed.append("stage_3_scoring")

        # Stage 4: Generate constructive, evidence-tied improvement recommendations.
        fb_sys, fb_user = build_feedback_prompt(request, scored_payload)
        feedback_payload = self.client.complete_json(
            stage="feedback",
            system_prompt=fb_sys,
            user_prompt=fb_user,
            request=request,
            include_images=False,
        )
        stages_completed.append("stage_4_feedback")

        merged_payload = self._merge_recommendations(scored_payload, feedback_payload)

        # Surface Stage 1 evidence gaps as top-level warnings if present.
        evidence_gaps = observations_payload.get("evidence_gaps")
        if isinstance(evidence_gaps, list) and evidence_gaps:
            existing_warnings = list(merged_payload.get("warnings") or [])
            for gap in evidence_gaps:
                gap_str = str(gap).strip()
                if gap_str and gap_str not in existing_warnings:
                    existing_warnings.append(gap_str)
            merged_payload["warnings"] = existing_warnings

        if self.client.is_mock:
            existing_warnings = list(merged_payload.get("warnings") or [])
            mock_notice = (
                f"[MOCK OUTPUT] Produced by {MockEvaluationClient.MOCK_LABEL}; "
                "not a live AI evaluation."
            )
            if mock_notice not in existing_warnings:
                existing_warnings.insert(0, mock_notice)
            merged_payload["warnings"] = existing_warnings

        metadata = EvaluationMetadata(
            provider=self.client.provider_name,
            model=self.client.model_name,
            prompt_version=PROMPT_VERSION,
            is_mock=self.client.is_mock,
            mock_label=MockEvaluationClient.MOCK_LABEL if self.client.is_mock else None,
            stages_completed=stages_completed,
        )

        return validate_and_build_response(merged_payload, request, metadata)

    @staticmethod
    def _merge_recommendations(
        scored_payload: dict[str, Any],
        feedback_payload: dict[str, Any],
    ) -> dict[str, Any]:
        merged = dict(scored_payload)
        recs_map = feedback_payload.get("recommendations_by_criterion")
        if not isinstance(recs_map, dict):
            return merged

        criteria_results = merged.get("criteria_results")
        if not isinstance(criteria_results, list):
            return merged

        updated_results: list[dict[str, Any]] = []
        for item in criteria_results:
            if not isinstance(item, dict):
                updated_results.append(item)
                continue
            item_copy = dict(item)
            cid = item_copy.get("criterion_id")
            if cid in recs_map and isinstance(recs_map[cid], list):
                item_copy["recommendations"] = [
                    str(r) for r in recs_map[cid] if str(r).strip()
                ]
            updated_results.append(item_copy)

        merged["criteria_results"] = updated_results
        return merged
