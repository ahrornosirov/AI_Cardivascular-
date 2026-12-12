export function calculateBmi(profile) {
  const heightMetres = Number(profile.height_cm) / 100;
  const weightKg = Number(profile.weight_kg);
  if (heightMetres <= 0 || weightKg <= 0) return null;

  const bmi = Number((weightKg / heightMetres ** 2).toFixed(1));
  return Number.isFinite(bmi) && bmi > 0 ? bmi : null;
}
export const measurementConditions = {
  resting: 'Resting',
  during_activity: 'During activity',
  after_activity: 'After activity',
};

