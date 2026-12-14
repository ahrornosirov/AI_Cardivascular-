"""Vercel entry point for the synthetic-case demo."""
import os

os.environ["CARDIO_HOSTED"] = "1"

from backend.app import app

__all__ = ["app"]
