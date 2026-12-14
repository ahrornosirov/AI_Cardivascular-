"""Run python -m scripts.export_parameters after fitting the trusted local artifact."""

import json
from pathlib import Path

import joblib

from backend.portable import export_parameters


if __name__ == "__main__":
    root = Path(__file__).resolve().parents[1]
    params = export_parameters(joblib.load(root / "models/logistic_baseline_v1.joblib"))
    path = root / "backend/baseline.json"
    path.write_text(json.dumps(params, indent=2, allow_nan=False) + "\n")
    print(f"Exported {params['model_id']} to {path}")
