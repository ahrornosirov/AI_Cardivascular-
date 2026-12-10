const heartDiseasePrevention = 'https://www.cdc.gov/heart-disease/prevention/';

export default function PreventionExplainer({ result, inputs }) {
  const strongestFactor = result.factors.reduce((strongest, factor) => {
    if (factor.missing || factor.direction === 'neutral') return strongest;
    return !strongest || Math.abs(factor.log_odds_contribution) > Math.abs(strongest.log_odds_contribution)
      ? factor : strongest;
  }, null);

  const steps = [];
  if (inputs.current_smoker === true) {
    steps.push({
      title: 'Get support to quit smoking',
      description: 'Current smoking was reported. Quitting lowers the risk of heart disease. Ask a healthcare professional about quit support and how to make a plan.',
      source: 'CDC on quitting smoking',
      url: 'https://www.cdc.gov/tobacco/about/benefits-of-quitting.html',
    });
  }
  if (inputs.diabetes === true) {
    steps.push({
      title: 'Review your diabetes care plan',
      description: 'Diabetes was reported. Ask your care team how to monitor blood sugar, blood pressure and cholesterol together.',
      source: 'CDC on diabetes care',
      url: 'https://www.cdc.gov/diabetes/prevention-type-2/stop-diabetes-complications.html',
    });
  }

  const missingMeasurements = ['systolic_bp_mmhg', 'total_cholesterol_mg_dl', 'hdl_cholesterol_mg_dl']
    .some((field) => inputs[field] === null);
  steps.push({
    title: 'Check blood pressure and cholesterol',
    description: missingMeasurements
      ? 'The model filled in one or more missing blood pressure or cholesterol values. Ask a healthcare professional what measurements to get and how often to check them.'
      : 'Bring recent blood pressure readings and cholesterol results to a routine visit. Ask how often to recheck them and what targets make sense for you.',
    source: 'CDC on heart disease prevention',
    url: heartDiseasePrevention,
  });
  steps.push({
    title: 'Build habits you can keep',
    description: 'Move regularly in ways that suit your abilities, such as walking. Choose more vegetables, fruit and whole grains, and look for lower sodium options.',
    source: 'American Heart Association on healthy habits',
    url: 'https://www.heart.org/en/healthy-living/healthy-lifestyle/lifes-essential-8',
  });

  return (
    <section className="prevention" aria-labelledby="prevention-title">
      <h3 id="prevention-title">Heart health explainer</h3>
      {strongestFactor && (
        <p className="prevention-summary">
          <strong>{strongestFactor.label}</strong> contributed the most to the estimate among the supplied inputs.
          It moved the estimate {strongestFactor.direction === 'higher' ? 'up' : 'down'} relative to the model reference.
        </p>
      )}
      <h4>Steps that can help lower cardiovascular risk</h4>
      <ul className="prevention-steps">
        {steps.map(({ title, description, source, url }) => (
          <li key={title}>
            <strong>{title}</strong>
            <p>{description}</p>
            <a href={url} target="_blank" rel="noreferrer">{source}</a>
          </li>
        ))}
      </ul>
      <p className="prevention-note">These steps come from public prevention guidance. The model describes associations. It cannot estimate how much your risk would change after taking a step.</p>
    </section>
  );
}
