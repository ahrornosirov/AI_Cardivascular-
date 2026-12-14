import { NumericField, SelectField, AdditionalMeasurements } from './ProfileFields';
import PressureAlert, { hasSeverePressure } from './PressureAlert';
import { useEffect, useRef, useState } from 'react';
import { calculateBmi } from './assessment';
import GuidedInterview from './GuidedInterview';
import HeartHealthAssistant from './HeartHealthAssistant';
import { PatientSummary, RiskExplanation, profileRows } from './PatientSummary';
import PreventionExplainer from './PreventionExplainer';

const examples = {
  a: {
    age_years: '45', recorded_category: 'female', systolic_bp_mmhg: '120',
    height_cm: '165', weight_kg: '69.2', total_cholesterol_mg_dl: '190', hdl_cholesterol_mg_dl: '58',
    current_smoker: 'no', diabetes: 'no', prior_cvd: 'no',
  },
  b: {
    age_years: '68', recorded_category: 'male', systolic_bp_mmhg: '164',
    height_cm: '175', weight_kg: '95.6', total_cholesterol_mg_dl: '255', hdl_cholesterol_mg_dl: '38',
    current_smoker: 'yes', diabetes: 'yes', prior_cvd: 'no',
  },
};

const historyOptions = [{ value: '', label: 'Unknown' }, { value: 'no', label: 'No' }, { value: 'yes', label: 'Yes' }];

const labels = {
  age_years: 'Age', gender_code: 'Recorded category',
  systolic_bp_mmhg: 'Systolic blood pressure', bmi: 'Body mass index',
  total_cholesterol_mg_dl: 'Total cholesterol',
  hdl_cholesterol_mg_dl: 'HDL cholesterol',
  current_smoker: 'Current smoking', diabetes: 'Self-reported diabetes',
};

const iconPaths = {
  profile: 'M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2 M14 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M17 8h5 M17 12h4',
  database: 'M3 6c0-4 18-4 18 0s-18 4-18 0z M3 6v12c0 4 18 4 18 0V6 M3 12c0 4 18 4 18 0',
  flask: 'M8 3h8 M10 3v6l-6 10a1.4 1.4 0 0 0 1.2 2h13.6a1.4 1.4 0 0 0 1.2-2L14 9V3 M7 15h10',
  activity: 'M2 12h5l3-8 4 16 3-8h5',
  book: 'M3 4c4-1 7 0 9 2 2-2 5-3 9-2v15c-4-1-7 0-9 2-2-2-5-3-9-2z M12 6v15',
};

function Icon({ name }) {
  return <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={iconPaths[name]} /></svg>;
}

function PrintIcon() {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="6 9 6 2 18 2 18 9" />
      <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
      <rect x="6" y="14" width="12" height="8" />
    </svg>
  );
}

function FactorRow({ factor, maximum }) {
  const width = Math.max(3, Math.abs(factor.log_odds_contribution) / maximum * 100);
  return (
    <div className="factor-row">
      <div className="factor-top">
        <span>{factor.label}{factor.missing && <em> · imputed</em>}</span>
        <span className={`factor-direction ${factor.direction}`}>
          {factor.direction === 'higher' ? 'Higher' : factor.direction === 'lower' ? 'Lower' : 'Neutral'}
        </span>
      </div>
      <div className="factor-track"><span className={factor.direction} style={{ width: `${width}%` }} /></div>
    </div>
  );
}

function PrintableReport({ result, form, inputs, modelInfo }) {
  if (!result) return null;

  const populationText = modelInfo?.population ||
    'US NHANES 1999–2008 adults aged 40–79 without reported prior cardiovascular disease';

  const calibrationStatus = result.calibrated
    ? 'Calibrated probability'
    : 'Preliminary research estimate (uncalibrated model)';

  const topFactors = result.factors.slice(0, 6);



  return (
    <div className="printable-report" aria-hidden="true">
      <div className="print-header">
        <div className="print-header-brand">
          <h2>CardioRisk Research Lab</h2>
          <span className="print-subtitle">Synthetic Case Assessment Report · University Prototype</span>
        </div>
        <div className="print-header-meta">
          <span className="print-badge">SYNTHETIC PROFILE</span>
          <span className="print-date">Generated: {new Date().toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}</span>
        </div>
      </div>

      <div className="print-disclaimer-banner">
        <strong>FOR RESEARCH EVALUATION ONLY · SYNTHETIC CASE DEMONSTRATION · NOT A CLINICAL TOOL</strong>
        <p>
          This report was generated from synthetic/invented data for algorithm demonstration.
          It has not been clinically validated for an individual patient and does not provide medical diagnosis, clinical risk stratification, or treatment recommendations.
        </p>
      </div>

      <PressureAlert profile={form} />
      <div className="print-main-grid">
        <div className="print-estimate-box">
          <span className="print-eyebrow">PRELIMINARY MODEL ESTIMATE</span>
          <div className="print-risk-display">
            <span className="print-risk-val">{result.percentage.toFixed(1)}%</span>
            <span className="print-horizon">{result.horizon_years || 10}-YEAR HORIZON</span>
          </div>
          <p className="print-outcome-name">
            <strong>Target Outcome:</strong> {result.outcome}
          </p>
        </div>

        <div className="print-model-box">
          <span className="print-eyebrow">MODEL PROVENANCE & STATUS</span>
          <ul className="print-meta-list">
            <li><strong>Model ID:</strong> {result.model_id}</li>
            <li><strong>Calibration Status:</strong> {calibrationStatus}</li>
            <li><strong>Source Population:</strong> {populationText}</li>
            <li><strong>Reference Risk:</strong> {(result.reference_probability * 100).toFixed(1)}% (development sample baseline)</li>
          </ul>
        </div>
      </div>

      <div className="print-section">
        <h4 className="print-section-title">Supplied Baseline Inputs (Synthetic Case Profile)</h4>
        <div className="print-inputs-grid">
          {profileRows(form).map(([label, value, field]) => (
            <div key={label} className="print-input-cell">
              <span className="print-cell-label">{label}</span>
              <span className="print-cell-val">{value || 'Not provided'}{result.missing_fields.includes(field) && ' (model input imputed)'}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="print-section">
        <div className="print-section-header">
          <h4 className="print-section-title">Top Model Factors Shaping This Estimate</h4>
          <span className="print-section-sub">Relative to the development sample reference</span>
        </div>
        <table className="print-factors-table">
          <thead>
            <tr>
              <th>Predictor Factor</th>
              <th>Input Status</th>
              <th>Model Direction</th>
              <th style={{ textAlign: 'right' }}>Log-Odds Contribution</th>
            </tr>
          </thead>
          <tbody>
            {topFactors.map((factor) => (
              <tr key={factor.field}>
                <td><strong>{factor.label}</strong></td>
                <td>{factor.missing ? 'Imputed by pipeline' : 'Observed'}</td>
                <td>
                  <span className={`print-dir ${factor.direction}`}>
                    {factor.direction === 'higher' ? 'Higher risk' : factor.direction === 'lower' ? 'Lower risk' : 'Neutral'}
                  </span>
                </td>
                <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>
                  {factor.log_odds_contribution > 0 ? `+${factor.log_odds_contribution.toFixed(3)}` : factor.log_odds_contribution.toFixed(3)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="print-factor-disclaimer">
          <strong>Methodological Note:</strong> Factor attributions represent mathematical associations in the fitted model relative to the development reference population. They are model-derived attributions, NOT causal effects, biological mechanisms, or medical treatment recommendations.
        </p>
      </div>

      <div className="print-section print-quality-box">
        <h4 className="print-section-title">Input Data Quality & Boundary Audit</h4>
        <div className="print-quality-details">
          <p>
            <strong>Missing Inputs: </strong>
            {result.missing_fields.length === 0
              ? 'None. All eight required baseline predictors were supplied.'
              : `Missing inputs imputed by the trained model pipeline: ${result.missing_fields.map((f) => labels[f] || f).join(', ')}.`}
          </p>
          {result.outside_training_range.length > 0 ? (
            <p className="print-warning">
              <strong>Boundary Warning: </strong>
              Inputs outside observed development ranges: {result.outside_training_range.map((f) => labels[f] || f).join(', ')}. Predictions at extreme values carry higher statistical uncertainty.
            </p>
          ) : (
            <p>
              <strong>Boundary Check: </strong>
              All supplied numeric inputs fall within observed development sample bounds.
            </p>
          )}
        </div>
      </div>

      {!hasSeverePressure(form) && <PreventionExplainer inputs={inputs} />}
      <div className="print-footer">
        <div>
          <span>CardioRisk Research Lab · Academic Prototype</span>
          <p>Strictly for research decision-support evaluation · Not for clinical diagnosis or prescription</p>
        </div>
        <div className="print-footer-right">
          <span>No Patient Identifiers Recorded</span>
        </div>
      </div>
    </div>
  );
}

function Results({ assessment, loading }) {
  if (!assessment) {
    return (
      <div className="empty-result" role="status">
        <div className="signal-paper" aria-hidden="true">
          <svg viewBox="0 0 320 60" fill="none" preserveAspectRatio="none"><path d="M0 38h78q5 0 8-4l5-5 8 9h18l5 6 9-36 10 46 9-21 6 5h21q7-1 12-8t14 2l6 6h111" /></svg>
        </div>
        <h4>{loading ? 'Calculating estimate…' : 'Awaiting calculation'}</h4>
        <p>Calculate a profile to see its 10-year estimate, contributing factors, and input quality.</p>
      </div>
    );
  }

  const { result, inputs } = assessment;
  const maxFactor = Math.max(...result.factors.map((factor) => Math.abs(factor.log_odds_contribution)), 0.01);
  return (
    <div className="result-content" aria-live="polite">
      <PressureAlert profile={assessment.profile} />
      <div className="result-summary">
        <div>
          <div className="eyebrow light">PRELIMINARY MODEL ESTIMATE</div>
          <div className="risk-number">{result.percentage.toFixed(1)}<span>%</span></div>
          <div className="result-outcome">Estimated chance of cardiovascular death within 10 years</div>
        </div>
        <div className="ring" style={{ '--risk': `${Math.min(result.percentage, 100)}%` }} aria-hidden="true">
          <span>10<br /><small>YEARS</small></span>
        </div>
      </div>

      <div className="research-alert"><strong>Research output only.</strong> This probability has not been clinically validated or recalibrated for an individual patient.</div>

      <details className="risk-details">
        <summary>Explain my risk</summary>
        <RiskExplanation result={result} />
      </details>
      <div className="section-heading"><h3>What shaped this estimate</h3><span>Relative to the development-sample reference</span></div>
      <div className="factor-list">
        {result.factors.slice(0, 6).map((factor) => <FactorRow key={factor.field} factor={factor} maximum={maxFactor} />)}
      </div>
      <p className="microcopy">Bars show the size and direction of each input's contribution to model log-odds. They are not percentage-point changes or causal effects.</p>

      <div className="quality-card">
        <div className="quality-icon">i</div>
        <div>
          <strong>Input quality</strong>
          <p>{result.missing_fields.length === 0 ? 'All eight model inputs were supplied.' : `Missing inputs imputed by the trained pipeline: ${result.missing_fields.map((field) => labels[field]).join(', ')}.`}</p>
          {result.outside_training_range.length > 0 && <p className="warning">Outside the development data's observed range: {result.outside_training_range.map((field) => labels[field]).join(', ')}. Check these entries.</p>}
        </div>
      </div>
      {!hasSeverePressure(assessment.profile) && <PreventionExplainer inputs={inputs} />}
      <p className="model-note">Model: logistic baseline · US NHANES 1999-2006 development data · uncalibrated</p>
    </div>
  );
}

function App() {
  const [mode, setMode] = useState('form');
  const [form, setForm] = useState(examples.a);
  const [assessment, setAssessment] = useState(null);
  const [caseRevision, setCaseRevision] = useState(0);
  const result = assessment?.result;
  const outputHeading = useRef(null);
  const example = Object.keys(examples).find((key) =>
    Object.entries(examples[key]).every(([field, value]) => form[field] === value)
  );

  useEffect(() => {
    if (assessment) outputHeading.current?.focus();
  }, [assessment]);
  const pendingPrediction = useRef(null);
  const [modelInfo, setModelInfo] = useState(undefined);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch('/api/model').then((response) => response.ok ? response.json() : Promise.reject())
      .then(setModelInfo).catch(() => setModelInfo(null));
  }, []);

  const bmi = calculateBmi(form);
  const completeCount = [
    form.age_years, form.recorded_category, form.systolic_bp_mmhg, bmi,
    form.total_cholesterol_mg_dl, form.hdl_cholesterol_mg_dl,
    form.current_smoker, form.diabetes === 'borderline' ? null : form.diabetes,
  ].filter((value) => value !== '' && value !== null).length;

  function clearAssessment() {
    pendingPrediction.current?.abort();
    pendingPrediction.current = null;
    setLoading(false);
    setAssessment(null);
    setCaseRevision((revision) => revision + 1);
    setError('');
  }

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
    clearAssessment();
  }

  function loadExample(key) {
    setForm({ ...examples[key] });
    clearAssessment();
  }

  function switchMode(nextMode) {
    if (nextMode === mode) return;
    clearAssessment();
    setMode(nextMode);
  }

  async function calculate(profile) {
    const profileBmi = calculateBmi(profile);
    if (profile.height_cm && profile.weight_kg && profileBmi === null) {
      setError('Check the height in centimetres and weight in kilograms.');
      return;
    }
    if ([profile.diastolic_bp_mmhg, profile.pulse_bpm].some(value => value && !(Number.isFinite(Number(value)) && Number(value) > 0))) {
      setError('Enter a positive number for diastolic pressure and pulse, or leave them blank.');
      return;
    }
    if (profile.prior_cvd !== 'no') {
      setError('This research estimate requires a confirmed answer of No for prior cardiovascular disease.');
      return;
    }
    if (profile.systolic_bp_mmhg && profile.diastolic_bp_mmhg
        && Number(profile.diastolic_bp_mmhg) >= Number(profile.systolic_bp_mmhg)) {
      setError('Check the blood pressure numbers. The bottom number should be lower than the top number.');
      return;
    }
    pendingPrediction.current?.abort();
    const request = new AbortController();
    pendingPrediction.current = request;
    setLoading(true);
    setError('');
    setAssessment(null);
    setCaseRevision((revision) => revision + 1);
    const numeric = (value) => value.trim() === '' ? null : Number(value);
    const yesNo = (value) => value === 'yes' ? true : value === 'no' ? false : null;
    const payload = {
      age_years: Number(profile.age_years), recorded_category: profile.recorded_category,
      systolic_bp_mmhg: numeric(profile.systolic_bp_mmhg), bmi: profileBmi,
      total_cholesterol_mg_dl: numeric(profile.total_cholesterol_mg_dl),
      hdl_cholesterol_mg_dl: numeric(profile.hdl_cholesterol_mg_dl),
      current_smoker: yesNo(profile.current_smoker), diabetes: yesNo(profile.diabetes),
    };
    try {
      const response = await fetch('/api/interview/predict', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...payload, prior_cvd: profile.prior_cvd }),
        signal: request.signal,
      });
      if (!response.headers.get('content-type')?.includes('application/json')) {
        throw new Error('The model service is unavailable. Check the API connection and try again.');
      }
      const body = await response.json();
      if (pendingPrediction.current !== request) return;
      if (!response.ok) {
        const detail = Array.isArray(body.detail) ? body.detail.map((item) => item.msg).join(' · ') : body.detail;
        throw new Error(detail || 'The assessment could not be calculated.');
      }
      setAssessment({ result: body, inputs: payload, profile });
    } catch (caught) {
      if (pendingPrediction.current === request) {
        setError(caught instanceof Error ? caught.message : 'Could not connect to the assessment API.');
      }
    } finally {
      if (pendingPrediction.current === request) {
        pendingPrediction.current = null;
        setLoading(false);
      }
    }
  }

  return (
    <>
      <div className="site-shell" id="top">
      <header className="site-header">
        <div className="header-inner">
          <a className="brand" href="#top" aria-label="CardioRisk Research Lab home">
            <img src="/favicon.svg" alt="" width="38" height="38" />
            <span>CardioRisk <small>Research Lab</small></span>
          </a>
          <nav aria-label="Page sections">
            <a href="#workspace">Workspace</a>
            <a href="#heart-health">Ask about heart health</a>
            <a href="#model-notes">Model notes</a>
          </nav>
          <span className="connection"><i className={modelInfo ? 'online' : ''} />{modelInfo === undefined ? 'Connecting…' : modelInfo ? 'Model connected' : 'API offline'}</span>
        </div>
      </header>

      <main>
        <section className="hero" aria-labelledby="hero-title">
          <div className="hero-inner">
            <div className="hero-content">
              <p className="eyebrow"><span className="short-rule" /> Cardiovascular research</p>
              <h1 id="hero-title">Cardiovascular<br /><em>risk explorer.</em></h1>
              <p className="hero-description">Explore how eight baseline factors shape a 10-year cardiovascular mortality estimate for a synthetic profile.</p>
              <div className="hero-meta"><span><Icon name="database" /> NHANES 1999–2008</span><span><Icon name="flask" /> Research use only</span></div>
            </div>
            <figure className="anatomy">
              <div className="plate-grid" aria-hidden="true"><i /><i /></div>
              <img src="/heart-engraving.webp" width="620" height="775" alt="An anatomical engraving of the human heart" />
              <figcaption>Human heart <span>/</span> Anterior view</figcaption>
            </figure>
          </div>
        </section>

        <div className="workspace-intro" id="workspace">
          <h2>Assessment workspace</h2>
          <p>Choose an example or enter invented values. {import.meta.env.MODE === 'hosted' ? 'This demo sends inputs to a server. Never enter real patient data.' : 'Use synthetic profiles only.'}</p>
          <div className="assessment-modes" role="group" aria-label="Assessment mode">
            <button type="button" aria-pressed={mode === 'form'} onClick={() => switchMode('form')}>Profile form</button>
            <button type="button" aria-pressed={mode === 'interview'} onClick={() => switchMode('interview')}>Guided interview</button>
          </div>
        </div>
        <div className="workspace-grid">
          {mode === 'interview' ? (
            <GuidedInterview
              examples={examples} onCalculate={calculate} onClear={clearAssessment}
              loading={loading} error={error} hasResult={Boolean(result)}
            />
          ) : (
          <section className="panel form-panel" aria-labelledby="form-title">
            <div className="panel-header">
              <h3 id="form-title"><Icon name="profile" />Baseline profile</h3>
              <div className="completeness"><span>{completeCount} of 8 supplied</span><progress max="8" value={completeCount} aria-label="Supplied model inputs" /></div>
            </div>
            <div className="example-strip">
              <span>Sample profile</span>
              <div>{Object.keys(examples).map((key) => (
                <button key={key} type="button" aria-pressed={example === key} onClick={() => loadExample(key)}>
                  Example {key.toUpperCase()}
                </button>
              ))}</div>
            </div>
            <form onSubmit={(event) => {
              event.preventDefault();
              calculate(form);
            }}>
              <div className="form-section"><h4>Personal characteristics</h4><div className="fields two"><NumericField id="age_years" label="Age" unit="years" value={form.age_years} onChange={update} required min="40" max="79" hint="Studied ages 40–79" /><SelectField id="recorded_category" label="NHANES recorded category" value={form.recorded_category} onChange={update} options={[{ value: 'male', label: 'Male' }, { value: 'female', label: 'Female' }]} hint="Two categories available in the source data" /></div></div>
              <div className="form-section">
                <h4>Measurements</h4>
                <div className="fields two">
                  <NumericField id="height_cm" label="Height" unit="cm" value={form.height_cm} onChange={update} min="0.01" />
                  <NumericField id="weight_kg" label="Weight" unit="kg" value={form.weight_kg} onChange={update} min="0.01" />
                  <div className="field">
                    <label className="field-label" htmlFor="calculated-bmi">Calculated BMI</label>
                    <output className="bmi-result" id="calculated-bmi" htmlFor="height_cm weight_kg">
                      {bmi === null ? 'Enter height and weight' : `${bmi.toFixed(1)} kg/m²`}
                    </output>
                  </div>
                </div>
              </div>
              <div className="form-section">
                <h4>Blood pressure and pulse</h4>
                <PressureAlert profile={form} />
                <div className="fields two">
                  <NumericField id="systolic_bp_mmhg" label="Systolic blood pressure" unit="mmHg" value={form.systolic_bp_mmhg} onChange={update} min="0.01" />
                  <AdditionalMeasurements profile={form} onChange={update} />
                </div>
              </div>
              <div className="form-section"><h4>Laboratory values</h4><div className="fields two"><NumericField id="total_cholesterol_mg_dl" label="Total cholesterol" unit="mg/dL" value={form.total_cholesterol_mg_dl} onChange={update} /><NumericField id="hdl_cholesterol_mg_dl" label="HDL cholesterol" unit="mg/dL" value={form.hdl_cholesterol_mg_dl} onChange={update} /></div></div>
              <div className="form-section">
                <h4>History &amp; lifestyle</h4>
                <div className="fields two">
                  <SelectField id="current_smoker" label="Current smoking" value={form.current_smoker} onChange={update} options={historyOptions} />
                  <SelectField id="diabetes" label="Self-reported diabetes" value={form.diabetes} onChange={update} options={[...historyOptions, { value: 'borderline', label: 'Prediabetes or borderline only' }]} />
                  <SelectField id="prior_cvd" label="Prior cardiovascular disease" value={form.prior_cvd} onChange={update} options={historyOptions} hint="Includes heart failure, coronary heart disease, angina, heart attack, or stroke." />
                </div>
              </div>
              {error && <div className="error-box" role="alert">{error}</div>}
              <button className="calculate" type="submit" disabled={loading}>{loading ? 'Calculating…' : 'Calculate research estimate'}<span aria-hidden="true">→</span></button>
              <p className="form-footnote">Missing optional values are imputed by the trained model and identified in the result.</p>
            </form>
          </section>
          )}

          <div className="sidebar">
            <section className="panel output-panel" aria-labelledby="output-title" aria-busy={loading}>
              <div className="panel-header">
                <h3 id="output-title" ref={outputHeading} tabIndex="-1"><Icon name="activity" />Model estimate</h3>
                {result && <button type="button" className="btn-print" onClick={() => window.print()} aria-label="Print or save synthetic case report as PDF"><PrintIcon /> Print / PDF</button>}
              </div>
              <Results assessment={assessment} loading={loading} />
            </section>
            {(assessment || mode === 'form') && (
              <PatientSummary profile={assessment?.profile ?? form} assessment={assessment}
                onEdit={mode === 'form' ? () => document.getElementById('age_years')?.focus() : undefined} />
            )}
            <aside className="model-notes" id="model-notes" aria-labelledby="notes-title">
              <h3 id="notes-title"><Icon name="book" />Model notes</h3>
              <dl>
                <dt>Outcome</dt><dd>Death from heart disease or cerebrovascular disease within 10 years.</dd>
                <dt>Source population</dt><dd>US NHANES adults aged 40–79 without reported prior cardiovascular disease.</dd>
                <dt>Limitations</dt><dd>Estimates are preliminary and uncalibrated. Clinical use requires local validation and governance.</dd>
              </dl>
            </aside>
          </div>
        </div>
        <HeartHealthAssistant key={caseRevision} assessment={assessment} />
      </main>
      <footer><div className="footer-inner"><span>CardioRisk Research Lab · University prototype</span><span>No diagnosis · No treatment recommendation · Synthetic cases only</span></div></footer>
    </div>
    {assessment && (
      <PrintableReport result={result} form={assessment.profile} inputs={assessment.inputs} modelInfo={modelInfo} />
    )}
  </>
  );
}

export default App;
