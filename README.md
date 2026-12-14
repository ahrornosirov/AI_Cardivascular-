# Cardiovascular risk research prototype

[Open the live CardioRisk demo](https://cardio-risk-ai-sigma.vercel.app/) · Use fictional examples only.

This repository begins with the research design for the team's approved title, **AI-Based Cardiovascular Risk Assessment System Using Explainable Machine Learning**. The proposed first model estimates **10-year cardiovascular mortality** from baseline clinical and lifestyle measurements. It is a research decision-support prototype, not a diagnostic tool or a validated clinical risk calculator.

## Project documents

Browse the [documentation index](docs/README.md) for the cumulative IMRAD outline, proposal, earlier drafts, presentation, research plan, and experiment records.

## Current project scope

The team has **no access to hospital records or a private ten-year follow-up cohort**. This project uses only public NHANES baseline data and the public CDC linked-mortality outcomes already documented here. The web demonstration will use synthetic example patients; real-patient clinical use and hospital integration are outside the current project. If a hospital partnership becomes possible later, external validation would be a separate phase and would not require us to retrain the initial model.

Start with [Research Protocol v1](docs/research_protocol_v1.md), the [data dictionary](docs/data_dictionary_v1.md), and the [joined-cohort report](docs/cohort_report_v1.md). The target was confirmed on 6 October 2026. The cohort includes 8,902 development people (274 events) and 2,941 later-cycle people (87 events). A [preliminary logistic baseline](docs/baseline_results_v1.md) has been evaluated; it is not a validated clinical risk calculator. The [predictor-quality audit](docs/predictor_quality_v1.md) records missingness, observed extremes, and the HDL measurement issue.

## Reproduce the cohort audit

Use a Python environment with packages from `requirements-research.txt`. From this directory:

```bash
python scripts/audit_mortality.py
python scripts/download_nhanes.py
python scripts/build_cohort.py
```

The scripts download official CDC files, validate source checksums, and write the person-level cohort to ignored `data/processed/cohort_v1.csv`. The committed [source manifest](docs/nhanes_source_manifest.csv) and [machine-readable cohort audit](docs/cohort_feasibility.json) make the data provenance and counts reviewable.

The [baseline plan](docs/model_plan_v1.md) was written before training. Run `python scripts/train_baseline.py` to reproduce the [preliminary logistic-regression results](docs/baseline_results_v1.md). The temporal evaluation cycle has been inspected for this baseline; later model selection must still use development data only.

The [development-only comparison plan](docs/model_comparison_plan_v1.md) fixes the random-forest and histogram-gradient-boosting candidates before fitting them. After the baseline run, use `python scripts/audit_predictors.py` and `python scripts/compare_models.py` to reproduce the [predictor-quality audit](docs/predictor_quality_v1.md) and [model comparison](docs/model_comparison_v1.md). The model comparison reads development labels from the baseline's development prediction file and does not score the later cycle.

The [calibration plan](docs/calibration_plan_v1.md) specifies a nested development-only comparison of the original logistic probability, sigmoid calibration, and isotonic calibration. Run `python scripts/compare_calibration.py` after the baseline to reproduce the [calibration result](docs/calibration_results_v1.md). The written selection rule retained the original logistic output for the local demo: neither calibration method improved its Brier score. This does not establish clinical calibration in another population.

## Hosted research demo

The Vercel project uses the repository root. `vercel.json` builds the React app in hosted mode and routes `/api/*` to FastAPI in `api/index.py`. Verify a deployment at `/api/health` and try both invented examples. A and B should display 0.3% and 26.7% respectively.

Use fictional cases only. The hosted app sends inputs and chat questions to the server. It uses the fitted logistic model, guided controls, patient summary, factor explanations, and built-in educational guidance. It does not call Ollama or a third-party AI provider. Free-text interview interpretation and language-model routing require the local setup below.

`backend/baseline.json` contains fitted parameters and aggregate statistics. Run `python -m scripts.export_parameters` after fitting the trusted pipeline to regenerate it. Only the lightweight dependencies in `requirements.txt` are needed for hosted scoring. The research dependencies include the training and testing tools.

## Run the local web prototype

This is a working **synthetic-case research demo**, not a clinical service. It uses the fixed logistic baseline trained on the 1999-2006 development cohort. Its displayed probability is preliminary and has not been recalibrated or externally validated. The form has no name or identifier field and does not save submitted values.

Install the Python requirements, build the cohort as above, then fit the local artifact:

```bash
python -m pip install -r requirements-research.txt
python scripts/export_demo_model.py
python -m uvicorn backend.app:app --reload --host 127.0.0.1 --port 8000
```

In a second terminal, start the React frontend:

```bash
cd frontend
npm ci
npm run dev
```

Open `http://127.0.0.1:5173`. The form accepts the eight modeled variables, flags missing and outside-training-range values, and shows exact logistic-model contributions on the log-odds scale. It deliberately does not assign low/medium/high categories, suggest treatment, or invent an uncertainty score. API documentation is available locally at `http://127.0.0.1:8000/docs`.

Choose **Guided interview** to build a fictional profile one question at a time, correct answers on the review screen, and see the estimate alongside sourced prevention information. The interview checks age and prior cardiovascular history before requesting an estimate. Its emergency button demonstrates an immediate stop and displays links to public guidance. The guided endpoint is `POST /api/interview/predict`, which requires `prior_cvd: "no"`.

**Answer in your own words** sends one fictional reply at a time to the local **Ollama** service through `POST /api/interview/interpret`. Start Ollama in another terminal with `OLLAMA_NO_CLOUD=1 ollama serve` and install the default model with `ollama pull llama3.2:latest` if it is missing. Set `CARDIO_INTERVIEW_MODEL` in the FastAPI process to try another local model. Check the suggested value before accepting it, or keep using the structured controls if Ollama is unavailable. Some phrases trigger the emergency screen before the model is called, including mentions of chest pressure or slurred speech. This phrase check can also stop on historical or negated mentions. The prototype uses English fictional replies.

Run the synthetic comparison with `python -m scripts.evaluate_interview qwen2.5:7b llama3.2:latest` after starting Ollama and installing both models. It checks the exact interpreted status, value, and unit across the same 21 replies and reports each mismatch.

In the development run, both models matched 17 of 21 replies. Llama 3.2 had a lower median response time on the development Mac (1.48 s versus 7.16 s for Qwen 2.5), so it is the demo default. Its four mismatches were requests for clarification on a blood-pressure reading, a height, a weight, and a former-smoking reply. This small fictional set measures interview behavior during development.

### Heart health assistant

Choose **Ask about heart health** in the top navigation. The assistant handles questions and follow-ups about prevention, home blood pressure monitoring, cholesterol, and preparing for a clinician visit. It runs [Qwen3 8B](https://ollama.com/library/qwen3:8b) locally and selects relevant guidance with American Heart Association and CDC links. The included text supports general education. Built-in checks handle common reading questions, possible emergency symptoms, and medication decisions. The reply footer shows the model used for each selected response.

With Ollama running, install the advisory model with `ollama pull qwen3:latest`. Set `CARDIO_ADVICE_MODEL` to select another installed model. If the default model is missing, the backend tries Google's [MedGemma 4B](https://ollama.com/library/medgemma:4b).

The profile form and guided review accept optional diastolic pressure, pulse, and measurement conditions. Very high readings display immediate guidance across entry, results, print and attached chat. Both entry paths require a confirmed answer about prior cardiovascular disease before calculating an estimate. The **Patient summary** shows what was entered, calculated, or left missing. Calculate a fictional profile to open **Explain my risk** and see prevention suggestions based on the confirmed answers.

Enable **Use this fictional assessment** in chat to ask about saved measurements or the estimate. The advice API receives the question, the previous turn’s topics, an optional measurement clarification, and the attached case’s readings and recorded diabetes history when enabled. The routing model receives the question, topic IDs, and whether a case is attached. The browser reads the percentage and factor explanations from the existing prediction result. The browser keeps the conversation in page memory and clears it when the assessment is edited or replaced.

The [handoff retest](docs/qa/cardiorisk-2026-12-12/retest.md) records the browser and conversation checks.

Run `python -m scripts.evaluate_advice medgemma:4b qwen3:latest` to compare model routing on the same 17 fictional questions before the built-in checks. Qwen3 matched 15 of 17 expected decisions in the development run. MedGemma matched 14 of 17. Both missed an unlabeled reading, which now gets a direct clarification in the app.

Run API checks after exporting the model with `python -m pytest -q`. The serialized model in ignored `models/` can be rebuilt from the public cohort; do not load an untrusted replacement artifact. Keep both local servers bound to your own computer and use invented examples only.

## Planned sequence

1. Confirm target, population, data access, predictor availability, and event count. **Cohort audit complete.**
2. Document the literature and data dictionary. **Data dictionary drafted; literature review pending.** A [parallel literature-review prompt](docs/antigravity_literature_task.md) is ready.
3. Build reproducible cleaning, preprocessing, and exploratory analysis. **Cohort and predictor-quality audits completed; additional sensitivity analyses pending.**
4. Compare logistic regression, random forest, and a justified boosting model using internal validation. **Fixed development-only comparison completed; calibration analysis pending.**
5. Evaluate discrimination, calibration, missing-data handling, and subgroups with transparent limitations. **Development-only calibration comparison completed; further sensitivity and subgroup analyses pending.**
6. Add explanations and uncertainty that correspond to the trained model and evaluation design. **Exact logistic contributions implemented for the local demo; formal SHAP and uncertainty study pending.**
7. Build the FastAPI and React demonstration. **First local synthetic-case version implemented; user and clinical review pending.**

## Source material

The problem, question, and objective mapping has been checked against the team's 2 October 2026 Week 3 submission. The source PDF is kept outside this repository in the user's Downloads folder.
