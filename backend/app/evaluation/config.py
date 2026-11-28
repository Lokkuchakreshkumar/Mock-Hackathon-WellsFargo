"""Configuration for the AI/UX Evaluation Engine (Groq provider)."""

from __future__ import annotations

import os
from dataclasses import dataclass
from dotenv import load_dotenv

load_dotenv()

DEFAULT_GROQ_MODEL = "openai/gpt-oss-120b"


@dataclass(frozen=True)
class EvaluationConfig:
    """Runtime configuration loaded from environment variables."""

    provider: str = "groq"
    groq_api_key: str | None = None
    groq_model: str = DEFAULT_GROQ_MODEL
    timeout_seconds: float = 45.0
    max_retries: int = 2
    mock_mode: bool = False
    allow_mock_fallback: bool = True

    @classmethod
    def from_env(cls) -> "EvaluationConfig":
        """Build configuration from environment variables without exposing secrets."""
        api_key = os.getenv("GROQ_API_KEY", "").strip() or None
        model = os.getenv("GROQ_MODEL", DEFAULT_GROQ_MODEL).strip() or DEFAULT_GROQ_MODEL
        timeout = float(os.getenv("GROQ_TIMEOUT_SECONDS", "45"))
        max_retries = int(os.getenv("GROQ_MAX_RETRIES", "2"))
        mock_flag = os.getenv("EVALUATION_MOCK_MODE", "false").strip().lower() in {
            "1",
            "true",
            "yes",
            "on",
        }
        return cls(
            provider="groq",
            groq_api_key=api_key,
            groq_model=model,
            timeout_seconds=timeout,
            max_retries=max_retries,
            mock_mode=mock_flag,
            allow_mock_fallback=True,
        )

    @property
    def is_live_ready(self) -> bool:
        """Return True when live Groq calls are enabled and an API key is present."""
        return bool(self.groq_api_key) and not self.mock_mode
