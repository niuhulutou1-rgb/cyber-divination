import type { TrueSolarTimeResult } from './types';

/**
 * 计算真太阳时（平太阳时经度差 + 均时差 Equation of Time）
 * 参考基准经度：东八区 120°E
 */
export function computeTrueSolarTime(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  longitude: number,
  enabled: boolean
): TrueSolarTimeResult {
  const originalDate = { year, month, day, hour, minute };
  if (!enabled) {
    return {
      originalDate,
      adjustedDate: { ...originalDate },
      longitudeOffsetMinutes: 0,
      equationOfTimeMinutes: 0,
      totalOffsetMinutes: 0,
    };
  }

  // 1. 经度差：每度 4 分钟（东快西慢）
  const longitudeOffsetMinutes = (longitude - 120) * 4;

  // 2. 均时差（Equation of Time，精确度 ~0.5 分钟）
  const startOfYear = Date.UTC(year, 0, 1);
  const currentUtc = Date.UTC(year, month - 1, day);
  const dayOfYear = Math.floor((currentUtc - startOfYear) / 86400000) + 1;
  const b = (2 * Math.PI * (dayOfYear - 81)) / 365;
  const equationOfTimeMinutes =
    9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b);

  const totalOffsetMinutes = Math.round(longitudeOffsetMinutes + equationOfTimeMinutes);

  const adjustedUtcMs =
    Date.UTC(year, month - 1, day, hour, minute) + totalOffsetMinutes * 60_000;
  const d = new Date(adjustedUtcMs);

  return {
    originalDate,
    adjustedDate: {
      year: d.getUTCFullYear(),
      month: d.getUTCMonth() + 1,
      day: d.getUTCDate(),
      hour: d.getUTCHours(),
      minute: d.getUTCMinutes(),
    },
    longitudeOffsetMinutes: Math.round(longitudeOffsetMinutes * 10) / 10,
    equationOfTimeMinutes: Math.round(equationOfTimeMinutes * 10) / 10,
    totalOffsetMinutes,
  };
}
