import { useEffect, useRef, useState } from 'react';
import PreventionExplainer from './PreventionExplainer';

const examples = {
  a: {
    age_years: '45', recorded_category: 'female', systolic_bp_mmhg: '120',
    height_cm: '165', weight_kg: '69.2', total_cholesterol_mg_dl: '190', hdl_cholesterol_mg_dl: '58',
    current_smoker: 'no', diabetes: 'no',
  },
  b: {
    age_years: '68', recorded_category: 'male', systolic_bp_mmhg: '164',
    height_cm: '175', weight_kg: '95.6', total_cholesterol_mg_dl: '255', hdl_cholesterol_mg_dl: '38',
    current_smoker: 'yes', diabetes: 'yes',
  },
};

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

function NumericField({ id, label, unit, value, onChange, hint, required, min, max }) {
  return (
    <label className="field" htmlFor={id}>
      <span className="field-label">{label}{!required && <span className="optional"> · optional</span>}</span>
      <span className="input-wrap">
        <input
          id={id} name={id} type="number" inputMode="decimal" step={id === 'age_years' ? '1' : 'any'}
          min={min} max={max} value={value} required={required}
          placeholder={required ? 'Required' : 'Unknown'}
          onChange={(event) => onChange(id, event.target.value)}
        />
        {unit && <span className="unit">{unit}</span>}
      </span>
      {hint && <span className="field-hint">{hint}</span>}
    </label>
  );
}

function SelectField({ id, label, value, onChange, options, hint }) {
  return (
    <label className="field" htmlFor={id}>
      <span className="field-label">{label}</span>
      <select id={id} name={id} value={value} onChange={(event) => onChange(id, event.target.value)}>
        {options.map(({ value: optionValue, label: optionLabel }) => (
          <option key={optionValue} value={optionValue}>{optionLabel}</option>
        ))}
      </select>
      {hint && <span className="field-hint">{hint}</span>}
    </label>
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

function PrintableReport({ result, form, bmi, modelInfo }) {
  if (!result) return null;

  const populationText = modelInfo?.population ||
    'US NHANES 1999–2008 adults aged 40–79 without reported prior cardiovascular disease';

  const calibrationStatus = result.calibrated
    ? 'Calibrated probability'
    : 'Preliminary research estimate (uncalibrated model)';

  const topFactors = result.factors.slice(0, 6);

  const inputRows = [
    { label: 'Age', value: `${form.age_years} years`, key: 'age_years' },
    { label: 'Recorded category', value: form.recorded_category === 'male' ? 'Male' : 'Female', key: 'recorded_category' },
    { label: 'Systolic blood pressure', value: form.systolic_bp_mmhg ? `${form.systolic_bp_mmhg} mmHg` : 'Not provided (imputed)', key: 'systolic_bp_mmhg' },
    { label: 'Calculated BMI', value: bmi !== null ? `${bmi.toFixed(1)} kg/m² (${form.height_cm} cm, ${form.weight_kg} kg)` : 'Missing (imputed)', key: 'bmi' },
    { label: 'Total cholesterol', value: form.total_cholesterol_mg_dl ? `${form.total_cholesterol_mg_dl} mg/dL` : 'Not provided (imputed)', key: 'total_cholesterol_mg_dl' },
    { label: 'HDL cholesterol', value: form.hdl_cholesterol_mg_dl ? `${form.hdl_cholesterol_mg_dl} mg/dL` : 'Not provided (imputed)', key: 'hdl_cholesterol_mg_dl' },
    { label: 'Current smoking', value: form.current_smoker === 'yes' ? 'Yes' : form.current_smoker === 'no' ? 'No' : 'Unknown (imputed)', key: 'current_smoker' },
    { label: 'Self-reported diabetes', value: form.diabetes === 'yes' ? 'Yes' : form.diabetes === 'no' ? 'No' : 'Unknown (imputed)', key: 'diabetes' },
  ];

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
          {inputRows.map((item) => (
            <div key={item.key} className="print-input-cell">
              <span className="print-cell-label">{item.label}</span>
              <span className="print-cell-val">{item.value}</span>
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

      <div className="print-footer">
        <div>
          <span>CardioRisk Research Lab · Academic Prototype</span>
          <p>Strictly for research decision-support evaluation · Not for clinical diagnosis or prescription</p>
        </div>
        <div className="print-footer-right">
          <span>Page 1 of 1</span>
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
      <PreventionExplainer result={result} inputs={inputs} />
      <p className="model-note">Model: logistic baseline · US NHANES 1999-2006 development data · uncalibrated</p>
    </div>
  );
}

function App() {
  const [form, setForm] = useState(examples.a);
  const [assessment, setAssessment] = useState(null);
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

  const heightMetres = Number(form.height_cm) / 100;
  const weightKg = Number(form.weight_kg);
  const calculatedBmi = heightMetres > 0 && weightKg > 0
    ? Number((weightKg / heightMetres ** 2).toFixed(1))
    : null;
  const bmi = Number.isFinite(calculatedBmi) && calculatedBmi > 0 ? calculatedBmi : null;
  const completeCount = [
    form.age_years, form.recorded_category, form.systolic_bp_mmhg, bmi,
    form.total_cholesterol_mg_dl, form.hdl_cholesterol_mg_dl,
    form.current_smoker, form.diabetes,
  ].filter((value) => value !== '' && value !== null).length;

  function clearAssessment() {
    pendingPrediction.current?.abort();
    pendingPrediction.current = null;
    setLoading(false);
    setAssessment(null);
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

  async function submit(event) {
    event.preventDefault();
    if (form.height_cm && form.weight_kg && bmi === null) {
      setError('Check the height in centimetres and weight in kilograms.');
      return;
    }
    pendingPrediction.current?.abort();
    const request = new AbortController();
    pendingPrediction.current = request;
    setLoading(true);
    setError('');
    setAssessment(null);
    const numeric = (value) => value.trim() === '' ? null : Number(value);
    const yesNo = (value) => value === '' ? null : value === 'yes';
    const payload = {
      age_years: Number(form.age_years), recorded_category: form.recorded_category,
      systolic_bp_mmhg: numeric(form.systolic_bp_mmhg), bmi,
      total_cholesterol_mg_dl: numeric(form.total_cholesterol_mg_dl),
      hdl_cholesterol_mg_dl: numeric(form.hdl_cholesterol_mg_dl),
      current_smoker: yesNo(form.current_smoker), diabetes: yesNo(form.diabetes),
    };
    try {
      const response = await fetch('/api/predict', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
        signal: request.signal,
      });
      if (!response.headers.get('content-type')?.includes('application/json')) {
        throw new Error('The local model service is unavailable. Check the API connection and try again.');
      }
      const body = await response.json();
      if (pendingPrediction.current !== request) return;
      if (!response.ok) {
        const detail = Array.isArray(body.detail) ? body.detail.map((item) => item.msg).join(' · ') : body.detail;
        throw new Error(detail || 'The assessment could not be calculated.');
      }
      setAssessment({ result: body, inputs: payload });
    } catch (caught) {
      if (pendingPrediction.current === request) {
        setError(caught instanceof Error ? caught.message : 'Could not connect to the local API.');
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
          <p>Choose an example or enter invented values. Use synthetic profiles only.</p>
        </div>
        <div className="workspace-grid">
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
            <form onSubmit={submit}>
              <div className="form-section"><h4>Personal characteristics</h4><div className="fields two"><NumericField id="age_years" label="Age" unit="years" value={form.age_years} onChange={update} required min="40" max="79" hint="Studied ages 40–79" /><SelectField id="recorded_category" label="NHANES recorded category" value={form.recorded_category} onChange={update} options={[{ value: 'male', label: 'Male' }, { value: 'female', label: 'Female' }]} hint="Two categories available in the source data" /></div></div>
              <div className="form-section">
                <h4>Measurements</h4>
                <div className="fields two">
                  <NumericField id="height_cm" label="Height" unit="cm" value={form.height_cm} onChange={update} min="0.01" />
                  <NumericField id="weight_kg" label="Weight" unit="kg" value={form.weight_kg} onChange={update} min="0.01" />
                  <NumericField id="systolic_bp_mmhg" label="Systolic blood pressure" unit="mmHg" value={form.systolic_bp_mmhg} onChange={update} />
                  <div className="field">
                    <label className="field-label" htmlFor="calculated-bmi">Calculated BMI</label>
                    <output className="bmi-result" id="calculated-bmi" htmlFor="height_cm weight_kg">
                      {bmi === null ? 'Enter height and weight' : `${bmi.toFixed(1)} kg/m²`}
                    </output>
                  </div>
                </div>
              </div>
              <div className="form-section"><h4>Laboratory values</h4><div className="fields two"><NumericField id="total_cholesterol_mg_dl" label="Total cholesterol" unit="mg/dL" value={form.total_cholesterol_mg_dl} onChange={update} /><NumericField id="hdl_cholesterol_mg_dl" label="HDL cholesterol" unit="mg/dL" value={form.hdl_cholesterol_mg_dl} onChange={update} /></div></div>
              <div className="form-section"><h4>History & lifestyle</h4><div className="fields two"><SelectField id="current_smoker" label="Current smoking" value={form.current_smoker} onChange={update} options={[{ value: '', label: 'Unknown' }, { value: 'no', label: 'No' }, { value: 'yes', label: 'Yes' }]} /><SelectField id="diabetes" label="Self-reported diabetes" value={form.diabetes} onChange={update} options={[{ value: '', label: 'Unknown' }, { value: 'no', label: 'No' }, { value: 'yes', label: 'Yes' }]} /></div></div>
              {error && <div className="error-box" role="alert">{error}</div>}
              <button className="calculate" type="submit" disabled={loading}>{loading ? 'Calculating…' : 'Calculate research estimate'}<span aria-hidden="true">→</span></button>
              <p className="form-footnote">Missing optional values are imputed by the trained model and identified in the result.</p>
            </form>
          </section>

          <div className="sidebar">
            <section className="panel output-panel" aria-labelledby="output-title" aria-busy={loading}>
              <div className="panel-header">
                <h3 id="output-title" ref={outputHeading} tabIndex="-1"><Icon name="activity" />Model estimate</h3>
                {result && <button type="button" className="btn-print" onClick={() => window.print()} aria-label="Print or save synthetic case report as PDF"><PrintIcon /> Print / PDF</button>}
              </div>
              <Results assessment={assessment} loading={loading} />
            </section>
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
      </main>
      <footer><div className="footer-inner"><span>CardioRisk Research Lab · University prototype</span><span>No diagnosis · No treatment recommendation · Synthetic cases only</span></div></footer>
    </div>
    <PrintableReport result={result} form={form} bmi={bmi} modelInfo={modelInfo} />
  </>
  );
}

export default App;
