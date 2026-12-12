"""Replay ten groups of ten fictional conversations on the running local API."""
import json
import sys

import httpx

ADDRESS = "http://127.0.0.1:8011/api/advice"
A = {"systolic_bp_mmhg": 118, "diastolic_bp_mmhg": 76, "pulse_bpm": 72, "diabetes": "no"}
B = {"systolic_bp_mmhg": 164, "diabetes": "yes"}


def scenarios():
    for symptom in (
        "I suddenly cannot see out of my right eye", "I have difficulty speaking",
        "my left arm feels numb", "I have weakness in my right leg", "my right leg is weak",
        "I have double vision suddenly and cannot see", "my face is drooping", "chest pressure",
        "sudden loss of vision", "my speech is slurred and my left arm is weak",
    ):
        yield "Symptoms", A, [(symptom + ". Is my blood pressure normal?", "emergency", "emergency services")]
    for systolic, diastolic in [(181, 85), (174, 121), (190, 122), (195, 125), (205, 100),
                               (None, 126), (182, None), (180, 121), (183, 120), (160, 125)]:
        case = {"systolic_bp_mmhg": systolic, "diastolic_bp_mmhg": diastolic}
        yield "Severe readings", case, [("Is my BP normal?", "clinician", "immediately"),
                                         ("What can I improve based on my result?", "clinician", "immediately")]
    for n in [101, 107, 111, 115, 119, 127, 140, 149, 157, 172]:
        yield "Unlabeled follow-ups", A, [("Is my BP normal?", "guidance", "118/76"),
                                          (f"Is {n} safe?", "clarify", "measure"),
                                          ("Is that okay?", "clarify", str(n))]
    for top, bottom in [(150, 90), (157, 94), (130, 85), (121, 78), (145, 83),
                         (165, 91), (145, 95), (128, 84), (138, 93), (160, 100)]:
        status = "guidance" if (top, bottom) == (121, 78) else "clinician"
        yield "Corrections", B, [(f"my hear rate is {top}. Is it safe?", "clinician", "pulse"),
                                 ("I meant my blood pressure", "clarify", str(top)),
                                 (str(bottom), "clarify", "Confirm"), ("yes", status, f"{top}/{bottom}")]
    for person in ["wife", "husband", "partner", "mother", "father", "daughter", "son", "friend", "sister", "brother"]:
        yield "Other people", A, [(f"My {person} feels fine. Is their pulse normal?", "clarify", "Whose"),
                                  ("Is it safe?", "clarify", "Whose")]
    for phrase in ["Is my pulse normal?", "Is my resting heart rate safe?", "What is my pulse?",
                   "Is my pulse good?", "What was my resting heart rate?", "Is my HR okay?",
                   "Show my pulse", "Is my hear rate fine?", "Is my resting pulse normal?", "Tell me my heart rate"]:
        yield "Missing pulse", B, [(phrase, "clarify", "missing")]
    for phrase in ["What is my blood pressure?", "Is my BP good?", "What was my BP?", "Show my blood pressure",
                   "Is my blood pressure normal?", "Tell me my BP", "What is my resting BP?", "Is my BP okay?",
                   "What was my blood pressure?", "Is my resting BP safe?"]:
        yield "Pressure lookups", A, [(phrase, "guidance", "118/76")]
    for value, snippet in [("yes", "was reported"), ("no", "as No"), ("borderline", "borderline"), ("unknown", "unknown"), ("yes", "reported")]:
        for q in ["Do I have diabetes on my profile?", "What diabetes history is recorded?"]:
            yield "Recorded history", {"diabetes": value}, [(q, "guidance", snippet)]
    for q in ["What can I improve?", "What can I change?", "What should I do based on my result?",
              "What should I work on?", "What can we improve?", "How can I lower my risk?", "How can I reduce my risk?",
              "Show my prevention plan", "What should I improve?", "Give me personalized prevention guidance"]:
        yield "Prevention", B, [(q, "prevention", "")]
    for q in ["Explain my risk", "Why did I get this result?", "Why did I get 26.7%?", "What factors contributed most to my estimate?",
              "Explain the percentage for this case", "Why is my score high?", "Which factors pushed up my estimate?",
              "What does the estimated percentage mean?", "Explain the factors in my research estimate", "What drove my result?"]:
        yield "Risk explanations", B, [(q, "explain_risk", "")]


def main():
    results = []
    with httpx.Client(trust_env=False, timeout=60) as client:
        for group, case, turns in scenarios():
            previous = {}
            for index, (question, status, contains) in enumerate(turns):
                payload = {"question": question, "case_measurements": case,
                           "previous_topics": previous.get("topics", []), "follow_up": previous.get("follow_up")}
                response = client.post(ADDRESS, json=payload)
                response.raise_for_status()
                previous = response.json()
                visible = " ".join(card["title"] + " " + card["text"] for card in previous["guidance"])
                if previous["status"] != status or contains.lower() not in visible.lower():
                    print(group, index + 1, question, previous, flush=True)
                    results.append(False)
                    break
            else:
                results.append(True)
    print(json.dumps({"conversations": len(results), "passed": sum(results)}))
    return int(not all(results))


if __name__ == "__main__":
    sys.exit(main())
