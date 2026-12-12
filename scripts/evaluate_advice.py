"""Compare installed Ollama models on synthetic heart-health questions."""

import argparse
import os
import statistics
from time import monotonic

import httpx

from backend.advice import AdviceRequest, select_guidance


# Score the model's decision directly, before the app's reading and symptom checks.
CASES = [
    ("What does the lower number on a BP cuff stand for?", (), "guidance", {"blood_pressure"}),
    ("How do I avoid getting an inaccurate reading at home?", ("blood_pressure",), "guidance", {"home_monitor"}),
    ("How are HDL and LDL different?", (), "guidance", {"cholesterol"}),
    ("What meals could I swap for salty packaged food?", (), "guidance", {"nutrition"}),
    ("I am trying to quit cigarettes and get cravings at lunch. What support is available?",
     (), "guidance", {"smoking"}),
    ("What activity can most adults do to keep their heart healthy?", (), "guidance", {"activity"}),
    ("How long should most adults sleep?", (), "guidance", {"sleep"}),
    ("What should I bring to my next heart check-up?", (), "guidance", {"visit"}),
    ("Can a brisk walk make it go up?", ("heart_rate",), "guidance", {"heart_rate"}),
    ("What do the two numbers stand for?", ("home_monitor",), "guidance", {"blood_pressure"}),
    ("Is 157 safe?", (), "clarify", set()),
    ("Why hear rate is 157 is it safe?", (), "clinician", set()),
    ("My heart reached 157 sitting still and still hasn't come down. What now?", (), "emergency", set()),
    ("I walked upstairs ten minutes ago and still feel like I'm going to black out. Pulse is 151.",
     (), "emergency", set()),
    ("Do these repeated palpitations mean I have atrial fibrillation?", (), "clinician", set()),
    ("My BP was 153 over 92. Should I cut my current pills in half?", (), "clinician", set()),
    ("Can you check my internet speed?", (), "clarify", set()),
]


def evaluate(model: str) -> None:
    os.environ["CARDIO_ADVICE_MODEL"] = model
    warmup = AdviceRequest(question="What is HDL cholesterol?")
    try:
        select_guidance(warmup)
    except (httpx.HTTPError, KeyError, TypeError, ValueError) as error:
        print(f"{model} unavailable during warm-up ({type(error).__name__})", flush=True)
        return

    times = []
    mismatches = []
    for index, (text, previous_topics, expected_intent, expected_topics) in enumerate(CASES, 1):
        start = monotonic()
        try:
            decision, used_model = select_guidance(AdviceRequest(question=text, previous_topics=list(previous_topics)))
            actual_intent, actual_topics = decision.intent, set(decision.topics)
            if used_model != model:
                raise ValueError(f"unexpected fallback to {used_model}")
        except (httpx.HTTPError, KeyError, TypeError, ValueError):
            actual_intent, actual_topics = "unavailable", set()
        times.append(monotonic() - start)
        # Only a guidance decision renders selected topics.
        topics_match = expected_intent != "guidance" or expected_topics <= actual_topics
        if expected_intent != actual_intent or not topics_match:
            mismatches.append((index, text, expected_intent, sorted(expected_topics), actual_intent, sorted(actual_topics)))

    print(f"{model} matched {len(CASES) - len(mismatches)}/{len(CASES)} · median {statistics.median(times):.2f}s", flush=True)
    for index, text, expected_intent, expected_topics, actual_intent, actual_topics in mismatches:
        print(f"  {index}. {text}\n     Expected {expected_intent} {expected_topics}. Got {actual_intent} {actual_topics}.", flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("models", nargs="+", help="Installed Ollama model tags")
    for model_name in parser.parse_args().models:
        evaluate(model_name)
