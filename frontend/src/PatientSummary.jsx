import { calculateBmi, measurementConditions } from './assessment';

const historyLabels = { yes: 'Yes', no: 'No', borderline: 'Prediabetes or borderline only' };
const withUnit = (value, unit) => value == null || value === '' ? '' : `${value} ${unit}`;

export function profileRows(profile) {
  return [
    ['Age', withUnit(profile.age_years, 'years'), 'age_years'],
    ['NHANES recorded category', { male: 'Male', female: 'Female' }[profile.recorded_category], 'gender_code'],
    ['Prior cardiovascular disease', historyLabels[profile.prior_cvd]],
    ['Current smoking', historyLabels[profile.current_smoker], 'current_smoker'],
    ['Self-reported diabetes', historyLabels[profile.diabetes], 'diabetes'],
    ['Height', withUnit(profile.height_cm, 'cm')],
    ['Weight', withUnit(profile.weight_kg, 'kg')],
    ['BMI', withUnit(calculateBmi(profile)?.toFixed(1), 'kg/m²'), 'bmi'],
    ['Systolic blood pressure', withUnit(profile.systolic_bp_mmhg, 'mmHg'), 'systolic_bp_mmhg'],
    ['Diastolic blood pressure', withUnit(profile.diastolic_bp_mmhg, 'mmHg')],
    ['Pulse', withUnit(profile.pulse_bpm, 'bpm')],
    ['Measurement conditions', measurementConditions[profile.measurement_condition]],
    ['Total cholesterol', withUnit(profile.total_cholesterol_mg_dl, 'mg/dL'), 'total_cholesterol_mg_dl'],
    ['HDL cholesterol', withUnit(profile.hdl_cholesterol_mg_dl, 'mg/dL'), 'hdl_cholesterol_mg_dl'],
  ];
}

export function PatientSummary({ profile, assessment, onEdit }) {
  const rows = profileRows(profile);
  return (
    <section className="panel patient-summary" aria-labelledby="patient-summary-title">
      <div className="panel-header">
        <h3 id="patient-summary-title">Patient summary</h3>
        {onEdit && <button type="button" onClick={onEdit}>Edit profile</button>}
      </div>
      <dl>
        {rows.map(([label, value, field]) => {
          const imputed = assessment?.result.missing_fields.includes(field);
          const outsideRange = assessment?.result.outside_training_range.includes(field);
          return (
            <div key={label}>
              <dt>{label}</dt>
              <dd>
                {value || <span className="summary-note">Not provided</span>}
                {field === 'bmi' && value && <small>Calculated from height and weight</small>}
                {imputed && <small>Model filled in this input</small>}
                {outsideRange && <small>Outside the model’s training range</small>}
              </dd>
            </div>
          );
        })}
      </dl>
    </section>
  );
}

export function RiskExplanation({ result }) {
  const factors = result.factors.filter((factor) => !factor.missing && factor.direction !== 'neutral').slice(0, 3);
  return (
    <div className="risk-explanation">
      <p><strong>{result.percentage.toFixed(1)}%</strong> preliminary estimate of cardiovascular death within {result.horizon_years} years for this fictional case.</p>
      {factors.length > 0 && (
        <>
          <p>These supplied factors contributed most to the estimate relative to the model’s reference profile.</p>
          <ul>
            {factors.map(({ field, label, direction }) => (
              <li key={field}><strong>{label}</strong> moved the estimate {direction === 'higher' ? 'up' : 'down'}.</li>
            ))}
          </ul>
        </>
      )}
      <p className="summary-note">The estimate comes from a research model. The factors describe model associations.</p>
    </div>
  );
}
