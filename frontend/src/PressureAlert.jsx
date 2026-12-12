import policy from '../../shared/severe-pressure.json';

export function hasSeverePressure(profile) {
  return Number(profile?.systolic_bp_mmhg) > policy.systolicAbove
    || Number(profile?.diastolic_bp_mmhg) > policy.diastolicAbove;
}

export default function PressureAlert({ profile }) {
  if (!hasSeverePressure(profile)) return null;
  const { title, text, source, url } = policy.guidance;
  return (
    <aside className="error-box" role="alert">
      <strong>{title}</strong>
      <p>{text}</p>
      <a href={url} target="_blank" rel="noreferrer">{source}</a>
    </aside>
  );
}
