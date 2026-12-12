# Claude prompt for the CardioRisk research presentation

Rebuild our university project presentation as an editable PowerPoint. Work directly in this project folder.

```text
/Users/ahrornosirov/Desktop/untitled folder/cardio-risk-ai
```

The approved title is **AI-Based Cardiovascular Risk Assessment System Using Explainable Machine Learning**. Use **An explainable research prototype for 10-year cardiovascular mortality** as the subtitle. Keep the verified author names from the existing deck in their original order. The current deck lists Axror Nosirov, Jahongir Islomov, and Abbosxoja Obidoxojayev. Verify them against the manuscript before export. Use clear English for a university defense audience with mixed technical backgrounds. Target 15 main slides for a 10–12 minute talk, followed by references and a short appendix. A one-slide adjustment is fine if it improves pacing.

Create the actual deck with charts, screenshots, and speaker notes. Save a new version and preserve the source deck. Use the repository evidence to align the research story with the latest working demo.

## Read these files first

| Source in the repository | What to use it for |
| --- | --- |
| `docs/presentations/CardioRisk_Research_Presentation_v2.pptx` | Existing title, authors, narrative, and visual reference |
| `docs/manuscripts/CardioRisk_Cumulative_IMRAD_v3.docx` and `.pdf` | Research background, problem/question/objective mapping, related work, terminology, and references |
| `docs/research_protocol_v1.md`, `docs/cohort_report_v1.md`, `docs/data_dictionary_v1.md`, and `docs/predictor_quality_v1.md` | Population, endpoint, cohort flow, predictors, and limitations |
| `docs/baseline_results_v1.md`, `docs/model_comparison_v1.md`, and `docs/calibration_results_v1.md` | Results, intervals, model selection, and calibration |
| `docs/figures/baseline_calibration.png` and `docs/figures/calibration_comparison.png` | Existing plotted evidence |
| `README.md`, `frontend/src/`, `backend/`, and `shared/severe-pressure.json` | Current implementation and model boundaries |
| `docs/qa/cardiorisk-2026-12-12/README.md` and `retest.md` in that folder | Original issues, repairs, verified tests, and remaining validation |
| `docs/plans/finalization_v1.md` | Usability study, research tasks, and future clinical validation |

Use the specific experiment report for each metric and the current source code and retest for feature status. The old deck and original QA screenshots are historical. Resolve any discrepancy before putting a claim on a slide. Include short source labels on results and guidance slides and full references or repository paths in the notes and reference slides.

## Build the story in this order

1. **Title.** Include the approved title, subtitle, verified authors, and presentation date. Use “CardioRisk Research Lab” as the app identity where it helps.
2. **Research problem and contribution.** Summarize the three approved research questions and objectives around input quality, prediction performance, and understandability. Show the deliverables we have and leave user comprehension as an open evaluation question.
3. **Target, population, and data.** The outcome is death from diseases of the heart or cerebrovascular disease within 120 months after the baseline examination. Use US NHANES 1999–2008 linked to the CDC 2019 public-use Linked Mortality Files. Describe the examined adults aged 40–79 with a known ten-year outcome and confirmed absence of the specified prior cardiovascular conditions. Keep the phrase “10-year cardiovascular mortality risk” consistent.
4. **Cohort and temporal evaluation.** Show the cohort flow and distinguish 1999–2006 development, with 8,902 participants and 274 events, from 2007–2008 temporal evaluation, with 2,941 participants and 87 events. Show the total of 11,843 participants and 361 events if useful. Explain five-fold stratified development evaluation and preprocessing fitted within folds.
5. **Eight predictors and data quality.** List age, NHANES recorded category, systolic blood pressure, BMI, total cholesterol, HDL cholesterol, current smoking, and self-reported diabetes. Cover missingness, fold-fitted imputation, scaling, and encoding. Show that diastolic pressure, pulse, and measurement conditions support the interface and adviser. Height and weight calculate BMI.
6. **Model selection and calibration.** Compare logistic regression, random forest, and histogram gradient boosting using development-only results. Show AUROC, AUPRC, and Brier score in a compact table. Explain why the project kept the original logistic model, including its interpretability and the prespecified recalibration result. Put the nested sigmoid and isotonic details in the appendix if space is tight. Avoid claims of statistical superiority.
7. **Temporal results.** Give AUROC 0.778 (95% interval 0.738–0.819), AUPRC 0.080 (0.059–0.114), Brier score 0.0281 (0.0231–0.0340), and event prevalence 2.96%. Add calibration slope 0.926 and intercept −0.223 if space permits. Include a legible calibration figure and explain what it shows. Label the intervals as fixed-prediction person bootstraps and note the survey-design and model-fitting limitations in the notes.
8. **How an estimate is explained.** Show the factor chart and **Explain my risk** using a verified fictional case. Describe contributions to log-odds relative to the development reference, with direction and missing-input information. Explain how this differs from changes in predicted probability and causal effects in the speaker notes. Credit the implemented coefficient-based explanation method. List SHAP as future work only if the source supports it.
9. **System architecture.** Draw a simple React/Vite → FastAPI → saved scikit-learn logistic pipeline diagram. Show the local Ollama branch separately. The logistic model computes risk and factor contributions. Llama 3.2 supports guided free-text extraction with user confirmation. Qwen3 8B routes advice requests, with MedGemma 4B as a fallback when the default model is unavailable under the code’s fallback conditions. The app uses built-in decision rules, validated case context, and sourced guidance. Give the two model roles distinct labels.
10. **Assessment workflow and upgrades.** Show manual form, guided interview, eligibility and validation, measurement entry, patient summary, model estimate, prevention cards, and printable report. Explain how the summary distinguishes entered, calculated, missing, and imputed values. Show that the case remains local and chat attachment is an explicit user choice.
11. **Heart health assistant demo.** Show a concise, newly captured exchange with the fictional **Example B**. Attach the case and ask about the estimate or a stored measurement. Use a second example if space allows. When a user changes “157” from pulse to blood pressure and supplies “94,” the adviser clarifies whether 157/94 came from one reading and leaves the assessment intact. Example A and B displayed 0.3% and 26.7% in the recorded checks. Reproduce the values on the current build before showing them, label them synthetic, and avoid interpreting them as clinical risk categories.
12. **Safety and release hardening.** Show a compact before/after for two original QA failures. The audited sudden-vision-loss and one-sided-numbness examples now reach emergency guidance. Very high blood pressure now receives consistent guidance across entry, results, attached chat, and print. Summarize the other repairs together. Cover stale measurement context, whose reading is being discussed, confirmation before pairing numbers, recorded-value and prevention lookups, and corrected borderline-diabetes reporting. Use health-authority references from the retest for the safety flow.
13. **What was verified.** Report 99 automated tests, including 29 handoff regressions, 100 scripted fictional conversations, and live browser reproduction of all seven original findings, using the reported date and scope. Mention build, mobile, case switching, and simulated chat outage checks where relevant. Describe these as engineering checks. Clinical accuracy and human usability require separate studies. If you rerun a check, report its actual outcome and keep historical evidence clearly dated.
14. **Limitations and next work.** Cover US data and lack of independent validation in the intended population, 87 temporal events, unweighted estimates, public mortality-file substitutions, HDL assay changes, and remaining subgroup and missingness sensitivity analyses. Include the planned five-user usability study, clinical review of adviser wording, and external validation before patient use. The current application is an academic research demo for fictional cases.
15. **Conclusion and Q&A.** Recap the reproducible cohort, transparent prediction and explanation, updated web workflow, and verified software fixes in three concise points. State the most important open validation step.

Add an appendix with the full model comparison and calibration tables, detailed cohort exclusions, a short demo or reproducibility checklist, and references. Put detailed methodology and extra model-benchmark numbers in the appendix only if they help explain a decision. Label small interview and advice-routing benchmarks as development checks if included.

## Visual design and presentation notes

- Use a clean 16:9 academic deck with a consistent grid, high contrast, readable labels, and a restrained palette drawn from the current app. Give each slide one takeaway and use the notes for supporting detail.
- Build cohort, pipeline, and comparison graphics with editable text and shapes. Preserve the existing calibration plot, or faithfully redraw it from the repository data. Use honest scales and source captions.
- Capture fresh screenshots from the running preview if available at `http://127.0.0.1:8011/#workspace`. Crop to the feature being explained. Label all screenshots “Synthetic example.” Use historical QA images only as clearly labeled before examples. If a fresh screenshot cannot be obtained, use a labeled workflow diagram or screenshot placeholder. Do not stage fictional screenshots as captured evidence.
- Give each main slide natural speaker notes of roughly 40–70 words, with transitions and enough detail for a defense. Include a short demo script with the exact sample, navigation, and question. Provide an offline walkthrough using verified screenshot evidence where available.
- Preserve the approved endpoint and all metric denominators. Use the calibration records to explain the difference between evaluating calibration and applying a recalibration method. Do not invent results, citations, clinical endorsements, user study outcomes, or university details.

## Deliverables and final check

Save these files in `docs/presentations/`.

- `CardioRisk_Research_Presentation_v3.pptx` with editable slides and speaker notes
- `CardioRisk_Research_Presentation_v3.pdf` as the shareable export
- `CardioRisk_Research_Presentation_v3_notes.md` with the short demo script, source list, and talking points for likely defense questions

Render the slides and inspect all pages for clipping, contrast, legibility, overflow, and missing glyphs. Cross-check every number, the author spellings, the distinction between the prediction model and the adviser, and which features and studies are complete. Keep the original v2 files intact. Finish by giving me the file paths and a short summary of what changed and which screenshots or checks you were able to verify.

