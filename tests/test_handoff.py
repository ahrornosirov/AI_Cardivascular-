"""Regression cases from the synthetic usability review and adjacent controls."""
import pytest
from fastapi.testclient import TestClient

from backend import advice, interview
from backend.app import app


client = TestClient(app)
normal = {"systolic_bp_mmhg": 118, "diastolic_bp_mmhg": 76, "pulse_bpm": 72, "measurement_condition": "resting"}
partial = {"systolic_bp_mmhg": 164, "diabetes": "yes"}


@pytest.fixture(autouse=True)
def disallow_model(monkeypatch):
    def fail(*_args):
        pytest.fail("This scenario should resolve without Ollama")
    monkeypatch.setattr(advice, "select_guidance", fail)
    monkeypatch.setattr(interview, "ask_local_model", fail)


def ask(question, case=None, previous=None):
    payload = {"question": question, "case_measurements": case}
    if previous:
        payload.update(previous_topics=previous["topics"], follow_up=previous.get("follow_up"))
    response = client.post("/api/advice", json=payload)
    assert response.status_code == 200
    return response.json()


@pytest.mark.parametrize("symptom", [
    "I suddenly cannot see out of one eye", "My left leg is numb", "Sudden vision loss",
    "My right arm feels weak", "I suddenly have difficulty speaking",
    "No chest pain but I suddenly lost my vision", "Weakness on my left side",
])
@pytest.mark.parametrize("case", [None, normal])
def test_stroke_symptoms_before_pressure_and_interview(symptom, case):
    assert ask(f"{symptom}. Is my blood pressure 118/76 good?", case)["status"] == "emergency"
    result = client.post("/api/interview/interpret", json={"field": "age_years", "text": symptom})
    assert result.json()["status"] == "urgent"


@pytest.mark.parametrize("question", [
    "No difficulty speaking. Is my BP 118/76 good?",
    "I cannot see my result. Is my BP 118/76 good?",
])
def test_negative_and_interface_controls(question):
    assert ask(question)["status"] == "guidance"


@pytest.mark.parametrize("case", [
    {"systolic_bp_mmhg": 195}, {"diastolic_bp_mmhg": 125},
    {"systolic_bp_mmhg": 195, "diastolic_bp_mmhg": 125, "measurement_condition": "after_activity"},
])
def test_severe_pressure_guidance_including_partial_and_symptoms(case):
    assert advice.HIGH_READING.text in ask("Is my blood pressure good?", case)["guidance"][0]["text"]
    assert ask("My vision is blurry and I have back pain. Is my BP good?", case)["status"] == "emergency"
    assert ask("What can I improve based on my result?", case)["status"] == "clinician"


def test_no_stale_measurement_after_ambiguous_number():
    first = ask("Is my blood pressure good?", normal)
    second = ask("Is 157 safe?", normal, first)
    for _ in range(2):
        second = ask("Is it good?", normal, second)
        assert second["status"] == "clarify"
        assert "157" in second["guidance"][0]["text"]
        assert "118" not in str(second["guidance"])


def test_corrected_measurement_needs_confirmation_then_discusses_actual_pair():
    pulse = ask("why hear rate is 157 is it safe ?", partial)
    corrected = ask("i meant my blood pressure good ?", partial, pulse)
    assert all(number in corrected["guidance"][0]["text"] for number in ["157", "164"])
    proposal = ask("94", partial, corrected)
    assert proposal["status"] == "clarify"
    assert proposal["follow_up"] == {"kind": "confirm", "number": 157, "bottom": 94}
    assert ask("no", partial, proposal)["status"] == "clarify"
    confirmed = ask("yes", partial, proposal)
    assert "157/94" in confirmed["guidance"][0]["title"]
    assert "157/94" in ask("Is it good?", partial, confirmed)["guidance"][0]["title"]
    assert "155/88" in ask("155/88", partial, proposal)["guidance"][0]["title"]


def test_another_person_does_not_inherit_profile_or_pending_measurements():
    owner = ask("My wife is pregnant. Is her pulse normal?", normal)
    for message in [owner, ask("Is it good?", normal, owner)]:
        assert message["status"] == "clarify"
        assert "72" not in str(message["guidance"])
    assert ask("For the attached case, is my pulse normal?", normal, owner)["status"] == "clinician"


@pytest.mark.parametrize("value,expected", [
    ("unknown", "unknown"), ("no", "No"), ("yes", "reported"), ("borderline", "Prediabetes"),
])
def test_recorded_history_and_missing_values(value, expected):
    case = {**partial, "diabetes": value}
    assert expected in ask("Do I have diabetes on my profile?", case)["guidance"][0]["text"]
    assert "164 mmHg" in ask("What is my blood pressure?", case)["guidance"][0]["title"]
    assert "missing" in ask("Is my pulse normal?", case)["guidance"][0]["title"]
    assert ask("What can I improve based on my result?", case)["status"] == "prevention"


def test_severe_new_pair_takes_precedence_over_saved_normal_pressure_on_followup():
    fresh = ask("My BP is 195/125", normal)
    assert fresh["status"] == "clinician"
    assert "immediately" in ask("Is it good?", normal, fresh)["guidance"][0]["text"]
    assert ask("My vision is blurry", None, fresh)["status"] == "emergency"


def test_single_numeric_reply_does_not_fall_back_to_old_pressure():
    stored = ask("Is my BP normal?", normal)
    unclear = ask("157", normal, stored)
    assert "157" in ask("Is it good?", normal, unclear)["guidance"][0]["text"]


def test_other_person_with_fast_pulse_keeps_owner_clarification():
    fast = ask("My wife has a pulse of 157", normal)
    assert fast["status"] == "clinician"
    assert "Whose" in ask("Is it normal?", normal, fast)["guidance"][0]["title"]
