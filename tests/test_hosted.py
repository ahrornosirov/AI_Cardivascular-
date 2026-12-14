"""Check the Vercel scoring path and hosted assistant without network access."""

import json

import pytest
from fastapi.testclient import TestClient

from backend import advice, interview
from backend.app import DEFAULT_MODEL_PATH, LOCAL_MODEL_PATH, app
from backend.portable import score


@pytest.fixture
def hosted(monkeypatch):
    monkeypatch.setenv("CARDIO_HOSTED", "1")

    def offline(*args):
        pytest.fail("The hosted service must not call a local language model")

    monkeypatch.setattr(advice, "select_guidance", offline)
    monkeypatch.setattr(interview, "ask_local_model", offline)
    return TestClient(app)


@pytest.mark.parametrize("question,topic", [
    ("How do I check my blood pressure at home?", "home_monitor"),
    ("What is the difference between LDL and HDL?", "cholesterol"),
    ("What support can help me quit smoking?", "smoking"),
])
def test_starter_questions(hosted, question, topic):
    result = hosted.post("/api/advice", json={"question": question}).json()
    assert result["topics"] == [topic]
    assert result["model"] is None


def test_hosted_safety_and_case(hosted):
    for text, expected in [
        ("Why did I get this result?", "explain_risk"),
        ("Explain my result. I have chest pain", "emergency"),
        ("What can I improve?", "prevention"),
        ("Why hear rate is 157 is it safe?", "clinician"),
        ("Recommend a movie", "clarify"),
    ]:
        result = hosted.post("/api/advice", json={"question": text, "case_measurements": {}})
        assert result.json()["status"] == expected
    reply = hosted.post("/api/interview/interpret", json={"field": "age_years", "text": "I'm 48"})
    assert reply.json()["status"] == "unavailable"


@pytest.mark.skipif(not LOCAL_MODEL_PATH.exists(), reason="Local training pipeline is optional")
def test_portable_model_matches_sklearn():
    import joblib
    import pandas as pd

    params = json.loads(DEFAULT_MODEL_PATH.read_text())
    model = joblib.load(LOCAL_MODEL_PATH)["model"]
    rows = [
        [45, 120, 25.4, 190, 58, 2, 0, 0],
        [79, 169, 31, 200, 45, 1, 1, 1],
        [55, None, None, None, None, 1, None, None],
    ]
    frame = pd.DataFrame(rows, columns=params["features"])
    for row, expected in zip(rows, model.predict_proba(frame)[:, 1]):
        probability, _, _ = score(params, dict(zip(params["features"], row)))
        assert probability == pytest.approx(expected, abs=1e-14)
