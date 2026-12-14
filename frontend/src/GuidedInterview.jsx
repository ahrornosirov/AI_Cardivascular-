import { AdditionalMeasurements } from './ProfileFields';
import PressureAlert from './PressureAlert';
import { useEffect, useRef, useState } from 'react';
import { calculateBmi } from './assessment';
import FreeTextAnswer from './FreeTextAnswer';

const yesNo = [['yes', 'Yes'], ['no', 'No'], ['', 'I don’t know']];
const questions = [
  {
    field: 'age_years', label: 'Age', title: 'How old is the fictional patient?', unit: 'years',
    hint: 'The research model covers ages 40–79.',
  },
  {
    field: 'prior_cvd', label: 'Prior cardiovascular disease',
    title: 'Has a clinician ever told the patient they had any of these conditions?',
    hint: 'Congestive heart failure, coronary heart disease, angina, heart attack, or stroke.',
    options: yesNo,
  },
  {
    field: 'recorded_category', label: 'NHANES recorded category',
    title: 'Which category is recorded for this profile?',
    hint: 'The NHANES data used by the model contains these two categories.',
    options: [['male', 'Male'], ['female', 'Female'], ['', 'I don’t know']],
  },
  {
    field: 'systolic_bp_mmhg', label: 'Systolic blood pressure',
    title: 'What was the top number on the blood pressure reading?', unit: 'mmHg',
    hint: 'For a reading of 128 over 82, enter 128.',
  },
  { field: 'height_cm', label: 'Height', title: 'How tall is the patient?', unit: 'cm' },
  { field: 'weight_kg', label: 'Weight', title: 'How much does the patient weigh?', unit: 'kg' },
  {
    field: 'total_cholesterol_mg_dl', label: 'Total cholesterol',
    title: 'What was the total cholesterol result?', cholesterol: true,
    hint: 'Select the unit shown on the fictional lab report.',
  },
  {
    field: 'hdl_cholesterol_mg_dl', label: 'HDL cholesterol',
    title: 'What was the HDL cholesterol result?', cholesterol: true,
    hint: 'Select the unit shown on the fictional lab report.',
  },
  {
    field: 'current_smoker', label: 'Current smoking',
    title: 'Has the patient smoked at least 100 cigarettes in their lifetime and do they currently smoke?',
    hint: 'Choose Yes if both apply. Current smoking includes smoking on some days.',
    options: yesNo,
  },
  {
    field: 'diabetes', label: 'Self-reported diabetes',
    title: 'Has a clinician ever told the patient they had diabetes?',
    hint: 'Exclude diabetes reported only during pregnancy.',
    options: [yesNo[0], yesNo[1], ['borderline', 'Prediabetes or borderline only'], yesNo[2]],
  },
];

function eligibilityMessage(field, value) {
  if (field === 'age_years' && (!value || Number(value) < 40 || Number(value) > 79)) {
    return 'An age between 40 and 79 is required for this research estimate.';
  }
  if (field === 'prior_cvd' && value !== 'no') {
    return value === 'yes'
      ? 'The model was developed for people without prior cardiovascular disease.'
      : 'The estimate requires a definite answer about the five listed conditions.';
  }
  if (field === 'recorded_category' && !value) {
    return 'The estimate requires a recorded category from the source data.';
  }
  return '';
}

function Question({ question, answer, onAnswer, onBack, editing }) {
  const [value, setValue] = useState(answer?.value ?? '');
  const [unit, setUnit] = useState(answer?.unit ?? '');
  const [error, setError] = useState('');

  function submit(event) {
    event.preventDefault();
    const number = unit === 'mmol/L' ? cholesterolInMgDl(value) : Number(value);
    if (!Number.isFinite(number) || number < 0 || (number === 0 && question.field !== 'age_years')) {
      setError(question.field === 'age_years' ? 'Enter a valid age in whole years.' : 'Enter a number greater than zero.');
      return;
    }
    onAnswer(value, unit);
  }

  return (
    <form className="interview-question" onSubmit={submit}>
      {question.hint && <p className="interview-hint" id="interview-hint">{question.hint}</p>}
      {question.options ? (
        <div className="interview-options" role="group" aria-labelledby="interview-step-title">
          {question.options.map(([option, label]) => (
            <button key={option} type="button" aria-pressed={answer?.value === option} onClick={() => onAnswer(option)}>
              {label}
            </button>
          ))}
        </div>
      ) : (
        <>
          <div className={question.cholesterol ? 'fields two' : 'fields'}>
            <label className="field">
              <span className="field-label">{question.label}</span>
              <span className="input-wrap">
                <input
                  type="number" min="0" required value={value}
                  step={question.field === 'age_years' ? '1' : 'any'}
                  inputMode={question.field === 'age_years' ? 'numeric' : 'decimal'}
                  aria-describedby={question.hint ? 'interview-hint' : undefined}
                  onChange={(event) => { setValue(event.target.value); setError(''); }}
                />
                {question.unit && <span className="unit">{question.unit}</span>}
              </span>
            </label>
            {question.cholesterol && (
              <label className="field">
                <span className="field-label">Lab unit</span>
                <select required value={unit} onChange={(event) => setUnit(event.target.value)}>
                  <option value="">Select a unit</option>
                  <option value="mg/dL">mg/dL</option>
                  <option value="mmol/L">mmol/L</option>
                </select>
              </label>
            )}
          </div>
          {error && <p className="error-box" role="alert">{error}</p>}
          <button className="calculate" type="submit">
            {editing ? 'Save answer' : 'Continue'} <span aria-hidden="true">→</span>
          </button>
          <button className="interview-link" type="button" onClick={() => onAnswer('')}>I don’t know</button>
        </>
      )}
      {onBack && <button className="interview-link" type="button" onClick={onBack}>{editing ? 'Cancel edit' : 'Back'}</button>}
    </form>
  );
}

function answerLabel(question, answer) {
  if (!answer?.value) return 'Unknown';
  const option = question.options?.find(([value]) => value === answer.value);
  if (option) return option[1];
  return [answer.value, answer.unit || question.unit].filter(Boolean).join(' ');
}

function cholesterolInMgDl(value) {
  // NHANES uses this factor for both total and HDL cholesterol.
  const converted = Number(value) / 0.02586;
  return Number(converted.toPrecision(12));
}

function profileFromAnswers(answers) {
  return Object.fromEntries(questions.map(({ field }) => {
    const { value, unit } = answers[field];
    return [field, unit === 'mmol/L' ? String(cholesterolInMgDl(value)) : value];
  }));
}

export default function GuidedInterview({ examples, onCalculate, onClear, loading, error, hasResult }) {
  const [measurements, setMeasurements] = useState({});
  const [answers, setAnswers] = useState({});
  const [index, setIndex] = useState(0);
  const [editing, setEditing] = useState(false);
  const [blocked, setBlocked] = useState('');
  const [urgent, setUrgent] = useState(false);
  const heading = useRef(null);
  const review = index === questions.length;
  const question = questions[index];

  useEffect(() => {
    heading.current?.focus();
  }, [index, blocked, urgent]);

  function restart() {
    onClear();
    setMeasurements({});
    setAnswers({});
    setIndex(0);
    setEditing(false);
    setBlocked('');
    setUrgent(false);
  }

  function loadExample(key) {
    onClear();
    setMeasurements({});
    setAnswers(Object.fromEntries(questions.map(({ field, cholesterol }) => [
      field, { value: field === 'prior_cvd' ? 'no' : examples[key][field], unit: cholesterol ? 'mg/dL' : '' },
    ])));
    setEditing(false);
    setIndex(questions.length);
    heading.current?.focus();
  }

  function saveAnswer(value, unit) {
    setAnswers({ ...answers, [question.field]: { value, unit } });
    const reason = eligibilityMessage(question.field, value);
    if (reason) {
      setBlocked(reason);
      return;
    }
    setIndex(editing ? questions.length : index + 1);
    setEditing(false);
  }

  function editAnswer(step) {
    onClear();
    setEditing(true);
    setIndex(step);
  }

  function back() {
    setIndex(editing ? questions.length : index - 1);
    setEditing(false);
  }

  function stopForSymptoms() {
    onClear();
    setUrgent(true);
  }

  const canGoBack = editing
    ? !eligibilityMessage(question.field, answers[question.field]?.value)
    : index > 0;
  const profile = review ? { ...profileFromAnswers(answers), ...measurements } : null;
  const bmi = profile ? calculateBmi(profile) : null;
  const invalidBmi = profile?.height_cm && profile.weight_kg && bmi === null;
  const inconsistentLipids = profile?.total_cholesterol_mg_dl && profile.hdl_cholesterol_mg_dl
    && Number(profile.hdl_cholesterol_mg_dl) > Number(profile.total_cholesterol_mg_dl);

  return (
    <section className="panel form-panel" aria-labelledby="interview-title">
      <div className="panel-header"><h3 id="interview-title">Guided interview</h3></div>
      <div className="interview-body">
        {!urgent && <PressureAlert profile={{ ...measurements, systolic_bp_mmhg: answers.systolic_bp_mmhg?.value }} />}
        {!urgent && (
          <button className="interview-emergency" type="button" onClick={stopForSymptoms}>
            Report possible emergency symptoms
          </button>
        )}
        {urgent ? (
          <>
            <h4 className="interview-heading" ref={heading} tabIndex="-1">Interview stopped</h4>
            <p className="error-box" role="alert">
              If someone may be having a heart attack or stroke, call local emergency services immediately.
            </p>
            <p className="interview-hint"><a href="https://www.heart.org/en/about-us/heart-attack-and-stroke-symptoms" target="_blank" rel="noreferrer">American Heart Association warning signs</a></p>
            <button className="interview-link" type="button" onClick={restart}>Start a new fictional case</button>
          </>
        ) : blocked ? (
          <>
            <h4 className="interview-heading" ref={heading} tabIndex="-1">Heart health resources</h4>
            <p className="interview-hint">{blocked}</p>
            <p className="interview-hint"><a href="https://www.cdc.gov/heart-disease/prevention/" target="_blank" rel="noreferrer">CDC guidance on heart disease prevention</a></p>
            <button className="interview-link" type="button" onClick={() => setBlocked('')}>Edit this answer</button>
            <button className="interview-link" type="button" onClick={restart}>Start over</button>
          </>
        ) : review ? (
          <>
            <h4 className="interview-heading" ref={heading} tabIndex="-1">Review your answers</h4>
            <dl className="interview-review">
              {questions.map((item, step) => (
                <div key={item.field}>
                  <dt>{item.label}</dt>
                  <dd>{answerLabel(item, answers[item.field])}</dd>
                  <dd><button type="button" onClick={() => editAnswer(step)} aria-label={`Edit ${item.label}`}>Edit</button></dd>
                </div>
              ))}
              <div><dt>Calculated BMI</dt><dd>{bmi === null ? 'Missing' : `${bmi.toFixed(1)} kg/m²`}</dd></div>
            </dl>
            <div className="fields two">
              <AdditionalMeasurements profile={profile} onChange={(field, value) => {
                onClear();
                setMeasurements(current => ({ ...current, [field]: value }));
              }} />
            </div>
            {inconsistentLipids && <p className="error-box" role="alert">HDL cholesterol cannot exceed total cholesterol. Check both values and their units.</p>}
            {invalidBmi && <p className="error-box" role="alert">Check the height in centimetres and weight in kilograms.</p>}
            {error && <p className="error-box" role="alert">{error}</p>}
            {!hasResult && (
              <button
                type="button" className="calculate" disabled={loading || Boolean(inconsistentLipids || invalidBmi)}
                onClick={() => onCalculate(profile)}
              >
                {loading ? 'Calculating…' : 'Calculate research estimate'} <span aria-hidden="true">→</span>
              </button>
            )}
            <p className="form-footnote">The model fills in missing optional inputs and flags them in the result.</p>
            <button className="interview-link" type="button" onClick={restart}>Start over</button>
          </>
        ) : (
          <>
            {index === 0 && !editing && Object.keys(answers).length === 0 && (
              <div className="interview-samples">
                <span>Use a fictional case</span>
                {Object.keys(examples).map((key) => (
                  <button type="button" key={key} onClick={() => loadExample(key)}>Example {key.toUpperCase()}</button>
                ))}
              </div>
            )}
            <p className="interview-progress">{editing ? 'Edit answer' : `Question ${index + 1} of ${questions.length}`}</p>
            <h4 id="interview-step-title" className="interview-heading" ref={heading} tabIndex="-1">{question.title}</h4>
            <Question
              key={question.field} question={question} answer={answers[question.field]}
              onAnswer={saveAnswer} editing={editing}
              onBack={canGoBack ? back : undefined}
            />
            {import.meta.env.MODE !== 'hosted' && <FreeTextAnswer
              key={`text-${question.field}`} question={question}
              onConfirm={saveAnswer} onUrgent={stopForSymptoms} formatAnswer={answerLabel}
            />}
          </>
        )}
      </div>
    </section>
  );
}
