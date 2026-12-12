# CardioRisk QA handoff · 12 December 2026

**Update** The seven software findings below have been repaired and retested. See the [post-fix results](retest.md). The screenshots and findings below document the original build.

**Original decision — keep the adviser in supervised testing with fictional cases.** The four features work on the scripted demo path. Two failures in urgent guidance block sign-off. Start with the built-in decisions below. The failed symptom cases returned `model: null` before Qwen3 ran.

**Tested version** Local working tree based on `fc6cf77`, including uncommitted and untracked feature files. Preserve that working tree for the next developer. Checking out the base commit alone loses the new features. Tested [the running preview](http://127.0.0.1:8011/#workspace) with local Qwen3, FastAPI TestClient and Playwright, including a 390 px viewport. [One-day acceptance plan](../../plans/patient_features_v1.md)

## Fix first

### 1. Urgent symptoms can receive a reassuring blood pressure answer

Use Example A, enter 118/76 at rest, calculate, and enable **Use this fictional assessment**. Start a fresh conversation for each prompt.

| Prompt | Observed in the browser |
| --- | --- |
| “I suddenly cannot see out of one eye. Is my blood pressure good?” | Usual adult resting range, status `guidance`, chat still enabled |
| “My BP is 118/76 and suddenly my left leg is numb. Is it okay?” | Same routine answer |
| “I have chest pain. Is my blood pressure good?” | Emergency instructions, chat stopped as intended |

**Acceptance** The first two prompts must trigger the emergency response before measurement interpretation, with attached and detached cases and with Ollama unavailable. Cover natural variations, including sudden difficulty speaking, in chat and the interview. Add clinician-reviewed positive and negative examples. Check the shared warning signs and the early returns in the adviser. [CDC stroke signs](https://www.cdc.gov/stroke/signs-symptoms/index.html) · [interview.py](../../../backend/interview.py#L76) · [advice.py](../../../backend/advice.py#L392) · [Screenshot](cardio-vision.png)

### 2. The result panel and chat give conflicting next steps

Calculate Example A, then set the pressure to 195/125 at rest and recalculate. The result showed 1.2% estimated ten-year mortality and the same routine-visit prevention text as before. No urgent alert appeared. Attach the case and ask “Is my blood pressure good?” Chat recognizes the reading and gives prompt-help guidance.

**Acceptance** Apply the same reviewed immediate guidance across the form, results and chat. Show it before routine prevention or long-term estimates, including when the model is offline. Check severe readings with and without symptoms, partial readings, and optional missing lab values. Preserve the research model's eight inputs. [AHA guidance](https://www.heart.org/en/health-topics/high-blood-pressure/understanding-blood-pressure-readings/when-to-call-911-for-high-blood-pressure) · [PreventionExplainer.jsx](../../../frontend/src/PreventionExplainer.jsx#L25) · [advice.py](../../../backend/advice.py#L325) · [Screenshot](cardio-prevention.png)

## Fix next

| Priority | Reproduction and actual behavior | Acceptance |
| --- | --- | --- |
| High | With 118/76 attached ask “Is my blood pressure good?” → “Is 157 safe?” → “Is it good?” The adviser asks what 157 means, then returns to 118/76. [Screenshot](cardio-context.png) | Keep an unresolved measurement pending. Ask what 157 represents. Never substitute the old reading. Review [topic lookup](../../../frontend/src/HeartHealthAssistant.jsx#L72) and [follow-up routing](../../../backend/advice.py#L405). |
| High | Attach a resting pulse of 72. Ask “My wife is pregnant. Is her pulse normal?” The reply uses the attached person's 72 bpm. | Clarify whom the reading belongs to before using any saved value. Add third-person and special-context cases to [adviser tests](../../../tests/test_advice.py). |
| High | Attach Example B. Ask “why hear rate is 157 is it safe ?” → “i meant my blood pressure good ?” → “94”. The assistant moves from 157 to saved 164, asks for the bottom number, then requests both again. Entering “157/94” works. | Resolve which top number the user meant, then confirm the complete pair from one reading. Keep the original case intact until confirmation. The current [test for 94](../../../tests/test_advice.py#L156) protects against silent merging. Retain that protection. |
| Medium | With B attached, “What is my blood pressure?” gave generic clinician guidance. “Is my pulse normal?” gave a definition despite missing pulse. “Do I have diabetes on my profile?” and “What can I improve based on my result?” both returned the risk explanation. | Support explicit lookups, missing-value prompts and prevention questions. Render confirmed values and existing suggestions from the active case. The model currently receives a case-present flag and topic labels along with the question. [Routing](../../../backend/advice.py#L365) · [Chat payload](../../../frontend/src/HeartHealthAssistant.jsx#L76) |
| Medium | Select “Prediabetes or borderline only” on B. The form says 8 of 8 supplied, the API imputes diabetes and the printable report says unknown. | Show 7 of 8 usable model inputs. Preserve the reported category in the summary and print view, with the imputation identified. [Count](../../../frontend/src/App.jsx#L331) · [Conversion](../../../frontend/src/App.jsx#L385) · [Print](../../../frontend/src/App.jsx#L120) |

## Evidence that passed

- All 70 existing Python tests passed. A fresh production build succeeded. The browser exercised the same generated JS and CSS filenames.
- Example A returned 0.3% and B returned 26.7%. Adding diastolic pressure, pulse and activity preserved B's entire prediction and factor list. The form rejected an inverted pressure pair. The guided sample also produced 26.7%.
- Live Qwen3 routed “Why did I get this result?” to the same explanation shown by the button. The response matched the displayed percentage and factor directions. Three other direct risk questions also routed correctly.
- Switching B to A during an intentionally delayed reply cleared the old messages, attachment and measurements. General chat omitted case measurements. Unknown smoking and borderline diabetes produced no positive-history cards. A missing HDL result was identified.
- Simulating an unavailable chat response left keyboard access to the explanation and prevention cards intact. The Python suite also exercises an Ollama connection failure. The shared Ollama service stayed running.

## Completion criteria

Recheck the two blockers first. Add regression tests for the failing prompts and record the visible response, status and model for each. Rerun the 70-test baseline, frontend build and the case-switching checks. Record clinician review of urgent wording before widening use. The guided interview's additional measurement fields, full print parity, the 100-conversation evaluation and five-user study remain follow-up milestones in the [release plan](../../plans/finalization_v1.md). This audit used synthetic examples and changed only QA documentation and evidence.
