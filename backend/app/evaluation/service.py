"""Service entry point for the AI/UX Evaluation Engine (Section 7)."""

from __future__ import annotations

import logging

from backend.app.evaluation.client import (
    BaseEvaluationClient,
    GroqEvaluationClient,
    MockEvaluationClient,
    ProviderClientError,
)
from backend.app.evaluation.config import EvaluationConfig
from backend.app.evaluation.models import DraftEvaluationResponse, EvaluationRequest
from backend.app.evaluation.pipeline import StagedEvaluationPipeline

logger = logging.getLogger("backend.app.evaluation")


class EvaluationService:
    """Coordinates provider selection, staged evaluation, and safe logging."""

    def __init__(
        self,
        config: EvaluationConfig | None = None,
        client: BaseEvaluationClient | None = None,
    ) -> None:
        self.config = config or EvaluationConfig.from_env()
        self.client = client or self._build_client(self.config)
        self.pipeline = StagedEvaluationPipeline(self.client)

    @staticmethod
    def _build_client(config: EvaluationConfig) -> BaseEvaluationClient:
        if config.mock_mode:
            return MockEvaluationClient(model_name="mock-groq-local")
        if config.groq_api_key:
            return GroqEvaluationClient(config)
        if config.allow_mock_fallback:
            logger.warning(
                "GROQ_API_KEY is not configured; falling back to local mock mode."
            )
            return MockEvaluationClient(model_name="mock-groq-fallback")
        raise ProviderClientError(
            "GROQ_API_KEY is missing and mock fallback is disabled."
        )

    def evaluate(self, request: EvaluationRequest) -> DraftEvaluationResponse:
        """Evaluate a submission against the facilitator rubric and return a validated draft."""
        logger.info(
            "Starting evaluation | submission_id=%s | criteria_count=%d | artifacts=%d | provider=%s | model=%s | is_mock=%s",
            request.assignment_context.submission_id,
            len(request.rubric),
            len(request.manifest.artifacts),
            self.client.provider_name,
            self.client.model_name,
            self.client.is_mock,
        )
        response = self.pipeline.run(request)
        logger.info(
            "Completed evaluation | submission_id=%s | warnings=%d | prompt_version=%s",
            response.submission_id,
            len(response.warnings),
            response.metadata.prompt_version,
        )
        return response


def evaluate_submission(
    request: EvaluationRequest,
    config: EvaluationConfig | None = None,
) -> DraftEvaluationResponse:
    """Convenience functional entry point for backend callers."""
    return EvaluationService(config=config).evaluate(request)
