import { describe, expect, it } from 'vitest';
import {
  buildEightDimensions,
  calculateBazi,
  computeFullReading,
  computeTrueSolarTime,
  generateMasterPrompt,
  PRESET_CASES,
  resolveBirthPlace,
} from '../index';

describe('True Solar Time calculation', () => {
  it('returns unmodified date when disabled', () => {
    const res = computeTrueSolarTime(1995, 6, 15, 12, 0, 87.62, false);
    expect(res.totalOffsetMinutes).toBe(0);
    expect(res.adjustedDate).toEqual({ year: 1995, month: 6, day: 15, hour: 12, minute: 0 });
  });

  it('applies western longitude offset for Urumqi (~-130 mins)', () => {
    const res = computeTrueSolarTime(1995, 6, 15, 12, 0, 87.62, true);
    expect(res.longitudeOffsetMinutes).toBeCloseTo(-129.5, 0);
    expect(res.adjustedDate.hour).toBe(9);
  });
});

describe('《千里命稿·应运篇》经典命例校验', () => {
  it('梅兰芳：甲午 甲戌 丁酉 癸卯 — 木火偏旺燥，喜金水裁成', () => {
    const mei = PRESET_CASES.find((c) => c.id === 'mei-lanfang')!;
    const res = computeFullReading(mei.input);
    const gz = res.bazi.pillars.map((p) => p.ganZhi).join(' ');

    expect(gz).toBe('甲午 甲戌 丁酉 癸卯');
    expect(res.bazi.qianli.dayMaster).toBe('丁');
    expect(res.bazi.qianli.strengthCategory).toBe('身强');
    // 原书明确喜酉金、癸水
    const xiAll = [...res.bazi.qianli.yongShen, ...res.bazi.qianli.xiangShen, ...res.bazi.qianli.xiShen];
    expect(xiAll.some((e) => e === '金' || e === '水')).toBe(true);
    expect(res.curve.points).toHaveLength(80);
  });

  it('韦千里自造：辛亥 辛卯 庚子 庚辰 — 春金失令，喜土金帮扶', () => {
    const wei = PRESET_CASES.find((c) => c.id === 'wei-qianli')!;
    const res = computeFullReading(wei.input);
    const gz = res.bazi.pillars.map((p) => p.ganZhi).join(' ');

    expect(gz).toBe('辛亥 辛卯 庚子 庚辰');
    expect(res.bazi.qianli.dayMaster).toBe('庚');
    expect(res.bazi.qianli.strengthCategory).toBe('身弱');
    const xiAll = [...res.bazi.qianli.yongShen, ...res.bazi.qianli.xiangShen];
    expect(xiAll.includes('土') || xiAll.includes('金')).toBe(true);
  });

  it('章太炎：戊辰 乙丑 癸卯 庚申 — 寒冬癸水，调候提示喜火', () => {
    const zhang = PRESET_CASES.find((c) => c.id === 'zhang-taiyan')!;
    const res = computeFullReading(zhang.input);
    const gz = res.bazi.pillars.map((p) => p.ganZhi).join(' ');

    expect(gz).toBe('戊辰 乙丑 癸卯 庚申');
    expect(res.bazi.qianli.dayMaster).toBe('癸');
    expect(res.bazi.qianli.tiaoHouTip).toContain('火');
  });
});

describe('早/晚子时流派与大运 7:3 权重校验', () => {
  it('supports both 韦千里 (23:00 next_day) and 朱傲骨 (same_day) Zi hour modes', () => {
    const base = {
      calendarType: 'solar' as const,
      year: 1990,
      month: 5,
      day: 15,
      hour: 23,
      minute: 30,
      gender: 'male' as const,
      longitude: 120,
      useTrueSolarTime: false,
    };

    const nextDay = calculateBazi({ ...base, ziHourMode: 'next_day' });
    const sameDay = calculateBazi({ ...base, ziHourMode: 'same_day' });

    expect(nextDay.pillars[2].ganZhi).not.toBe(sameDay.pillars[2].ganZhi);
    expect(nextDay.pillars[3].branch).toBe('子');
    expect(sameDay.pillars[3].branch).toBe('子');
  });

  it('applies 7:3 first-half and 3:7 second-half DaYun rules across 80-year life curve', () => {
    const mei = PRESET_CASES[0];
    const res = computeFullReading(mei.input);

    const firstHalfPts = res.curve.points.filter((p) => p.daYunHalf === '前五年(7干3支)');
    const secondHalfPts = res.curve.points.filter((p) => p.daYunHalf === '后五年(3干7支)');
    expect(firstHalfPts.length).toBeGreaterThan(20);
    expect(secondHalfPts.length).toBeGreaterThan(20);

    // Every point has bounded scores and classical citations
    for (const p of res.curve.points) {
      expect(p.totalScore).toBeGreaterThanOrEqual(15);
      expect(p.totalScore).toBeLessThanOrEqual(96);
      expect(p.citations.length).toBeGreaterThanOrEqual(2);
    }

    // Master prompt stays concise and token-friendly (both plain & classical)
    const promptClassical = generateMasterPrompt(res, res.curve.points[29], undefined, 'classical');
    const promptPlain = generateMasterPrompt(res, res.curve.points[29], undefined, 'plain');
    expect(promptClassical).toContain('千里命稿');
    expect(promptClassical).toContain('中国古代算命术');
    expect(promptClassical).toContain('紫微斗数');
    expect(promptClassical.length).toBeLessThan(3200);
    expect(promptPlain).toContain('通俗白话');
  });

  it('applies Book 2 司令用事, heavy-seal忌官杀, 旬空减力, and special disease diagnoses', () => {
    // 亥月立冬后第6天甲木偏印格（水印重、官杀并见、申寅冲、午未空亡）
    const res = computeFullReading({
      calendarType: 'solar',
      year: 2002,
      month: 11,
      day: 12,
      hour: 3,
      minute: 40,
      gender: 'female',
      longitude: 118.0,
      useTrueSolarTime: true,
      ziHourMode: 'next_day',
    });

    expect(res.bazi.pillars.map((p) => p.ganZhi).join(' ')).toBe('壬午 辛亥 甲申 丙寅');
    expect(res.bazi.solarTermDetail).toContain('立冬第6天');
    expect(res.bazi.solarTermDetail).toContain('戊土司令');
    expect(res.bazi.qianli.patternName).toBe('偏印格');
    expect(res.bazi.qianli.yongShen).toContain('火');
    expect(res.bazi.qianli.xiangShen).toContain('土');
    expect(res.bazi.qianli.jiShen).toContain('金'); // 印重为病，官杀金生水助忌
    expect(res.bazi.qianli.specialDiagnoses.some((d) => d.includes('官杀并见'))).toBe(true);
    expect(res.bazi.qianli.specialDiagnoses.some((d) => d.includes('生方'))).toBe(true);

    const p2026 = res.curve.points.find((p) => p.year === 2026)!;
    expect(p2026.clashNotes.some((n) => n.includes('旬空'))).toBe(true);
    expect(p2026.ziweiHighlights.some((h) => h.includes('陀罗'))).toBe(true);

    const p2027 = res.curve.points.find((p) => p.year === 2027)!;
    expect(p2027.clashNotes.some((n) => n.includes('天乙贵人'))).toBe(true);
    expect(p2027.totalScore).toBeGreaterThan(p2026.totalScore);

    // Smart birthplace resolver
    const geo1 = resolveBirthPlace('安徽省滁州市明光市苏巷镇');
    expect(geo1.matched).toBe(true);
    expect(geo1.longitude).toBe(118.0);
    const geo2 = resolveBirthPlace('四川省某县');
    expect(geo2.matched).toBe(true);
    expect(geo2.longitude).toBe(104.07);

    // 8-dimension causal analysis
    const dims = buildEightDimensions(res, p2026);
    expect(dims).toHaveLength(8);
    expect(dims.map((d) => d.title)).toEqual([
      '事业', '钱财', '感情', '亲情', '友情', '子女', '身体', '精神世界',
    ]);
    for (const d of dims) {
      expect(d.items.length).toBeGreaterThanOrEqual(2);
      for (const item of d.items) {
        expect(item.conclusion.length).toBeGreaterThan(5);
        expect(item.reason.length).toBeGreaterThan(5);
      }
    }
  });
});
