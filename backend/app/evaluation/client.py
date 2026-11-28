"""Provider client abstraction, Groq implementation, and local mock mode."""

from __future__ import annotations

import json
import re
import time
from abc import ABC, abstractmethod
from typing import Any

from groq import (
    APIConnectionError,
    APIStatusError,
    APITimeoutError,
    Groq,
    RateLimitError,
)

from backend.app.evaluation.config import EvaluationConfig
from backend.app.evaluation.models import ArtifactItem, EvaluationRequest


class ProviderClientError(RuntimeError):
    """Base exception for AI provider failures."""


class ProviderTimeoutError(ProviderClientError):
    """Raised when the AI provider request times out."""


class ProviderRateLimitError(ProviderClientError):
    """Raised when the AI provider rate-limits requests."""


class MalformedModelResponseError(ProviderClientError):
    """Raised when the model returns non-JSON or unparseable content."""


def parse_json_response(raw_text: str) -> dict[str, Any]:
    """Parse JSON from model output, stripping optional markdown code fences."""
    if not raw_text or not raw_text.strip():
        raise MalformedModelResponseError("Model returned an empty response.")

    cleaned = raw_text.strip()
    fence_match = re.match(r"^```(?:json)?\s*\n?(.*?)\n?```$", cleaned, re.DOTALL)
    if fence_match:
        cleaned = fence_match.group(1).strip()

    try:
        parsed = json.loads(cleaned)
    except json.JSONDecodeError as exc:
        raise MalformedModelResponseError(
            f"Model returned malformed JSON: {exc.msg} at pos {exc.pos}."
        ) from exc

    if not isinstance(parsed, dict):
        raise MalformedModelResponseError("Model JSON root must be an object.")
    return parsed


class BaseEvaluationClient(ABC):
    """Abstract provider interface decoupling pipeline logic from Groq SDK."""

    provider_name: str
    model_name: str
    is_mock: bool = False

    @abstractmethod
    def complete_json(
        self,
        *,
        stage: str,
        system_prompt: str,
        user_prompt: str,
        request: EvaluationRequest,
        include_images: bool = False,
    ) -> dict[str, Any]:
        """Execute a completion call and return a parsed JSON dictionary."""


class GroqEvaluationClient(BaseEvaluationClient):
    """Groq API client wrapper with retries, timeout, and error normalization."""

    def __init__(self, config: EvaluationConfig, sdk_client: Any | None = None) -> None:
        if not config.groq_api_key and sdk_client is None:
            raise ProviderClientError(
                "GROQ_API_KEY is not set; cannot initialize live Groq client."
            )
        self.config = config
        self.provider_name = "groq"
        self.model_name = config.groq_model
        self.is_mock = False
        self._client = sdk_client or Groq(
            api_key=config.groq_api_key,
            timeout=config.timeout_seconds,
        )

    @staticmethod
    def _is_vision_model(model_name: str) -> bool:
        lowered = model_name.lower()
        return any(
            token in lowered
            for token in ("vision", "llama-4", "scout", "maverick", "llava")
        )

    def _build_user_content(
        self,
        user_prompt: str,
        artifacts: list[ArtifactItem],
        include_images: bool,
    ) -> str | list[dict[str, Any]]:
        if not include_images:
            return user_prompt

        image_artifacts = [a for a in artifacts if a.image_content]
        if not image_artifacts:
            return user_prompt

        if not self._is_vision_model(self.model_name):
            notes = "\n".join(
                f"- Image preview present for artifact_id={a.artifact_id} "
                f"(screen_label={a.screen_label}); evaluate using extracted_text "
                "and structural_metadata."
                for a in image_artifacts
            )
            return f"{user_prompt}\n\nIMAGE PREVIEW NOTES:\n{notes}"

        parts: list[dict[str, Any]] = [{"type": "text", "text": user_prompt}]
        for art in image_artifacts:
            parts.append(
                {
                    "type": "text",
                    "text": f"[Image for artifact_id={art.artifact_id}, screen_label={art.screen_label}]",
                }
            )
            parts.append(
                {
                    "type": "image_url",
                    "image_url": {"url": art.image_content},
                }
            )
        return parts

    def complete_json(
        self,
        *,
        stage: str,
        system_prompt: str,
        user_prompt: str,
        request: EvaluationRequest,
        include_images: bool = False,
    ) -> dict[str, Any]:
        user_content = self._build_user_content(
            user_prompt, request.manifest.artifacts, include_images
        )
        messages = [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_content},
        ]

        attempts = max(1, self.config.max_retries + 1)
        last_error: Exception | None = None

        for attempt in range(1, attempts + 1):
            try:
                response = self._client.chat.completions.create(
                    model=self.model_name,
                    messages=messages,
                    temperature=0.1,
                    response_format={"type": "json_object"},
                )
                content = response.choices[0].message.content
                return parse_json_response(content or "")
            except APITimeoutError as exc:
                last_error = ProviderTimeoutError(
                    f"Groq request timed out during '{stage}' (attempt {attempt}/{attempts})."
                )
                last_error.__cause__ = exc
            except RateLimitError as exc:
                last_error = ProviderRateLimitError(
                    f"Groq rate limit hit during '{stage}' (attempt {attempt}/{attempts})."
                )
                last_error.__cause__ = exc
            except APIConnectionError as exc:
                last_error = ProviderClientError(
                    f"Groq connection error during '{stage}': {exc}"
                )
                last_error.__cause__ = exc
            except APIStatusError as exc:
                if exc.status_code == 429:
                    last_error = ProviderRateLimitError(
                        f"Groq rate limit (429) during '{stage}'."
                    )
                else:
                    raise ProviderClientError(
                        f"Groq API error ({exc.status_code}) during '{stage}'."
                    ) from exc
            except MalformedModelResponseError:
                raise
            except Exception as exc:  # pragma: no cover - defensive guard
                raise ProviderClientError(
                    f"Unexpected provider error during '{stage}': {type(exc).__name__}"
                ) from exc

            if attempt < attempts:
                time.sleep(min(1.5 * attempt, 3.0))

        assert last_error is not None
        raise last_error


class MockEvaluationClient(BaseEvaluationClient):
    """Deterministic local mock client for offline development and testing."""

    MOCK_LABEL = "MOCK_OUTPUT_NOT_REAL_AI"

    def __init__(self, model_name: str = "mock-groq-local") -> None:
        self.provider_name = "mock"
        self.model_name = model_name
        self.is_mock = True

    def complete_json(
        self,
        *,
        stage: str,
        system_prompt: str,
        user_prompt: str,
        request: EvaluationRequest,
        include_images: bool = False,
    ) -> dict[str, Any]:
        del system_prompt, user_prompt, include_images
        if stage == "observation":
            return self._mock_observations(request)
        if stage == "rubric_scoring":
            return self._mock_scoring(request)
        if stage == "feedback":
            return self._mock_feedback(request)
        raise ProviderClientError(f"Unknown pipeline stage '{stage}' in mock client.")

    def _mock_observations(self, request: EvaluationRequest) -> dict[str, Any]:
        observations = []
        gaps = []
        if not request.manifest.artifacts:
            gaps.append("Artifact manifest is empty; no screens or text supplied.")
        for art in request.manifest.artifacts:
            parts = [f"Artifact '{art.screen_label}' ({art.artifact_type})"]
            if art.extracted_text:
                snippet = art.extracted_text.strip().splitlines()[0][:100]
                parts.append(f"contains text '{snippet}'")
            else:
                parts.append("has no extracted text")
            if art.image_content:
                parts.append("includes visual preview")
            else:
                parts.append("has no image preview")
            observations.append(
                {
                    "artifact_id": art.artifact_id,
                    "location": art.screen_label,
                    "observation": "[MOCK] " + "; ".join(parts) + ".",
                }
            )
            if art.artifact_type == "screenshot":
                gaps.append(
                    f"Static screenshot '{art.screen_label}' cannot verify interactive behavior."
                )
        return {"observations": observations, "evidence_gaps": gaps}

    def _mock_scoring(self, request: EvaluationRequest) -> dict[str, Any]:
        artifacts = request.manifest.artifacts
        results = []
        warnings = [
            f"[MOCK OUTPUT] Generated locally by {self.MOCK_LABEL}; not a real AI evaluation."
        ]

        interaction_keywords = ("interaction", "clickable", "working link", "animation", "transition")
        for criterion in request.rubric:
            text_blob = f"{criterion.name} {criterion.description}".lower()
            only_static = bool(artifacts) and all(
                a.artifact_type == "screenshot" for a in artifacts
            )

            if not artifacts:
                results.append(
                    {
                        "criterion_id": criterion.criterion_id,
                        "score": None,
                        "max_score": criterion.max_marks,
                        "evidence_references": [],
                        "reasoning": "[MOCK] No artifacts were supplied to assess this criterion.",
                        "evidence_status": "not_assessable",
                        "confidence": "low",
                        "needs_human_review": True,
                    }
                )
                continue

            if only_static and any(kw in text_blob for kw in interaction_keywords):
                first = artifacts[0]
                results.append(
                    {
                        "criterion_id": criterion.criterion_id,
                        "score": None,
                        "max_score": criterion.max_marks,
                        "evidence_references": [
                            {
                                "artifact_id": first.artifact_id,
                                "location": first.screen_label,
                                "observation": (
                                    f"[MOCK] Only static screenshot '{first.screen_label}' "
                                    "provided; interaction behavior cannot be verified."
                                ),
                            }
                        ],
                        "reasoning": (
                            "[MOCK] Static screenshots cannot demonstrate runtime interaction behavior."
                        ),
                        "evidence_status": "not_assessable",
                        "confidence": "low",
                        "needs_human_review": True,
                    }
                )
                continue

            first = artifacts[0]
            has_rich_evidence = any(
                bool(a.extracted_text and a.structural_metadata) for a in artifacts
            )
            ratio = 0.75 if has_rich_evidence else 0.5
            proposed = round(criterion.max_marks * ratio, 2)
            results.append(
                {
                    "criterion_id": criterion.criterion_id,
                    "score": proposed,
                    "max_score": criterion.max_marks,
                    "evidence_references": [
                        {
                            "artifact_id": first.artifact_id,
                            "location": first.screen_label,
                            "observation": (
                                f"[MOCK] Observed '{first.screen_label}' relevant to {criterion.name}."
                            ),
                        }
                    ],
                    "reasoning": (
                        f"[MOCK] Placeholder rubric alignment for '{criterion.name}' "
                        f"using {len(artifacts)} artifact(s)."
                    ),
                    "evidence_status": "sufficient" if has_rich_evidence else "partial",
                    "confidence": "medium" if has_rich_evidence else "low",
                    "needs_human_review": not has_rich_evidence,
                }
            )

        return {"criteria_results": results, "warnings": warnings}

    def _mock_feedback(self, request: EvaluationRequest) -> dict[str, Any]:
        recs: dict[str, list[str]] = {}
        for criterion in request.rubric:
            recs[criterion.criterion_id] = [
                f"[MOCK] Review '{criterion.name}' evidence against rubric guidance and confirm manually."
            ]
        return {"recommendations_by_criterion": recs}
