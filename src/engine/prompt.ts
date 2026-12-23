import type { FullReadingResult, LifeCurvePoint } from './types';

export type PromptStyle = 'plain' | 'classical';

/**
 * 生成极致压缩、严格基于《千里命稿》+《中国古代算命术》+ 紫微斗数十二宫全盘的专家 Prompt
 * 支持「通俗白话版 (plain)」与「专业古籍版 (classical)」双风格
 */
export function generateMasterPrompt(
  result: FullReadingResult,
  selectedPoint?: LifeCurvePoint,
  focusTopic?: string,
  style: PromptStyle = 'plain'
): string {
  const { input, bazi, ziwei, curve } = result;
  const q = bazi.qianli;

  const pillarsCompact = bazi.pillars
    .map(
      (p) =>
        `${p.label}:${p.ganZhi}[${p.stemTenGod}|藏:${p.hiddenStems.map((h) => h.stem + '(' + h.tenGod + ')').join(',')}|${p.twelveStage}|${p.naYin}${p.shenSha.length ? '|' + p.shenSha.join('/') : ''}]`
    )
    .join('\n');

  const daYunCompact = bazi.daYunList
    .map(
      (d) =>
        `${d.startAge}-${d.endAge}岁(${d.startYear}-${d.endYear}) ${d.ganZhi}[${d.stemTenGod}/${d.branchTenGod}] 前5:${d.firstHalfScore}/后5:${d.secondHalfScore}(${d.rating})`
    )
    .join(' | ');

  const relationsCompact =
    q.relations.length > 0
      ? q.relations
          .slice(0, 7)
          .map((r) => `${r.type}(${r.participants.join('')})`)
          .join('、')
      : '无显著刑冲合害';

  const diagnosesCompact =
    q.specialDiagnoses.length > 0
      ? `\n原局病药诊断：\n- ${q.specialDiagnoses.join('\n- ')}`
      : '';

  // 传递全部紫微十二宫（含父母、兄弟、交友、田宅、疾厄），确保家人/朋友/健康/事业/感情无遗漏
  const ziweiCompact = ziwei.palaces
    .map((p) => {
      const maj = p.majorStars
        .map((s) => `${s.name}${s.brightness ?? ''}${s.mutagen ? '(化' + s.mutagen + ')' : ''}`)
        .join(',');
      const min = p.minorStars
        .filter((s) =>
          [
            '左辅', '右弼', '文昌', '文曲', '天魁', '天钺', '禄存', '天马',
            '擎羊', '陀罗', '火星', '铃星', '地空', '地劫',
          ].includes(s.name)
        )
        .map((s) => s.name)
        .join(',');
      return `${p.name}${p.isBodyPalace ? '(身)' : ''}[${p.heavenlyStem}${p.earthlyBranch}|大限${p.decadalRange[0]}-${p.decadalRange[1]}]:主[${maj || '空'}] 辅[${min || '-'}]`;
    })
    .join('\n');

  const peaksText = curve.peakYears
    .map((p) => `${p.year}年(${p.age}岁,${p.ganZhi},${p.totalScore}分)`)
    .join('、');
  const valleysText = curve.valleyYears
    .map((p) => `${p.year}年(${p.age}岁,${p.ganZhi},${p.totalScore}分)`)
    .join('、');

  const selectedYearBlock = selectedPoint
    ? `\n【重点关注年份】\n${selectedPoint.year}年（${selectedPoint.age}虚岁，流年${selectedPoint.ganZhi}，大运${selectedPoint.daYunGanZhi}·${selectedPoint.daYunHalf}）\n双盘评分：综合${selectedPoint.totalScore}（八字${selectedPoint.baziScore} / 紫微${selectedPoint.ziweiScore}）| 关系：${selectedPoint.daYunLiuNianRelation}\n八字细则：${selectedPoint.clashNotes.join('；') || '无强烈冲克'}\n紫微细则：${selectedPoint.ziweiHighlights.join('；')}`
    : '';

  const topicLine = focusTopic ? `\n【命主最关心的问题】\n${focusTopic}` : '';

  const outputInstruction =
    style === 'plain'
      ? `【输出风格要求：通俗白话 · 句句附原因 · 客观不吹捧】
1. 尽量用通俗大白话描述现实画面，**但每一条判断都必须紧跟「因为命盘遇到了什么」的具体原因**，严格采用「【结论/具体表现】—— 原因：命盘遇到（具体干支/十神/冲合/空亡或紫微宫位星曜），按《千里命稿》/《中国古代算命术》/紫微四化代表……」的结构，让用户看得明明白白，绝不说没来由的空话；
2. 必须完整覆盖以下 8 个维度，好话坏话一起说（严禁报喜不报忧）：
   - 事业（行业方向、职场状态、近 3 年与中晚年节奏）
   - 钱财（赚钱逻辑、储蓄与房产、进财与避坑年）
   - 感情（伴侣特征、相处痛点、动婚与关键年份）
   - 亲情（与父母相处模式、同辈与原生家庭托举）
   - 友情（社交圈质量、外出贵人与防口舌年份）
   - 子女（缘分深浅、孩子气质、晚育与相处）
   - 身体（先天底子、薄弱脏腑系统与调候保养）
   - 精神世界（内在矛盾、情绪内耗来源与安顿之道）。`
      : `【输出风格要求：严格遵循《千里命稿·评断篇》八步程序 + 《中国古代算命术》古籍互参】
请坚持原局定调不摇摆，**每条断语均须明确给出「结论 + 命理成因（遇到了哪一干支/十神/合冲/空亡或哪一紫微星曜四化 + 古籍依据）」**，按以下八步严谨评断：
1. 强弱、节气司令与寒暖调候
2. 格局成败与原局病药（复核官杀/合冲/空亡细节）
3. 用神、相神与喜忌确立
4. 人生大运与运势曲线三段总论（结合大运前5年7:3/后5年3:7权重与紫微大限）
5. 重点流年深度推演${selectedPoint ? `（精断${selectedPoint.year}年）` : '（精断近三年与高峰/低谷年）'}
6. 感情、亲情与子女（八字六亲与女命/男命法 × 紫微夫妻/父母/兄弟/田宅/子女合参）
7. 事业、钱财、友情与身体（结合用神择业与脏腑调候 × 紫微官禄/财帛/仆役/疾厄）
8. 精神世界与趋吉避凶的 3 条理性建议（遵循《中国古代算命术》“事在人为”精神）。`;

  return `你是一位精通韦千里《千里命稿》、洪丕谟/姜玉珍《中国古代算命术》与紫微斗数十二宫合参的命理学者。
请严格基于以下已经过真太阳时与两书算法校验的客观双盘数据进行分析（禁止自行重排干支或编造星曜），坚持依据命盘原则客观立论。

【命主基础】
性别：${input.gender === 'male' ? '乾造（男）' : '坤造（女）'} | 校准公历：${bazi.solarText} | 农历：${bazi.lunarText}
节气司令：${bazi.solarTermDetail}
起运：${bazi.daYunDirection}，${bazi.startDaYunDetail} | 日空亡：${bazi.dayKongWang.join('')}

【八字原局（《千里命稿》+《中国古代算命术》引擎校验）】
${pillarsCompact}
五行占比：木${q.elementScores.木}% 火${q.elementScores.火}% 土${q.elementScores.土}% 金${q.elementScores.金}% 水${q.elementScores.水}%
强弱：${q.dayMaster}日主生${bazi.pillars[1].branch}月(${q.seasonState})，强弱分${q.strengthScore}/100（${q.strengthLevel}·${q.strengthCategory}），气候${q.climateStatus}
格局：${q.patternType}·${q.patternName}（${q.patternBasis}）
用神/相神：用[${q.yongShen.join(',')}] 相[${q.xiangShen.join(',')}] | 喜[${q.xiShen.join(',')}] 忌[${q.jiShen.join(',') || '中和动态调候'}]
刑冲合害（力量序）：${relationsCompact}${diagnosesCompact}

【八字大运（前五年7干3支 / 后五年3干7支）】
${daYunCompact}

【紫微斗数十二宫全盘】
五行局：${ziwei.fiveElementsClass} | 命主：${ziwei.soulStar} | 身主：${ziwei.bodyStar}
${ziweiCompact}

【1-80岁人生运势曲线概览】
全周期均分：${curve.averageScore} | 代表高峰年：${peaksText} | 代表蛰伏年：${valleysText}${selectedYearBlock}${topicLine}

${outputInstruction}`;
}
