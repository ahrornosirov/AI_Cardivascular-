import { useId } from 'react';
const heartDiseasePrevention = 'https://www.cdc.gov/heart-disease/prevention/';

export default function PreventionExplainer({ inputs }) {
  const headingId = useId();
  const steps = [];
  if (inputs.current_smoker === true) {
    steps.push({
      title: 'Get support to quit smoking',
      reason: 'Current smoking is recorded in this profile.',
      description: 'Ask a healthcare professional about quit support and how to make a plan.',
      source: 'CDC on quitting smoking',
      url: 'https://www.cdc.gov/tobacco/about/benefits-of-quitting.html',
    });
  }
  if (inputs.diabetes === true) {
    steps.push({
      title: 'Review your diabetes care plan',
      reason: 'Diabetes is reported in this profile.',
      description: 'Ask your care team how to monitor blood sugar, blood pressure and cholesterol together.',
      source: 'CDC on diabetes care',
      url: heartDiseasePrevention,
    });
  }

  const missing = Object.entries({
    systolic_bp_mmhg: 'systolic blood pressure',
    total_cholesterol_mg_dl: 'total cholesterol',
    hdl_cholesterol_mg_dl: 'HDL cholesterol',
  }).filter(([field]) => inputs[field] == null).map(([, label]) => label);
  steps.push({
    title: missing.length ? 'Follow up on missing measurements' : 'Review blood pressure and cholesterol',
    reason: missing.length
      ? `Missing from this profile: ${missing.join(', ')}.`
      : 'This profile includes systolic blood pressure, total cholesterol and HDL cholesterol.',
    description: missing.length
      ? 'Ask a healthcare professional which measurements to get and how often to check them.'
      : 'Bring recent blood pressure readings and cholesterol results to a routine visit. Ask how often to recheck them and what targets make sense for you.',
    source: 'CDC on heart disease prevention',
    url: heartDiseasePrevention,
  });
  return (
    <section className="prevention" aria-labelledby={headingId}>
      <h3 id={headingId}>Personalized prevention</h3>
      <ul className="prevention-steps">
        {steps.map(({ title, reason, description, source, url }) => (
          <li key={title}>
            <strong>{title}</strong>
            <p>{reason}</p>
            <p>{description}</p>
            <a href={url} target="_blank" rel="noreferrer">{source}</a>
          </li>
        ))}
      </ul>
      <p className="prevention-note">These steps come from public prevention guidance. The model describes associations. It cannot estimate how much your risk would change after taking a step.</p>
    </section>
  );
}
