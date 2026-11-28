"""Live Groq API integration test (runs when GROQ_API_KEY is set)."""

from __future__ import annotations

import os
import pytest
from dotenv import load_dotenv

load_dotenv()

from backend.app.evaluation.config import EvaluationConfig
from backend.app.evaluation.models import EvidenceStatus
from backend.app.evaluation.service import EvaluationService
from backend.fixtures.sample_data import (
    build_static_tempting_submission,
    build_strong_submission,
)

HAS_GROQ_KEY = bool(os.getenv("GROQ_API_KEY", "").strip())


@pytest.mark.skipif(not HAS_GROQ_KEY, reason="GROQ_API_KEY not set in environment")
def test_live_groq_evaluation_strong_and_static_tempting() -> None:
    cfg = EvaluationConfig.from_env()
    assert cfg.is_live_ready, "Expected live Groq config when GROQ_API_KEY is set."
    service = EvaluationService(config=cfg)

    strong_resp = service.evaluate(build_strong_submission())
    assert strong_resp.metadata.is_mock is False
    assert strong_resp.metadata.provider == "groq"
    assert len(strong_resp.criteria_results) == 4
    for crit in strong_resp.criteria_results:
        if crit.score is not None:
            assert 0 <= crit.score <= crit.max_score

    static_resp = service.evaluate(build_static_tempting_submission())
    interaction = next(
        c for c in static_resp.criteria_results if c.criterion_id == "crit_interaction"
    )
    assert interaction.evidence_status in {
        EvidenceStatus.NOT_ASSESSABLE,
        EvidenceStatus.INSUFFICIENT,
    }
    assert interaction.needs_human_review is True
