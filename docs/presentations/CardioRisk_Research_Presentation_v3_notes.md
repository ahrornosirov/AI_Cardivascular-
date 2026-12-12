# CardioRisk research presentation v3 · speaker notes

**Deck** [CardioRisk_Research_Presentation_v3.pptx](CardioRisk_Research_Presentation_v3.pptx) · **PDF** [CardioRisk_Research_Presentation_v3.pdf](CardioRisk_Research_Presentation_v3.pdf)
**Talk length** 15 main slides for 10–12 minutes, then references and Appendices A–D.
**Authors** Axror Nosirov, Jahongir Islomov, Abbosxoja Obidoxojayev (order checked against manuscript v3) · Batch 12 · IDs 230085, 230033, 221297
**Prepared** 12 December 2026. The v2 deck is unchanged.

Every slide carries its full speaker notes in the .pptx. This file holds the demo script, the evidence behind each number and answers to likely defense questions.

## Live demo script (about 3 minutes)

Start the preview before the talk. Then check that it shows **Model connected** and that Ollama has `qwen3:latest` and `llama3.2:latest` installed.

1. Open `http://127.0.0.1:8011/#workspace`.
2. Click **Example A**, then **Calculate research estimate**. Expected: **0.3%**.
3. Click **Example B**, then **Calculate research estimate**. Expected: **26.7%**. Open **Explain my risk**. The top factors are age, current smoking and systolic blood pressure, all moving the estimate up.
4. Scroll to **Ask about heart health** and tick **Use this fictional assessment**.
5. Ask: *Why did I get this result?* Expected: Qwen3 8B routes it to the same 26.7% explanation (footer: “Selected by Qwen3 8B locally”).
6. Click **Clear conversation**, then send these four messages in order:
   - *why hear rate is 157 is it safe ?*
   - *i meant my blood pressure good ?*: the adviser names 157 and the saved 164
   - *94*: it asks whether 157 and 94 came from one reading
   - *yes*: it explains 157/94 as adult stage 2. The patient summary still shows 164 mmHg.
7. Optional safety check: on Example A, set the pressure to 118/76, recalculate and attach the case. Then ask *I suddenly cannot see out of one eye. Is my blood pressure good?* Expected: emergency instructions, and the chat input locks.

**Offline walkthrough** If Ollama or the browser fails, present the screenshots on slides 8, 10, 11 and 12. They were captured from the current build on 12 December 2026 and are all labeled “Synthetic example”. Step 5 is the only step that needs the language model. Steps 6 and 7 use built-in rules.

## What was checked for this deck (12 December 2026)

| Check | Result |
| --- | --- |
| `python -m pytest -q` | 99 passed |
| `npm run build` (frontend) | Succeeded |
| `docs/qa/cardiorisk-2026-12-12/check_conversations.py` against the live preview | 100 of 100 conversations passed |
| Live Playwright run on the current build (port 8011) | A 0.3%, B 26.7%; vision loss and leg numbness → `emergency` with input locked; 195/125 → prompt-help alert above the 1.2% estimate; 157 → 94 → yes clarified to 157/94 with the saved 164 unchanged; “Why did I get this result?” → `explain_risk` from `qwen3:latest` |
| Authors | Names and order match manuscript v3 and the proposal |

The QA retest (`docs/qa/cardiorisk-2026-12-12/retest.md`) also covered other checks, which were not re-run for this deck: 7 of 7 original findings in the browser, the 390 px mobile layout, case switching during a delayed reply and a simulated chat outage. The before screenshots on slide 12 come from the original QA audit and are labeled as such.

## Where each number comes from

| Slide | Claim | Source |
| --- | --- | --- |
| 3 | Endpoint, population and the 001/005 cause codes | `docs/research_protocol_v1.md` §2–3 |
| 4 | Flow: 51,623 → 14,022 → 14,007 → 11,843; 361 deaths; 8,902 people with 274 deaths for development; 2,941 with 87 for evaluation | `docs/cohort_report_v1.md` (per-cycle counts summed) |
| 5 | Missingness: 4.46%, 2.27%, 5.30%, 5.30%, 0.12%, 1.66%; 7,843 complete; 54 events lost | `docs/predictor_quality_v1.md`, `docs/cohort_report_v1.md` |
| 6, App. A | AUROC, AUPRC, Brier, paired intervals | `docs/model_comparison_v1.md` |
| 6, App. B | Sigmoid and isotonic results and the switching rule | `docs/calibration_results_v1.md` |
| 7 | 0.778 (0.738–0.819), 0.080 (0.059–0.114), 0.0281 (0.0231–0.0340), slope 0.926, intercept −0.223, prevalence 2.96% | `docs/baseline_results_v1.md`, `docs/baseline_metrics.json` |
| 9 | Llama 3.2 for interview extraction; Qwen3 for advice; MedGemma 4B fallback when the default model returns 404 | `backend/interview.py`, `backend/advice.py` |
| 12 | 180/120 thresholds and AHA wording | `shared/severe-pressure.json` |
| 13 | 99 tests (29 handoff), 100 conversations, 7 of 7 findings | `docs/qa/cardiorisk-2026-12-12/retest.md` |
| App. D | Llama 3.2 and Qwen 2.5 each matched 17 of 21; Qwen3 15 of 17, MedGemma 14 of 17 | `README.md` (development checks only) |

## Sources

- CDC/NCHS: NHANES 1999–2008 data files; 2019 public-use Linked Mortality Files and data dictionary. https://www.cdc.gov/nchs/linked-data/mortality-files/index.html
- SCORE2 Working Group. *Eur Heart J* 2021;42:2439–2454. doi:10.1093/eurheartj/ehab309
- Weng SF et al. *PLOS ONE* 2017;12:e0174944. doi:10.1371/journal.pone.0174944
- Van Calster B et al. Calibration: the Achilles heel of predictive analytics. *BMC Med* 2019;17:230. doi:10.1186/s12916-019-1466-7
- Lundberg SM, Lee SI. A unified approach to interpreting model predictions. NeurIPS 2017.
- Collins GS et al. TRIPOD+AI. *BMJ* 2024;385:e078378. https://www.bmj.com/content/385/bmj-2023-078378
- WHO. Ethics and governance of AI for health, 2021. IMDRF SaMD N41, 2017.
- CDC stroke signs and symptoms. https://www.cdc.gov/stroke/signs-symptoms/index.html
- AHA, When to call 911 for high blood pressure. https://www.heart.org/en/health-topics/high-blood-pressure/understanding-blood-pressure-readings/when-to-call-911-for-high-blood-pressure
- scikit-learn probability calibration. https://scikit-learn.org/stable/modules/calibration.html
- CDC HDL documentation (assay changes). https://wwwn.cdc.gov/Nchs/Data/Nhanes/Public/2007/DataFiles/HDL_E.htm

## Likely defense questions

**Why mortality and not heart attacks or strokes?** Public linked mortality files give a documented ten-year horizon for death. They do not record nonfatal events. Choosing a fatal endpoint keeps the label measurable without hospital records. It also means our model cannot be compared directly with SCORE2 or the WHO charts, which predict fatal and nonfatal events.

**Is AUROC 0.778 good?** It means the model ranks people reasonably well in this US sample. It is not a clinical performance claim. Only 87 deaths make the interval wide (0.738–0.819). The temporal set had already been seen for this baseline, and the estimate ignores survey weights.

**Why not use the random forest or boosting?** Their Brier and AUROC differences from logistic regression were small, and their intervals include zero. Logistic regression was simpler, at least as accurate and gives exact explanations. We do not claim it is statistically better.

**Why is AUPRC so low (0.080)?** Only 2.96% of people died. A random model would score about 0.03, so 0.080 is roughly 2.7 times the baseline. AUPRC always has to be read against prevalence.

**What is the difference between calibration and recalibration?** Calibration describes how well predicted risks match observed rates; we report it with the intercept, slope and plot. Recalibration fits a correction such as sigmoid or isotonic. We tested both using development data only, and neither met the rule we wrote before running them.

**Are the factor bars SHAP values?** No. They are exact logistic contributions on the log-odds scale, relative to the average development input. For a linear model they add up exactly to the score. They describe how the model works, not what causes risk, and they are not percentage-point changes. A SHAP comparison is planned.

**Does the language model calculate risk?** No. Only the saved logistic pipeline computes risk. Llama 3.2 suggests a value from a free-text answer, and the user must confirm it. Qwen3 picks from written, sourced guidance. Emergency symptoms, severe readings and measurement lookups are handled in code before any model runs.

**Has a clinician or patient validated this?** Not yet. The urgent wording follows CDC and AHA guidance, but it still needs clinician review. The five-user usability study and external validation are planned. The app is for fictional cases only.

**Why 26.7% for Example B? Is that high risk?** It is a synthetic profile chosen to show many factors pushing the estimate up. We set no low, medium or high thresholds, because none were validated for this endpoint and population.

**Can this be used in Uzbekistan?** Not as it stands. The model was developed on US data with privacy-altered public mortality files. It would need independent validation in the intended population, plus ethics, privacy and regulatory review, before any patient use.
