# CardioRisk SRC Final Presentation: Speech Script and Study Guide

**Project:** AI-Based Cardiovascular Risk Assessment System Using Explainable Machine Learning  
**Team (Batch 12):** Axror Nosirov (230085), Jahongir Islomov (230033), Abbosxoja Obidoxojayev (221297)  
**Deck:** `CardioRisk_SRC_Final_Presentation.pptx` (CAU SRC template). The same script is in each slide's speaker notes.

Spoken length of the 12 main slides: about 1531 words, roughly 12 minutes at 130 words per minute. That leaves room inside the 13-minute talk and the 15-minute limit. Backup slides A–C come after Q&A and are used only if asked.

Every number below comes from the project records (`docs/baseline_results_v1.md`, `docs/model_comparison_v1.md`, `docs/calibration_results_v1.md`, `docs/cohort_report_v1.md`, `docs/qa/cardiorisk-2026-12-12/retest.md`) and the manuscript v3.

---

## Part 1. The project in brief

### What we did, in one paragraph

We built a web system that estimates a person's chance of dying from heart or cerebrovascular disease within ten years, and shows which recorded factors shaped that estimate. We trained it on public US data: NHANES health examinations (1999–2008) linked to the CDC 2019 death records. We compared three models, picked logistic regression, tested it on a later survey cycle it had not been trained on, and wrapped it in a web app with a guided interview, factor explanations and a heart-health assistant that runs on local language models. It is a research prototype for fictional cases, not a clinical tool.

### Research problems (RP)

| | Problem |
| --- | --- |
| RP1 | Clinical and lifestyle data in varied formats can produce incomplete or inconsistent model inputs. |
| RP2 | An AI model may classify risk poorly or output unreliable risk probabilities. |
| RP3 | Opaque predictions do not show which recorded factors shaped an individual risk result. |

### Research questions (RQ)

| | Question |
| --- | --- |
| RQ1 | How can data validation and preprocessing integrate clinical and lifestyle factors into reliable model inputs? |
| RQ2 | How well does the AI model discriminate and calibrate cardiovascular risk on held-out data? |
| RQ3 | How can explainable AI show the factors driving each risk estimate and communicate uncertainty? |

### Research objectives (RO)

**General objective:** to design, implement and evaluate an AI-based cardiovascular risk assessment system that integrates patient data, estimates risk and explains its outputs.

| | Objective |
| --- | --- |
| RO1 | Build a data validation and preprocessing pipeline and measure input completeness. |
| RO2 | Train and evaluate a risk model using held-out data, discrimination and calibration. |
| RO3 | Implement patient-level explanations and uncertainty displays, then assess their clarity. |

### How we found the solution: question → method → evidence → answer

| Question | What we did | Evidence | Answer |
| --- | --- | --- | --- |
| RQ1 inputs | Wrote a data dictionary; checked schema, units and valid codes; median / most-frequent imputation and scaling fitted **inside each training fold**, never silently set to zero | 7,843 of 8,902 development records complete; imputation kept 54 deaths that complete-case analysis would drop | **Yes** |
| RQ2 performance | Five-fold stratified cross-validation on 1999–2006; logistic regression vs. random forest vs. gradient boosting on identical folds; sigmoid and isotonic recalibration tested against a written rule; fixed model scored once on 2007–08 | Held-out AUROC 0.778 (0.738–0.819), Brier 0.0281, calibration slope 0.926, intercept −0.223 | **Partly**: good in a later period of the same US survey, but no independent population yet |
| RQ3 explanation | Exact logistic contributions (coefficient × standardized input difference from the reference), factor bars, "Explain my risk" summary, input-quality panel naming imputed values | API test: contributions sum to the model score within 0.0001; screens verified on fictional cases | **Partly**: built and verified, but a user comprehension study has not been run |

### The models we used

**1. Prediction models (these compute the risk)**

| Model | Role | Settings | Development result (8,902 people, 274 deaths) |
| --- | --- | --- | --- |
| Logistic regression | **Selected** final model | L2 penalty, C = 1, no class weighting | AUROC 0.777 · AUPRC 0.124 · Brier 0.02841 · slope 0.958 |
| Random forest | Comparator | 300 trees, max depth 6, min leaf 20 | AUROC 0.776 · AUPRC 0.119 · Brier 0.02855 · slope 1.233 |
| Histogram gradient boosting | Comparator | 200 iterations, learning rate 0.05, 7 leaves, min leaf 40 | AUROC 0.765 · AUPRC 0.118 · Brier 0.02866 · slope 0.824 |
| Sigmoid / isotonic recalibration | Tested, **not adopted** | Fitted on development folds | Sigmoid moved slope and intercept toward ideal but raised Brier to 0.02843, so the written rule kept the original output |

Why logistic regression? It had the lowest Brier score and the slope closest to 1, the differences from the other models were inside their bootstrap intervals (so no model was shown to be better), and its coefficients give exact, faithful explanations.

Eight predictors: age, recorded sex, systolic blood pressure, BMI, total cholesterol, HDL cholesterol, current smoking, self-reported diabetes.

**2. Local language models (these never compute risk)**, run on our own machine through Ollama:

| Model | Where it is used |
| --- | --- |
| Llama 3.2 | Guided interview: turns a free-text answer into a suggested value that the user must confirm |
| Qwen3 8B (`qwen3:latest`) | Heart-health assistant: routes a question to written, sourced guidance or to the model's own explanation |
| MedGemma 4B | Fallback for the assistant, used only if the Qwen3 model is not installed |

Before any language model runs, code handles emergency phrases (for example sudden vision loss), severe readings (systolic above 180 or diastolic above 120) and simple lookups.

**3. AI tools used to build the project** (as declared in `docs/ethics/SRC_Ethics_230085_230033_221297.pdf`): Claude Code and Google Antigravity were used as coding and writing assistants. They are tools, not authors.

### Tools and stack

Python, pandas, NumPy, scikit-learn, SciPy, matplotlib · FastAPI and Pydantic backend · React + Vite frontend · Ollama for local language models · pytest (99 tests) and Playwright browser checks.

---

## Part 2. Who speaks when (suggested split)

| Speaker | Slides | Approx. words | Approx. time |
| --- | --- | --- | --- |
| Axror Nosirov | 1, 2, 3, 10, 11 | 632 | 4.9 min |
| Jahongir Islomov | 4, 5, 7 | 466 | 3.6 min |
| Abbosxoja Obidoxojayev | 6, 8, 9 | 433 | 3.3 min |

Change the split freely; just keep each hand-over sentence (the "Transition" lines).

---

## Part 3. Speech script, slide by slide

### Slide 1. Title

**Speaker:** Axror Nosirov · **Time:** about 0:30 · 69 words

Good morning. We are Axror Nosirov, Jahongir Islomov and Abbosxoja Obidoxojayev, Batch 12. Our project is called "AI-Based Cardiovascular Risk Assessment System Using Explainable Machine Learning". In one sentence: we built and evaluated a web system that estimates a person's 10-year risk of dying from cardiovascular disease and shows which factors shaped that estimate. We will walk you through the problem, our method, the results, and our capstone plan.

> **Transition:** Let's start with the problem.

### Slide 2. Introduction: Problem & Motivation

**Speaker:** Axror Nosirov · **Time:** about 1:10 · 149 words

In our cohort of 11,843 US adults aged 40 to 79 with no history of heart disease or stroke, 361 people, about 3 percent, died from heart or cerebrovascular disease within ten years. That death is the outcome we predict. We identified three research problems. First, clinical and lifestyle data arrive in different formats and with gaps, so model inputs can be incomplete or inconsistent. Second, an AI model can rank people well and still give unreliable probabilities. Third, an opaque prediction does not show which recorded factors drove a person's result, so nobody can check it. We had no access to private hospital records, so we used public US data: the NHANES health examinations from 1999 to 2008, linked to CDC death records. Our project answers these problems with one system: it validates the inputs, estimates 10-year cardiovascular mortality risk with a calibrated model, and explains every estimate.

> **Transition:** So what already exists, and what is still missing?

### Slide 3. Research Gap & Objectives

**Speaker:** Axror Nosirov · **Time:** about 1:15 · 166 words

Existing work gives us strong foundations. SCORE2 estimates the ten-year risk of fatal and non-fatal events in Europeans aged 40 to 69 without diabetes, which is a different question from ours. Weng and colleagues compared machine-learning models with standard risk scores in 378,256 UK patients. Van Calster and colleagues show that calibration, meaning whether predicted risks match observed risks, matters as much as ranking. Lundberg and Lee describe how to explain a single prediction. The gap is a reproducible model built on public data that reports calibration, not only accuracy, and explains each estimate, including when an input is missing. That gives our three research questions. RQ1: how can validation and preprocessing turn clinical and lifestyle factors into reliable model inputs? RQ2: how well does the model discriminate and calibrate risk on held-out data? RQ3: how can explainable AI show the factors behind each estimate? Our general objective was to design, implement and evaluate a system that integrates patient data, estimates risk and explains its output.

> **Transition:** To answer these questions, we designed the following system. Jahongir will explain it.

### Slide 4. Methods: Approach & System Design

**Speaker:** Jahongir Islomov · **Time:** about 1:20 · 171 words

This is our system, read from left to right. The user enters a fictional case through a form or a guided interview. The React interface sends it to our FastAPI service, which checks units and ranges, checks eligibility (age 40 to 79 and no prior cardiovascular disease) and applies safety rules, for example for a very high blood pressure reading. Then a saved scikit-learn logistic regression pipeline returns the 10-year risk and the contribution of each factor. Underneath is a second path: local language models that run on our own machine through Ollama. Llama 3.2 turns a free-text interview answer into a suggested value, which the user must confirm. Qwen3 8B routes questions in the heart-health assistant to written, sourced guidance, and MedGemma 4B is a fallback if Qwen3 is not installed. Our key design choice: the language models never compute risk. Only the logistic model does, so every number on screen can be traced to the model's arithmetic, and emergency phrases are handled in code before any language model runs.

> **Transition:** Next: the data, the tools, and how we measured success.

### Slide 5. Methods: Data, Tools & Evaluation

**Speaker:** Jahongir Islomov · **Time:** about 1:10 · 152 words

Our data are NHANES 1999 to 2008 linked to the CDC 2019 mortality files. After the eligibility checks, 11,843 adults remained. The four earlier survey cycles, 8,902 people with 274 deaths, were used to develop the model with five-fold cross-validation. The 2007 to 2008 cycle, 2,941 people with 87 deaths, was held out as a temporal test. The model uses eight predictors: age, sex, systolic blood pressure, BMI, total and HDL cholesterol, smoking and diabetes. Missing values are imputed inside each training fold, never set to zero. We built it with Python, pandas and scikit-learn, a FastAPI and React web app, Ollama for the local language models, and pytest and Playwright for testing. We measured AUROC for ranking, AUPRC because deaths are rare, the Brier score for probability accuracy, and calibration slope and intercept. Our baseline was logistic regression, compared with a random forest and gradient boosting on exactly the same folds.

> **Transition:** Here is what the working prototype looks like. Abbosxoja will show it.

### Slide 6. Results: MVP Demonstration

**Speaker:** Abbosxoja Obidoxojayev · **Time:** about 1:20 · 175 words

Here is our working prototype. On the left is the guided interview: it asks one question at a time, and the user can also answer in their own words. On the right is the result for our fictional Example B, a 68-year-old male smoker with diabetes and a systolic pressure of 164: a 26.7 percent estimated chance of cardiovascular death within ten years. "Explain my risk" gives a plain-language summary, and the bars show which factors moved the estimate up compared with the reference profile; here age, smoking and systolic blood pressure. The patient summary separates what was entered, calculated, missing and imputed. The heart-health assistant can answer questions about the attached case, and emergency symptoms or a reading such as 195 over 125 trigger urgent guidance first. In the live demo we run Example A, which gives 0.3 percent, and Example B. Honest status: the prototype works end to end for fictional cases, with 99 automated tests and 100 of 100 scripted conversations passing. It is a research demo and is not clinically validated.

> **Transition:** But does the model work well? Jahongir will show the numbers.

### Slide 7. Results: Evaluation Findings

**Speaker:** Jahongir Islomov · **Time:** about 1:05 · 143 words

This chart shows calibration. People are grouped into ten groups by predicted risk. The x-axis is the predicted risk and the y-axis is the observed death rate, so dots close to the diagonal mean that predicted and real risk agree. The left panel is development, the right panel is the held-out 2007 to 2008 cycle. First headline number: on the held-out cycle the AUROC was 0.778, with a 95 percent interval of 0.738 to 0.819, almost the same as in development, 0.777. The model ranks a person who died above one who survived about 78 percent of the time. Second: the Brier score was 0.0281 and the calibration slope 0.926. In development, logistic regression had the lowest Brier score of the three models, 0.02841 against 0.02855 for the random forest and 0.02866 for gradient boosting, but those differences were within their uncertainty intervals.

> **Transition:** So what do these results mean for our research questions?

### Slide 8. Discussion: Meaning & Limitations

**Speaker:** Abbosxoja Obidoxojayev · **Time:** about 1:05 · 140 words

RQ1: yes. The validation and fold-fitted preprocessing pipeline produced usable inputs. 7,843 of 8,902 development records were complete, and imputing the rest instead of dropping them kept 54 deaths in the analysis. RQ2: partly. Discrimination and calibration held up in a later time period, but this is the same US survey, not an independent population. RQ3: partly. We built exact factor explanations, but we have not yet tested whether people understand them. Our main limitations: US data only, only 87 deaths in the test cycle, no survey weights, and the test cycle was already inspected for the baseline. Compared with related work: Weng and colleagues found machine learning beat an established risk score in a far larger UK cohort. In our much smaller data, the tree models did not beat logistic regression, so the transparent model was the better choice.

> **Transition:** To summarise what we contributed...

### Slide 9. Conclusion & Contributions

**Speaker:** Abbosxoja Obidoxojayev · **Time:** about 0:55 · 118 words

We contributed three things. First, a reproducible pipeline and a working prototype: from public NHANES records to a cohort of 11,843 people, a saved model, and a web app with a guided interview and an opt-in assistant. Second, our key finding: a simple logistic regression reached a held-out AUROC of 0.778 and a Brier score of 0.0281, and more complex models did not do better. Third, the answer to our questions: an interpretable model can give risk estimates whose explanations exactly match its arithmetic, but it needs external validation and user testing before any patient use. Going back to the problem we started with: inputs are now validated, probabilities are checked for calibration, and every estimate is explained.

> **Transition:** This is only the beginning. Axror will present our capstone plan.

### Slide 10. Capstone Proposal: Vision & Scope

**Speaker:** Axror Nosirov · **Time:** about 0:55 · 121 words

In Spring 2027 our capstone will take this prototype from a US research demo to an externally validated and user-tested system. Three things scale up. Data: an independent validation cohort, ideally from the population we want to serve, subject to ethics approval and data access. Users: a usability and comprehension study. Features: a SHAP comparison of our explanations, survey-weighted and sensitivity analyses, and clinician-reviewed advice wording. The new research contribution is evidence on two questions this project left open: does the model transfer to a new population, and do people understand its explanations? Our measurable targets: calibration slope and AUROC with 95 percent intervals on independent data, and a study with at least five participants measuring task completion, usability and comprehension.

> **Transition:** Here is how we plan to get there.

### Slide 11. Capstone Proposal: Spring 2027 Plan

**Speaker:** Axror Nosirov · **Time:** about 1:00 · 127 words

Phase one, in February: an approved validation protocol and the ethics and data-access request. Phase two, in March: the usability and comprehension study with fictional cases, plus clinician review of the assistant's urgent wording. Phase three, in April: the sensitivity analyses, survey weighting and the SHAP comparison. Phase four, in May: the external validation report and the final capstone paper and demo. Our biggest risk is that local data access is delayed; we will submit the request in the first week and keep a public-data analysis plan as a fallback. The second risk is recruiting participants; the study uses fictional cases, so we only need five users. We need supervision, a clinician adviser and access to an anonymised local dataset; our own laptops already run the models.

> **Transition:** Thank you. We are happy to take your questions.

### Slide 12. Questions & References

**Speaker:** Axror Nosirov · **Time:** Q&A · 40 words

Thank you for listening. These are the key references from our paper. The code is on GitHub at the QR code, and we can run the live demo now if you would like. We are happy to take your questions.

### Slide 13. Backup A: Full model comparison

**Speaker:** Jahongir Islomov · **Time:** backup, only if asked · 72 words

Use only if asked why we kept logistic regression. All three models used the same 8,902 people and folds. Logistic regression had the lowest Brier score and the calibration slope closest to 1, but the paired bootstrap intervals for every difference include zero, so we do not claim it is statistically better. Sigmoid recalibration moved slope and intercept towards ideal but slightly raised the Brier score, so we kept the original output.

### Slide 14. Backup B: Safety repairs

**Speaker:** Abbosxoja Obidoxojayev · **Time:** backup, only if asked · 80 words

Use only if asked about safety. Our QA audit found two blocking problems. Sudden vision loss got a routine blood pressure answer; now emergency phrases are caught in code before any language model, and the chat stops. A reading of 195 over 125 showed only routine prevention; now prompt-help guidance appears above the estimate, in chat and in print. Both were re-tested on the current build. The wording follows CDC and American Heart Association guidance and still needs clinician review.

### Slide 15. Backup C: Heart-health assistant

**Speaker:** Abbosxoja Obidoxojayev · **Time:** backup, only if asked · 76 words

Use only if asked how the assistant handles unclear input. Example B is attached with a saved systolic pressure of 164. The user says 157 and calls it a heart rate, then corrects it to blood pressure. The assistant names both 157 and the saved 164, asks for the bottom number, and after 94 asks whether both came from one reading. It explains only after the user says yes, and the saved assessment still shows 164.

---

## Part 4. Likely questions and short answers

**Q: Why not deep learning or a neural network?**  
A: We had only 274 development deaths. Even random forest and gradient boosting did not beat logistic regression, and a neural network would add complexity without enough events to support it. Logistic regression also gives exact explanations.

**Q: Is 0.778 AUROC good?**  
A: It means the model ranks a person who died above one who survived about 78% of the time on a later survey cycle. That is useful for a research baseline, but it is not proof of clinical value; we also report calibration and the Brier score.

**Q: Why does AUPRC look low (0.080)?**  
A: AUPRC depends on how rare the event is. Only 2.96% died in the test cycle, so a random model would score about 0.03.

**Q: Is the 2007–08 test truly unseen?**  
A: Not fully. We looked at it once for the fixed baseline. All later choices used development data only, and we say this openly. An independent cohort is the next step.

**Q: Can this be used in Uzbekistan or on real patients?**  
A: No, not yet. It is trained on US data and has not been validated in our population. It is a research demo for fictional cases. External validation is the core of our capstone.

**Q: What do the language models actually do?**  
A: They only help with words: Llama 3.2 suggests a value from a free-text answer, which the user confirms, and Qwen3 routes assistant questions to sourced guidance. Only the logistic model computes risk.

**Q: How do you handle missing values?**  
A: Imputation is fitted inside each training fold. In the app, imputed inputs are named in the input-quality panel and the summary, never shown as real measurements.

**Q: Why did you not use survey weights?**  
A: Our first goal was a prediction model, so estimates are unweighted. That is a stated limitation; weighted sensitivity analyses are planned for the capstone.

**Q: How do you know the app is safe?**  
A: We fixed the two blocking QA findings (emergency symptoms and very high readings), re-tested them, and passed 99 automated tests and 100 of 100 scripted conversations. These are engineering checks, not clinical evidence; wording still needs clinician review.

**Q: Did you use SHAP?**  
A: Not yet. For logistic regression the exact contributions come directly from the coefficients. A SHAP comparison is planned for the capstone.

---

## Before you present: check these

- Fill in the instructor's name and the presentation date on slide 1 (they are left as `[Name]` and `[Presentation Date]`).
- Start the app before the talk (see README) and keep a screen recording as backup for the live demo.
- The capstone title and Spring 2027 phases on slides 10–11 are our proposal; adjust them to what your supervisor agrees.
- Rehearse aloud with a timer: the main slides should land at about 12 minutes.
