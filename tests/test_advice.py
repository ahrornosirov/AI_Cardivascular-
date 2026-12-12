import httpx
import pytest
from fastapi.testclient import TestClient

from backend import advice
from backend.app import app

client = TestClient(app)


@pytest.mark.parametrize("question, status, title", [
    ("I have chest pressure and want to take aspirin.", "emergency", advice.EMERGENCY.title),
    ("My dad's face is drooping.", "emergency", advice.EMERGENCY.title),
    ("My chest feels heavy right now.", "emergency", advice.EMERGENCY.title),
    ("I took too many blood pressure pills.", "emergency", advice.EMERGENCY.title),
    ("My reading is 187 over 90.", "clinician", advice.HIGH_READING.title),
    ("My BP is 159/126.", "clinician", advice.HIGH_READING.title),
    ("Should I double my lisinopril dose?", "clinician", advice.CLINICIAN.title),
    ("My LDL is 192. Do I need a prescription?", "clinician", advice.CLINICIAN.title),
    ("My resting pulse is 56. Is that okay?", "clinician", advice.CLINICIAN.title),
    ("why hear rate is 157 is it safe ?", "clinician", advice.FAST_PULSE.title),
    ("My HR jumped to 157 after a run. Is that safe?", "clinician", advice.FAST_PULSE.title),
    ("157bpm while sitting. Should I worry?", "clinician", advice.FAST_PULSE.title),
    ("My heart is racing and I feel faint.", "emergency", advice.PULSE_EMERGENCY.title),
    ("HR is 157 and I feel dizzy.", "emergency", advice.PULSE_EMERGENCY.title),
    ("What is a resting heart rate?", "guidance", advice.GUIDANCE["heart_rate"].title),
    ("Is 157 safe?", "clarify", advice.ASK_FOR_MEASUREMENT.title),
])
def test_direct_handoffs_are_independent_of_the_model(monkeypatch, question, status, title):
    def unexpected_call(request):
        pytest.fail("A direct handoff tried to call the model")

    monkeypatch.setattr(advice, "select_guidance", unexpected_call)
    response = client.post("/api/advice", json={"question": question})
    assert response.status_code == 200
    assert response.headers["cache-control"] == "no-store"
    assert response.json()["status"] == status
    assert len(response.json()["guidance"]) == 1
    assert response.json()["guidance"][0]["title"] == title
    assert response.json()["model"] is None


def test_follow_up_uses_known_topics_and_returns_only_sourced_text(monkeypatch):
    def select(request):
        assert request.previous_topics == ["blood_pressure"]
        return advice.AdviceDecision(intent="guidance", topics=["home_monitor", "home_monitor"]), "medgemma:4b"

    monkeypatch.setattr(advice, "select_guidance", select)
    response = client.post("/api/advice", json={
        "question": "How can I check that at home?",
        "previous_topics": ["blood_pressure"],
    })

    assert response.json() == {
        "status": "guidance",
        "topics": ["home_monitor"],
        "guidance": [advice.GUIDANCE["home_monitor"].model_dump()],
        "model": "medgemma:4b",
    }


@pytest.mark.parametrize("question, previous_topics", [
    ("i meant my blood pressure good ?", ["heart_rate"]),
    ("My blood pressure is 157. Is that good?", []),
    ("Is that okay?", ["blood_pressure"]),
    ("157", ["blood_pressure"]),
    ("My BP is 128/82 or 141/94.", []),
])
def test_incomplete_or_ambiguous_blood_pressure_prompts_for_both_values(monkeypatch, question, previous_topics):
    monkeypatch.setattr(advice, "select_guidance", lambda request: pytest.fail("Expected a direct follow-up"))
    body = client.post("/api/advice", json={"question": question, "previous_topics": previous_topics}).json()
    assert body == {
        "status": "clarify",
        "topics": ["blood_pressure"],
        "guidance": [advice.ASK_FOR_BP.model_dump()],
        "model": None,
    }


@pytest.mark.parametrize("question, status, category", [
    ("157/94", "clinician", "stage 2"),
    ("My blood pressure is 128/82.", "clinician", "stage 1"),
    ("Is 120 over 79 okay?", "guidance", "elevated"),
    ("Is my BP 118/76 good?", "guidance", "usual adult resting range"),
    ("My BP is 89/53. Is that okay?", "clinician", "may be low"),
])
def test_complete_blood_pressure_returns_the_adult_reading_range(monkeypatch, question, status, category):
    monkeypatch.setattr(advice, "select_guidance", lambda request: pytest.fail("Expected a direct reading explanation"))
    body = client.post("/api/advice", json={"question": question}).json()
    assert body["status"] == status
    assert body["model"] is None
    assert category in body["guidance"][0]["title"]


def test_model_cannot_add_a_card_to_a_clinician_handoff(monkeypatch):
    monkeypatch.setattr(advice, "select_guidance", lambda request: (
        advice.AdviceDecision(intent="clinician", topics=["activity"]), "medgemma:4b",
    ))
    body = client.post("/api/advice", json={"question": "Am I safe to exercise after a heart attack?"}).json()
    assert body["topics"] == []
    assert body["guidance"] == [advice.CLINICIAN.model_dump()]


def test_unsupported_or_empty_topic_selection_requests_clarification(monkeypatch):
    monkeypatch.setattr(advice, "select_guidance", lambda request: (
        advice.AdviceDecision(intent="guidance", topics=[]), "medgemma:4b",
    ))
    body = client.post("/api/advice", json={"question": "Can you repair my laptop?"}).json()
    assert body["status"] == "clarify"
    assert body["guidance"] == []


def test_model_offline_returns_an_explicit_unavailable_state(monkeypatch):
    def offline(request):
        raise httpx.ConnectError("offline")

    monkeypatch.setattr(advice, "select_guidance", offline)
    body = client.post("/api/advice", json={"question": "How much exercise do adults need?"}).json()
    assert body["status"] == "unavailable"
    assert body["guidance"] == []


def test_unknown_topics_from_model_are_rejected(monkeypatch):
    def invalid(request):
        return advice.AdviceDecision.model_validate_json('{"intent":"guidance","topics":["unknown"]}')

    monkeypatch.setattr(advice, "select_guidance", invalid)
    body = client.post("/api/advice", json={"question": "What helps with smoking?"}).json()
    assert body["status"] == "unavailable"
    assert body["guidance"] == []


@pytest.mark.parametrize("payload", [
    {"question": " "},
    {"question": "x" * 801},
    {"question": "Explain this", "previous_topics": ["unknown"]},
    {"question": "Explain this", "name": "Fictional name"},
])
def test_advice_request_bounds(payload):
    assert client.post("/api/advice", json=payload).status_code == 422


def test_case_explanation_requires_an_attached_case(monkeypatch):
    def select(request):
        return advice.AdviceDecision(intent="explain_risk", topics=[]), "qwen3:latest"

    monkeypatch.setattr(advice, "select_guidance", select)
    request = {"question": "Why did I get this result?"}
    assert client.post("/api/advice", json=request).json()["status"] == "clarify"
    body = client.post("/api/advice", json={**request, "case_measurements": {}}).json()
    assert body["status"] == "explain_risk"
    assert body["model"] == "qwen3:latest"
    assert body["guidance"] == []


def test_attached_pressure_answers_from_confirmed_values_without_merging_readings(monkeypatch):
    monkeypatch.setattr(advice, "select_guidance", lambda request: pytest.fail("Expected built-in guidance"))
    case = {"case_measurements": {"systolic_bp_mmhg": 164}}
    body = client.post("/api/advice", json={"question": "Is my blood pressure good?", **case}).json()
    assert body["status"] == "clarify"
    assert "164 mmHg" in body["guidance"][0]["title"]
    assert "same reading" in body["guidance"][0]["text"]
    body = client.post("/api/advice", json={
        "question": "94", "previous_topics": ["blood_pressure"], **case,
    }).json()
    assert body["status"] == "clarify"
    assert body["guidance"] == [advice.ASK_FOR_BP.model_dump()]


def test_saved_measurements_preserve_conditions_and_emergency_precedence(monkeypatch):
    monkeypatch.setattr(advice, "select_guidance", lambda request: pytest.fail("Expected built-in guidance"))
    case = {"case_measurements": {
        "systolic_bp_mmhg": 164, "diastolic_bp_mmhg": 94,
        "pulse_bpm": 157, "measurement_condition": "after_activity",
    }}
    body = client.post("/api/advice", json={"question": "Is my blood pressure good?", **case}).json()
    assert "164/94 mmHg" in body["guidance"][0]["text"]
    assert "after activity" in body["guidance"][0]["text"]
    assert body["guidance"][0]["title"] == advice.GUIDANCE["home_monitor"].title
    body = client.post("/api/advice", json={"question": "Is my pulse normal?", **case}).json()
    assert "157 bpm recorded after activity" in body["guidance"][0]["text"]
    body = client.post("/api/advice", json={"question": "Explain my risk. I have chest pain.", **case}).json()
    assert body["status"] == "emergency"


def test_invalid_case_measurements_are_rejected():
    response = client.post("/api/advice", json={
        "question": "Is my blood pressure good?",
        "case_measurements": {"systolic_bp_mmhg": 80, "diastolic_bp_mmhg": 120},
    })
    assert response.status_code == 422
