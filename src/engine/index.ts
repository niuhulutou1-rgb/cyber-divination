import { calculateBazi } from './bazi';
import { buildLifeCurve } from './lifeCurve';
import { calculateZiwei } from './ziwei';
import type { BirthInput, FullReadingResult } from './types';

export * from './types';
export * from './constants';
export * from './geo';
export * from './presets';
export * from './solarTime';
export * from './bazi';
export * from './qianli';
export * from './ziwei';
export * from './lifeCurve';
export * from './dimensions';
export * from './prompt';

export function computeFullReading(input: BirthInput): FullReadingResult {
  const bazi = calculateBazi(input);
  const ziwei = calculateZiwei(input, bazi, 80);
  const curve = buildLifeCurve(bazi, ziwei, 80);

  return {
    input,
    bazi,
    ziwei,
    curve,
    generatedAt: new Date().toISOString(),
  };
}
