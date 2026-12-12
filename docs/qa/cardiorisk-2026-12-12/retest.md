# Handoff fixes and retest

**12 December 2026 · Local synthetic-case demo**  
The seven failures in the original audit were reproduced and exercised after the repairs. The running preview uses the updated frontend, FastAPI service and local Qwen3.

| Original failure | Verified behavior |
| --- | --- |
| Sudden vision loss or one-sided numbness received routine advice | Chat displays emergency instructions and stops accepting replies. The interview also stops. Automated checks cover attached and detached cases, unavailable model, speech difficulty, mixed symptoms and negative controls. |
| 195/125 produced routine prevention advice | A shared pressure policy displays the immediate instructions on entry, above the estimate, in chat and in print. Routine prevention is suppressed for this case. Single-component severe readings also trigger guidance. |
| “Is 157 safe?” reverted to the saved 118/76 | The follow-up asks what 157 measures. It carries the unresolved value into the next turn. |
| A spouse inherited the attached pulse | The adviser asks whose readings to use. The next vague reply continues that clarification. |
| Correcting pulse to blood pressure lost 157 | The adviser identifies the reported 157 and the saved 164. After the user supplies 94, it asks for confirmation. A yes explains 157/94 and a different full pair supersedes the proposal. The profile stays editable in the assessment. |
| Saved-value and prevention questions received unrelated answers | The adviser retrieves reported blood pressure and diabetes history, requests a missing pulse and displays the case's prevention cards. Risk explanations still use the calculated model output. |
| Borderline diabetes counted as a supplied binary predictor | The form shows 7 of 8 when the other predictors are complete. Summary and print preserve the reported category and identify the imputed model input. |

The guided review also accepts diastolic pressure, pulse and activity. Both entry paths and print now use the submitted measurements. The research model continues to use eight predictors.

## Verification

- Python suite passed all 99 tests, including 29 handoff regression cases. The frontend production build succeeded.
- Live Playwright checks passed all seven reproductions, case switching during a delayed reply, mobile layout at 390 px, guided measurements, answer agreement and keyboard access to the explanation during simulated chat unavailability.
- The live advice API passed 100 scripted fictional conversation runs in ten groups. The checks compare the response type and specified content for each turn. Cases within a group deliberately vary wording or readings. These are engineering regression results. Human usability, clinical accuracy and broader generalization remain to be evaluated.

Run from the repository root with the preview listening on port 8011:

```sh
python -m pytest -q
python docs/qa/cardiorisk-2026-12-12/check_conversations.py
```

For the browser check, open the preview with Playwright CLI and execute the [retest script](retest.js) using its run-code command. The clinical references used for the urgent paths are the [CDC stroke signs](https://www.cdc.gov/stroke/signs-symptoms/index.html) and the [AHA guidance on severe blood pressure](https://www.heart.org/en/health-topics/high-blood-pressure/understanding-blood-pressure-readings/when-to-call-911-for-high-blood-pressure). Clinician review of the wording, the five-user study and independent validation remain open before patient use.
