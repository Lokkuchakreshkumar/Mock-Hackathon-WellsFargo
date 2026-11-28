"""Tests for provider error handling and local mock mode (Tasks 2.4-2.6, 8.11-8.12)."""

from __future__ import annotations

from types import SimpleNamespace
from unittest.mock import MagicMock

import httpx
import pytest
from groq import APITimeoutError, RateLimitError

from backend.app.evaluation.client import (
    GroqEvaluationClient,
    MalformedModelResponseError,
    MockEvaluationClient,
    ProviderRateLimitError,
    ProviderTimeoutError,
    parse_json_response,
)
from backend.app.evaluation.config import EvaluationConfig
from backend.app.evaluation.models import EvidenceStatus
from backend.app.evaluation.service import EvaluationService
from backend.fixtures.sample_data import (
    build_insufficient_evidence_submission,
    build_static_tempting_submission,
    build_strong_submission,
)


def test_parse_json_response_handles_fences_and_rejects_malformed() -> None:
    assert parse_json_response('```json\n{"ok": true}\n```') == {"ok": True}

    with pytest.raises(MalformedModelResponseError):
        parse_json_response("")

    with pytest.raises(MalformedModelResponseError):
        parse_json_response("not valid json {")


def test_groq_client_handles_timeout_and_rate_limit() -> None:
    cfg = EvaluationConfig(
        groq_api_key="gsk_test_dummy",
        groq_model="meta-llama/llama-4-scout-17b-16e-instruct",
        max_retries=0,
    )
    req = build_strong_submission()

    fake_sdk_timeout = MagicMock()
    dummy_httpx_req = httpx.Request("POST", "https://api.groq.com/openai/v1/chat/completions")
    fake_sdk_timeout.chat.completions.create.side_effect = APITimeoutError(request=dummy_httpx_req)

    client_timeout = GroqEvaluationClient(cfg, sdk_client=fake_sdk_timeout)
    with pytest.raises(ProviderTimeoutError):
        client_timeout.complete_json(
            stage="observation",
            system_prompt="sys",
            user_prompt="usr",
            request=req,
        )

    fake_sdk_rate = MagicMock()
    dummy_resp = httpx.Response(429, request=dummy_httpx_req)
    fake_sdk_rate.chat.completions.create.side_effect = RateLimitError(
        message="rate limit", response=dummy_resp, body=None
    )
    client_rate = GroqEvaluationClient(cfg, sdk_client=fake_sdk_rate)
    with pytest.raises(ProviderRateLimitError):
        client_rate.complete_json(
            stage="observation",
            system_prompt="sys",
            user_prompt="usr",
            request=req,
        )


def test_groq_client_parses_sdk_response() -> None:
    cfg = EvaluationConfig(groq_api_key="gsk_test_dummy", max_retries=0)
    req = build_strong_submission()
    fake_sdk = MagicMock()
    fake_sdk.chat.completions.create.return_value = SimpleNamespace(
        choices=[SimpleNamespace(message=SimpleNamespace(content='{"observations": []}'))]
    )
    client = GroqEvaluationClient(cfg, sdk_client=fake_sdk)
    result = client.complete_json(
        stage="observation",
        system_prompt="sys",
        user_prompt="usr",
        request=req,
        include_images=True,
    )
    assert result == {"observations": []}


def test_mock_mode_is_visibly_labelled_and_handles_static_and_insufficient() -> None:
    service = EvaluationService(client=MockEvaluationClient())

    strong_resp = service.evaluate(build_strong_submission())
    assert strong_resp.metadata.is_mock is True
    assert strong_resp.metadata.mock_label == MockEvaluationClient.MOCK_LABEL
    assert any("[MOCK OUTPUT]" in w for w in strong_resp.warnings)

    static_resp = service.evaluate(build_static_tempting_submission())
    interaction = next(
        c for c in static_resp.criteria_results if c.criterion_id == "crit_interaction"
    )
    assert interaction.evidence_status == EvidenceStatus.NOT_ASSESSABLE
    assert interaction.needs_human_review is True
    assert interaction.score is None

    empty_resp = service.evaluate(build_insufficient_evidence_submission())
    assert all(
        c.evidence_status == EvidenceStatus.NOT_ASSESSABLE
        for c in empty_resp.criteria_results
    )
    assert all(c.needs_human_review for c in empty_resp.criteria_results)
