"""Minimal FastAPI integration endpoint for the AI/UX Evaluation Engine (Task 7.7)."""

from __future__ import annotations

from fastapi import FastAPI, HTTPException

from backend.app.evaluation import (
    DraftEvaluationResponse,
    EvaluationConfig,
    EvaluationRequest,
    EvaluationService,
    EvaluationValidationError,
    ProviderClientError,
    ProviderRateLimitError,
    ProviderTimeoutError,
)

app = FastAPI(
    title="AI/UX Evaluation Engine",
    version="1.0.0",
    description="Minimal evaluation endpoint returning validated draft evaluations.",
)


@app.get("/health")
def health() -> dict[str, str]:
    config = EvaluationConfig.from_env()
    return {
        "status": "ok",
        "provider": config.provider,
        "model": config.groq_model,
        "mode": "live" if config.is_live_ready else "mock",
    }


@app.post("/evaluate", response_model=DraftEvaluationResponse)
def evaluate(request: EvaluationRequest) -> DraftEvaluationResponse:
    """Evaluate a UX submission against a facilitator-defined rubric."""
    try:
        service = EvaluationService()
        return service.evaluate(request)
    except EvaluationValidationError as exc:
        raise HTTPException(status_code=422, detail={"validation_errors": exc.errors}) from exc
    except ProviderRateLimitError as exc:
        raise HTTPException(status_code=429, detail=str(exc)) from exc
    except ProviderTimeoutError as exc:
        raise HTTPException(status_code=504, detail=str(exc)) from exc
    except ProviderClientError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc
