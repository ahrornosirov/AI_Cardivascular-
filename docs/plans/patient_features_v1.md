# CardioRisk one-day plan for four patient features

**Time budget** One developer, one eight-hour workday. Deliver a local demonstration with fictional cases using the existing prediction model, Qwen3 and English guidance. The [full release review](finalization_v1.md) is a separate milestone.

## What users can do by the end of the day

1. Enter one set of measurements in the profile form. Include systolic and diastolic pressure in mmHg, pulse in bpm and an activity selection of resting, during activity, after activity or unknown. Allow missing values. Only systolic pressure from this group affects the estimate.
2. Review a **Patient summary** showing the submitted values, calculated BMI, available history and missing information. Use the existing form to correct inputs. Clear the previous result and chat when editing or switching profiles.
3. Choose **Explain my risk** to see the outcome, time horizon, percentage and up to three leading supplied factors. Explain which way each moved the estimate relative to the model reference. Use the existing calculation directly so the button works offline. For the first AI interaction, let Qwen3 recognize questions like “Why did I get this result?” and display that same explanation for the explicitly attached case.
4. Open **Personalized prevention** to see why each existing suggestion appears, what to discuss and its source. Use confirmed smoking and diabetes answers and flag missing measurements. Keep unknown history distinct from a negative answer.

## Eight-hour schedule

| Work hour | Time | Work and completion check |
| --- | --- | --- |
| 1 | 1 h | Keep a confirmed profile in page memory. Reset chat and cancel pending replies when the case changes. |
| 2–3 | 2 h | Add optional pressure, pulse and activity fields to the profile form. Validate units and flag inconsistent readings. Preserve the eight prediction inputs. |
| 4 | 1 h | Build the summary from the current assessment. Mark missing and model-filled fields without displaying invented measurements. |
| 5–6 | 2 h | Add the explanation button and one case-specific chat intent. Reuse the backend's ranked factors. Keep urgent symptom checks first. |
| 7 | 1 h | Adapt the existing prevention cards to show which answers triggered them. |
| 8 | 1 h | Run the tests and frontend build, walk through the checks below and fix or disable failing features. |

## End-of-day demonstration

- Calculate Example B. The current model returns 26.7% estimated cardiovascular mortality over ten years. Age, current smoking and systolic pressure are the three largest upward contributors. Verify that the button and case-specific chat explanation agree.
- Add diastolic pressure, pulse and activity, then recalculate. Confirm that the summary updates and the percentage and ranked factors stay unchanged.
- Switch to Example A while a reply is pending. Expect 0.3% after calculation, no information from B and no smoking or diabetes recommendations specific to B.
- Leave a measurement blank. Verify the summary marks it as missing. Disconnect Ollama and verify the direct explanation and prevention cards still work.

**If time runs short** Keep the explanation button and defer free-text AI routing first. Clearly label chat as general guidance if it cannot reliably use the active case. Preserve time for case isolation and testing.

## Follow-up work after the demo

The detailed work below expands the demo to both input paths, multi-turn measurement corrections, shared advice rules, print support and broader evaluation. Clinical review and validation are outside this one-day estimate.

### One confirmed case

Keep the original answers, units, derived fields and current assessment together in page memory. Use a case revision to reject delayed responses. Let users explicitly attach or detach the case in chat. General questions send no case. Avoid identifiers, persistent chat storage and request-body logs.

In [App.jsx](../../frontend/src/App.jsx), [GuidedInterview.jsx](../../frontend/src/GuidedInterview.jsx) and [assessment.js](../../frontend/src/assessment.js), separate what the user reported from the eight values used for prediction. Preserve prior cardiovascular history, original cholesterol units and the interview's “prediabetes or borderline only” answer. The current conversion maps that last answer to a missing model input. Show both facts. Apply the same age and prior-history eligibility checks through both APIs.

### Measurement support

Group systolic and diastolic pressure in mmHg under one reading. Capture pulse in bpm with its own activity context. Offer resting, during activity, after activity and unknown, plus optional measurement time. Keep unrelated readings separate. Confirm ambiguous numbers, conflicting values and proposed chat corrections. If the user changes the baseline systolic value, invalidate the old estimate and offer recalculation. Diastolic pressure, pulse and measurement conditions are for context only.

Use the American Heart Association guides on [home blood pressure measurement](https://www.heart.org/en/health-topics/high-blood-pressure/understanding-blood-pressure-readings/monitoring-your-blood-pressure-at-home) and [pulse and activity](https://www.heart.org/en/health-topics/high-blood-pressure/the-facts-about-high-blood-pressure/all-about-heart-rate-pulse) when reviewing prompts.

### Patient summary

Build a shared review panel with **Edit** actions. Group age and recorded category, prior cardiovascular history, smoking and diabetes, height, weight, calculated BMI, blood pressure, pulse, conditions, total cholesterol and HDL. Label missing information, unit conversions and values outside the training range. After calculation, mark which missing inputs the model filled in. Keep optional context separate from the eight-input completeness count. Reuse these labels in print.

### Explain my risk

Extract a shared scoring function from [backend/app.py](../../backend/app.py). Let [backend/advice.py](../../backend/advice.py) accept an optional validated case and recompute the result when needed. Ignore any percentage claimed in the question when computing the explanation. If it differs from the current result, flag the discrepancy.

Use Qwen3 to interpret the question and select the relevant explanation. Render numbers, factor names and directions from the backend. Start with up to three supplied, non-neutral factors ranked by absolute contribution. Explain direction relative to the development reference. Keep technical detail expandable. Never describe a contribution as a percentage-point change, a cause or a guaranteed benefit. Use the same explanation directly for the button and offline fallback.

### Personalized prevention

Move the rules in [PreventionExplainer.jsx](../../frontend/src/PreventionExplainer.jsx) into a shared backend response for the result page and [chat](../../frontend/src/HeartHealthAssistant.jsx). Show up to three relevant topics initially, each with a reason, one practical next step and a source. Start with confirmed smoking, reported diabetes and measurement follow-up. Use [CDC prevention guidance](https://www.cdc.gov/heart-disease/prevention/) for content review. Ask for missing information without inferring a diagnosis. Check urgent symptoms before ordinary advice or scoring. Refer medication decisions to a clinician.

## Regression checks before user testing

- Reproduce A at 0.3% and B at 26.7% with the current model. Adding pulse, diastolic pressure or activity alone must leave the score and factor list unchanged.
- Try “157”, “hear rate 157” and “I meant blood pressure”. Clarify the measurement and whether it belongs to this case. Never silently change the original reading.
- Verify that missing, borderline and negative answers remain distinct in the summary and advice. Check that unsupported or ineligible profiles receive no estimate.
- Change examples while an answer is loading. Verify that the previous case cannot appear in the new chat, summary, printout or next request.
- Disable Ollama. Confirm the summary, calculation, direct explanation, reviewed prevention information and built-in urgent responses still work. Label unavailable AI functions clearly.
- Run the Python tests and frontend build. Test the full workflow by keyboard and at mobile width. Record results for the clinician review, 100-conversation evaluation and five-user study in the [release plan](finalization_v1.md).
