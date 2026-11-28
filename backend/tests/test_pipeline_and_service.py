"""Tests for staged pipeline, service logging safety, and FastAPI endpoint."""

from __future__ import annotations

import logging

from backend.app.evaluation.client import MockEvaluationClient
from backend.app.evaluation.config import EvaluationConfig
from backend.app.evaluation.service import EvaluationService
from backend.app.main import app, evaluate, health
from backend.fixtures.sample_data import (
    build_average_submission,
    build_strong_submission,
    build_weak_submission,
)


def test_service_logs_never_expose_api_key(caplog) -> None:
    secret = "gsk_super_secret_should_never_appear_in_logs"
    cfg = EvaluationConfig(groq_api_key=secret, mock_mode=True)
    service = EvaluationService(config=cfg)

    with caplog.at_level(logging.INFO, logger="backend.app.evaluation"):
        resp = service.evaluate(build_strong_submission())

    assert resp.metadata.is_mock is True
    for record in caplog.records:
        assert secret not in record.getMessage()


def test_strong_average_weak_fixtures_complete_all_stages() -> None:
    service = EvaluationService(client=MockEvaluationClient())
    for builder in (build_strong_submission, build_average_submission, build_weak_submission):
        resp = service.evaluate(builder())
        assert resp.metadata.stages_completed == [
            "stage_1_observation",
            "stage_2_rubric_mapping",
            "stage_3_scoring",
            "stage_4_feedback",
        ]
        assert len(resp.criteria_results) == 4


def test_fastapi_health_and_evaluate_endpoint(monkeypatch) -> None:
    monkeypatch.setenv("EVALUATION_MOCK_MODE", "true")

    route_paths = {route.path for route in app.routes}
    assert "/health" in route_paths
    assert "/evaluate" in route_paths

    health_body = health()
    assert health_body["status"] == "ok"
    assert health_body["provider"] == "groq"
    assert health_body["mode"] == "mock"

    eval_resp = evaluate(build_strong_submission())
    assert eval_resp.submission_id == "sub-strong-01"
    assert eval_resp.is_draft is True
    assert len(eval_resp.criteria_results) == 4
