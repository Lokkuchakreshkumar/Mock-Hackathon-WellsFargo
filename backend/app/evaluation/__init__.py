"""Public exports for the AI/UX Evaluation Engine."""

from backend.app.evaluation.client import (
    BaseEvaluationClient,
    GroqEvaluationClient,
    MalformedModelResponseError,
    MockEvaluationClient,
    ProviderClientError,
    ProviderRateLimitError,
    ProviderTimeoutError,
)
from backend.app.evaluation.config import DEFAULT_GROQ_MODEL, EvaluationConfig
from backend.app.evaluation.models import (
    ArtifactItem,
    ArtifactManifest,
    AssignmentContext,
    ConfidenceLevel,
    CriterionEvaluation,
    DraftEvaluationResponse,
    EvaluationMetadata,
    EvaluationRequest,
    EvidenceReference,
    EvidenceStatus,
    RubricCriterion,
)
from backend.app.evaluation.service import EvaluationService, evaluate_submission
from backend.app.evaluation.validators import (
    EvaluationValidationError,
    validate_and_build_response,
)

__all__ = [
    "ArtifactItem",
    "ArtifactManifest",
    "AssignmentContext",
    "BaseEvaluationClient",
    "ConfidenceLevel",
    "CriterionEvaluation",
    "DEFAULT_GROQ_MODEL",
    "DraftEvaluationResponse",
    "EvaluationConfig",
    "EvaluationMetadata",
    "EvaluationRequest",
    "EvaluationService",
    "EvaluationValidationError",
    "EvidenceReference",
    "EvidenceStatus",
    "GroqEvaluationClient",
    "MalformedModelResponseError",
    "MockEvaluationClient",
    "ProviderClientError",
    "ProviderRateLimitError",
    "ProviderTimeoutError",
    "RubricCriterion",
    "evaluate_submission",
    "validate_and_build_response",
]
