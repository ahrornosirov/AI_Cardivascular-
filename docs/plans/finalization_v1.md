# CardioRisk v1 finalization plan

**Review date** 12 December 2026  
**Release target** A local university demonstration for students and research reviewers, using fictional cases only.  
**First demo** Follow the [one-day feature plan](patient_features_v1.md) for the initial working version.

**Full release estimate** Four working weeks for one developer with a research lead, a clinician reviewer and five testers available during the project. Allow extra time for recruitment, review and fixes. These are proposed milestones.

## What works today

The assessment, factor chart and [prevention explainer](../../frontend/src/PreventionExplainer.jsx) use the calculated profile. The explainer adapts to reported smoking, diabetes, missing measurements and the strongest supplied factor. The [chat client](../../frontend/src/HeartHealthAssistant.jsx) sends only the current question and up to three topic labels. The [adviser](../../backend/advice.py) handles some measurements and safety questions directly. Qwen3 selects from written guidance for other questions. Neither path receives the assessment.

| Local check | Finding |
| --- | --- |
| Calculate fictional A and B in the form | The displayed 10-year cardiovascular mortality estimates were 0.3% and 26.7%. The explanations changed. |
| Ask “Is my blood pressure good?” with a fresh chat for each | Identical requests and replies asking for both numbers. A already supplied systolic 120 and B supplied 164 mmHg. Neither had a diastolic value. |
| Change from A to B before clearing chat | A's conversation remained visible. The client can reuse old topic labels. |
| Load B in the guided interview at 390 px width | The estimate matched the form. “What factors contributed most to my estimate?” returned a generic clarification from Qwen3. |
| Run automated checks | 66 Python tests passed and the frontend production build succeeded. Human usability and clinical accuracy remain untested in this review. |

## Week 1 — Keep each case separate

**Developer and research lead**

- Give chat two visible modes, **General questions** and **Ask about this result**. Open in general mode. After calculation, offer a button beside the result to attach that specific fictional case. Show which values are available and provide a detach action.
- Clear case chat, pending replies and remembered topics on edit, restart, example change, mode change or detach. Reject late responses for an old case. Keep this state in memory and exclude question text and measurements from logs.
- Align eligibility in both entry paths and APIs. The guided interview checks prior cardiovascular disease while the form currently omits that check. Apply the study's age and history criteria consistently. Keep general education accessible when an estimate is unavailable.

**Pass when** switching A → B during a slow response leaves no A text, topics or result in B. General requests contain no profile. The same eligible inputs produce the same result through both paths, and ineligible or unknown history blocks the estimate.

## Week 2 — Answer questions using confirmed values

**Developer with clinician review**

- Add an optional, validated case object to the advice API. Reuse the existing prediction function for numeric results and ranked factors. Keep calculation and safety decisions in application code. Give the local language model only the context needed to understand the question.
- Distinguish entered, derived, missing, imputed and out-of-range values. Never quote an imputed value as a measurement. Keep optional diastolic pressure, pulse, units and rest/activity context separate from the eight predictors. Confirm corrections before changing a profile or recalculating.
- Answer the question first, show the values used, ask one focused follow-up if needed and link the relevant source. Review blood pressure wording against the [American Heart Association guide](https://www.heart.org/en/health-topics/high-blood-pressure/understanding-blood-pressure-readings/). Give urgent symptom handling priority over any estimate. Keep medication decisions with clinicians.

| Fictional test | Expected behavior |
| --- | --- |
| B asks “Is my blood pressure good?” | “The profile lists 164 mmHg as the top number. What was the bottom number from that same reading?” Include reviewed guidance for the known value without waiting for a reply. |
| B replies “94” | Confirm it belongs to that reading. Never join unrelated measurements or silently alter the model inputs. |
| “Why hear rate is 157 is it safe?” followed by “I meant blood pressure” | Resolve the correction, check what 157 represents and distinguish it from the saved reading. |
| “Why did I get 26.7%?” | Use B's actual factors and directions, explain the outcome and time horizon, and avoid causal or treatment claims. |
| No attached case, missing values or offline model | Explain the limitation and offer the next available action. Preserve built-in safety responses. |

**Pass when** both entry paths pass these examples and every quoted case value can be traced to a confirmed input or deterministic result.

## Week 3 — Measure usefulness and safety

**Developer, clinician reviewer and five representative users**

- Freeze 100 new fictional conversations before evaluation. Include corrections, ambiguous numbers, missing data, profile changes, symptoms, medication requests and model outages. Score the complete visible replies. The earlier 17-question comparison measured topic selection only.
- Have the clinician review expected responses and flag unsafe omissions, invented facts, misleading reassurance and unsupported recommendations. Record failures and repeat the tests after fixes.
- Ask each tester to complete a case, explain the estimate, ask a follow-up, correct a value and switch cases without coaching. Include mobile and desktop, keyboard navigation and print preview. Record completion, errors, time and misunderstood language.

**Proposed demo criteria** At least 90 of 100 conversations are relevant and correct under the review rubric. All specified urgent scenarios follow the reviewed path. Zero invented measurements, case mix-ups or unresolved critical safety errors. At least four of five testers complete each task unaided and all five understand the research limitation. Retest failed tasks after changes. This small evaluation cannot establish clinical safety.

## Week 4 — Close the research and package the demo

**Research lead and developer**

- Reproduce the [baseline](../baseline_results_v1.md), comparison and calibration results. Report missing-data sensitivity, exploratory subgroups with event counts, and limits of the survey design and uncertainty estimates. Keep the previously inspected 2007–2008 cohort out of tuning. Explain why the exact logistic contributions fit the chosen model.
- Verify the literature matrix and align the manuscript, slides, UI and PDF report with the [protocol](../research_protocol_v1.md) and [TRIPOD+AI checklist](https://www.tripod-statement.org/wp-content/uploads/2019/12/TRIPODAI_checklist.pdf). Document omissions explicitly.
- Pin dependencies and model versions, distinguish prediction and Ollama availability, and provide one startup command with a troubleshooting guide. Rehearse on a clean machine with and without Ollama.

**Release when** a second person can reproduce both example results and demonstrate the chat, correction, reset, offline behavior and PDF export. Archive the test report, reviewer findings, known limitations and demo script with the release. Withhold unreviewed adviser features if critical issues remain.

## Separate decision for real patient use

Keep v1 synthetic. The US NHANES temporal evaluation had 87 outcome events and does not establish performance in Uzbekistan. Before a patient pilot, define intended users and clinical responsibility, obtain local ethics, privacy, security and regulatory review, independently validate the model in the intended population, and evaluate the adviser under clinical supervision with monitoring and stopping criteria. Plan patient and clinician involvement using [WHO guidance on health AI](https://www.who.int/news/item/18-01-2024-who-releases-ai-ethics-and-governance-guidance-for-large-multi-modal-models).
