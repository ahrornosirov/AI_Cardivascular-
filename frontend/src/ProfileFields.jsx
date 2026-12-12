import { measurementConditions } from './assessment';

export function NumericField({ id, label, unit, value, onChange, hint, required, min, max }) {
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

export function SelectField({ id, label, value, onChange, options, hint }) {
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

export function AdditionalMeasurements({ profile, onChange }) {
  return (
    <>
      <NumericField id="diastolic_bp_mmhg" label="Diastolic blood pressure" unit="mmHg" value={profile.diastolic_bp_mmhg ?? ''} onChange={onChange} min="0.01" />
      <NumericField id="pulse_bpm" label="Pulse" unit="bpm" value={profile.pulse_bpm ?? ''} onChange={onChange} min="0.01" />
      <SelectField id="measurement_condition" label="Measurement conditions" value={profile.measurement_condition ?? ''} onChange={onChange} options={[
        { value: '', label: 'Unknown' },
        ...Object.entries(measurementConditions).map(([value, label]) => ({ value, label })),
      ]} hint="Choose the conditions for these readings if they were taken together." />
    </>
  );
}
