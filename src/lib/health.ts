// Simple, widely used estimates. They are approximations, not medical advice.

export function strideMeters(heightCm: number): number {
  return (heightCm * 0.415) / 100;
}

export function distanceKm(steps: number, heightCm: number): number {
  return (steps * strideMeters(heightCm)) / 1000;
}

export function caloriesBurned(steps: number, weightKg: number): number {
  return Math.round(steps * 0.04 * (weightKg / 70));
}

export function activeMinutes(steps: number): number {
  return Math.round(steps / 110);
}

export function minutesToWalk(steps: number): number {
  return Math.max(1, Math.ceil(steps / 110));
}

export function bmi(weightKg: number, heightCm: number): number {
  const m = heightCm / 100;
  return weightKg / (m * m);
}

export function bmiCategory(v: number): { label: string; color: string } {
  if (v < 18.5) return { label: 'Underweight', color: '#5AB8FF' };
  if (v < 25) return { label: 'Healthy range', color: '#3DF5A7' };
  if (v < 30) return { label: 'Overweight', color: '#FFC14D' };
  return { label: 'Obese range', color: '#FF7A59' };
}

export function fmt(n: number): string {
  return Math.round(n).toLocaleString('en-US');
}

export function fmtKm(km: number): string {
  return km >= 100 ? `${Math.round(km)} km` : `${km.toFixed(1)} km`;
}
