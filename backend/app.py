"""FastAPI service for synthetic cardiovascular-mortality examples.

Use fictional inputs only. This demonstration is unsuitable for patient care.
"""

from __future__ import annotations

import json
import os
from functools import lru_cache
from pathlib import Path
from typing import Literal

from fastapi import FastAPI, HTTPException, Response
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, ConfigDict, Field, model_validator

from .portable import export_parameters, score
from .advice import router as advice_router
from .interview import router as interview_router

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_MODEL_PATH = ROOT / "backend" / "baseline.json"
LOCAL_MODEL_PATH = ROOT / "models" / "logistic_baseline_v1.joblib"
HOSTED = os.getenv("CARDIO_HOSTED") == "1"

LABELS = {
    "age_years": "Age",
    "gender_code": "Recorded male/female category",
    "systolic_bp_mmhg": "Systolic blood pressure",
    "bmi": "Body mass index",
    "total_cholesterol_mg_dl": "Total cholesterol",
    "hdl_cholesterol_mg_dl": "HDL cholesterol",
    "current_smoker": "Current smoking",
    "diabetes": "Self-reported diabetes",
}


class AssessmentInput(BaseModel):
    model_config = ConfigDict(extra="forbid", allow_inf_nan=False)

    age_years: int = Field(ge=40, le=79)
    recorded_category: Literal["male", "female"]
    systolic_bp_mmhg: float | None = Field(default=None, gt=0)
    bmi: float | None = Field(default=None, gt=0)
    total_cholesterol_mg_dl: float | None = Field(default=None, gt=0)
    hdl_cholesterol_mg_dl: float | None = Field(default=None, gt=0)
    current_smoker: bool | None = None
    diabetes: bool | None = None

    @model_validator(mode="after")
    def hdl_is_part_of_total(self):
        if (self.hdl_cholesterol_mg_dl is not None
                and self.total_cholesterol_mg_dl is not None
                and self.hdl_cholesterol_mg_dl > self.total_cholesterol_mg_dl):
            raise ValueError("HDL cholesterol cannot exceed total cholesterol; check the entered units and values")
        return self


class InterviewAssessmentInput(AssessmentInput):
    prior_cvd: Literal["no"]


class Factor(BaseModel):
    field: str
    label: str
    direction: Literal["higher", "lower", "neutral"]
    log_odds_contribution: float
    missing: bool


class AssessmentResult(BaseModel):
    probability: float
    percentage: float
    reference_probability: float
    outcome: str
    horizon_years: int
    model_id: str
    calibrated: bool
    factors: list[Factor]
    missing_fields: list[str]
    outside_training_range: list[str]
    notice: str


app = FastAPI(title="Cardiovascular Risk Research Demo", version="0.1.0",
              openapi_url=None if HOSTED else "/openapi.json")
app.include_router(interview_router)
app.include_router(advice_router)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)


@lru_cache(maxsize=1)
def load_artifact() -> dict:
    path = DEFAULT_MODEL_PATH
    if not HOSTED:
        default = LOCAL_MODEL_PATH if LOCAL_MODEL_PATH.exists() else DEFAULT_MODEL_PATH
        path = Path(os.getenv("CARDIO_MODEL_PATH", str(default)))
    if path.suffix == ".joblib":
        import joblib
        return export_parameters(joblib.load(path))
    artifact = json.loads(path.read_text())
    if (set(artifact.get("terms", {})) != set(LABELS)
            or artifact.get("features") != list(artifact["terms"])):
        raise ValueError("Model artifact is incomplete")
    return artifact


@app.get("/api/health")
def health() -> dict:
    try:
        artifact = load_artifact()
    except (FileNotFoundError, ValueError):
        return {"status": "model_not_ready", "research_only": True}
    return {"status": "ok", "model_id": artifact["model_id"], "research_only": True}


@app.get("/api/model")
def model_info() -> dict:
    try:
        artifact = load_artifact()
    except (FileNotFoundError, ValueError) as error:
        raise HTTPException(status_code=503, detail="The research model is unavailable.") from error
    return {
        "model_id": artifact["model_id"],
        "outcome": artifact["outcome"],
        "horizon_years": 10,
        "population": artifact["population"],
        "training_n": artifact["training_n"],
        "training_events": artifact["training_events"],
        "calibrated": artifact["calibrated"],
        "research_only": True,
    }


@app.post("/api/predict", response_model=AssessmentResult)
def predict(values: AssessmentInput, response: Response) -> AssessmentResult:
    response.headers["Cache-Control"] = "no-store"
    try:
        artifact = load_artifact()
    except (FileNotFoundError, ValueError) as error:
        raise HTTPException(status_code=503, detail="The research model is unavailable.") from error
    row = values.model_dump()
    row["gender_code"] = 1 if row.pop("recorded_category") == "male" else 2
    missing = [field for field in artifact["features"] if row[field] is None]
    probability, reference_probability, contributions = score(artifact, row)
    factors = []
    for field, contribution in contributions.items():
        direction = "neutral" if abs(contribution) < 1e-10 else ("higher" if contribution > 0 else "lower")
        factors.append(Factor(
            field=field, label=LABELS[field], direction=direction,
            log_odds_contribution=round(contribution, 5), missing=field in missing,
        ))
    factors.sort(key=lambda item: abs(item.log_odds_contribution), reverse=True)
    outside = [field for field, limits in artifact["training_bounds"].items()
               if row[field] is not None and not limits["min"] <= row[field] <= limits["max"]]
    return AssessmentResult(
        probability=probability,
        percentage=round(probability * 100, 1),
        reference_probability=reference_probability,
        outcome=artifact["outcome"], horizon_years=10,
        model_id=artifact["model_id"], calibrated=False,
        factors=factors, missing_fields=missing, outside_training_range=outside,
        notice="Research demonstration using synthetic examples only. The estimate is uncalibrated and is not a diagnosis or treatment recommendation.",
    )


@app.post("/api/interview/predict", response_model=AssessmentResult)
def predict_interview(values: InterviewAssessmentInput, response: Response) -> AssessmentResult:
    return predict(values, response)
