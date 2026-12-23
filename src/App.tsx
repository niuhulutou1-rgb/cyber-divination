import { useEffect, useMemo, useState } from 'react';
import {
  buildEightDimensions,
  computeFullReading,
  PRESET_CASES,
  type BirthInput,
} from './engine';
import { TEXT, type Lang } from './i18n/translations';
import {
  deleteHistoryRecord,
  loadHistory,
  saveHistoryRecord,
  type SavedChartRecord,
} from './services/storage';
import { AiReadingPanel } from './components/AiReadingPanel';
import { BaziBoard } from './components/BaziBoard';
import { EightDimensionsPanel } from './components/EightDimensionsPanel';
import { Header } from './components/Header';
import { InputPanel } from './components/InputPanel';
import { LifeCurveChart } from './components/LifeCurveChart';
import { ShareCardModal } from './components/ShareCardModal';
import { YearDetailCard } from './components/YearDetailCard';
import { ZiweiBoard } from './components/ZiweiBoard';

function pickInitialAge(birthYear: number, peakAge?: number): number {
  const nowYear = new Date().getFullYear();
  const currAge = nowYear - birthYear + 1;
  if (currAge >= 1 && currAge <= 80) return currAge;
  return peakAge ?? 30;
}

export default function App() {
  const [lang, setLang] = useState<Lang>('zh');
  const [dark, setDark] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
  });

  const [input, setInput] = useState<BirthInput>(PRESET_CASES[0].input);
  const [activePresetId, setActivePresetId] = useState<string | null>(PRESET_CASES[0].id);
  const [history, setHistory] = useState<SavedChartRecord[]>(() => loadHistory());
  const [showHistory, setShowHistory] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);

  const result = useMemo(() => computeFullReading(input), [input]);

  const [selectedAge, setSelectedAge] = useState<number>(() =>
    pickInitialAge(result.bazi.trueSolarTime.adjustedDate.year, result.curve.peakYears[0]?.age)
  );

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
  }, [dark]);

  const selectedPoint =
    result.curve.points.find((p) => p.age === selectedAge) ?? result.curve.points[0];
  const selectedZiweiYear = result.ziwei.yearlyMap[selectedPoint.year];
  const activePreset = PRESET_CASES.find((p) => p.id === activePresetId);
  const eightDimensions = useMemo(
    () => buildEightDimensions(result, selectedPoint),
    [result, selectedPoint]
  );

  const handleSubmit = (nextInput: BirthInput, presetId: string | null = null) => {
    setInput(nextInput);
    setActivePresetId(presetId);

    const nextRes = computeFullReading(nextInput);
    setSelectedAge(
      pickInitialAge(
        nextRes.bazi.trueSolarTime.adjustedDate.year,
        nextRes.curve.peakYears[0]?.age
      )
    );

    if (!presetId) {
      const label = `${nextInput.name || nextRes.bazi.pillars[2].ganZhi + '日主'} (${nextInput.year}-${nextInput.month}-${nextInput.day})`;
      setHistory(saveHistoryRecord(nextInput, label));
    }
  };

  const handleDeleteHistory = (id: string) => {
    setHistory(deleteHistoryRecord(id));
  };

  const t = TEXT[lang];

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)] transition-colors">
      <Header
        lang={lang}
        dark={dark}
        historyCount={history.length}
        onToggleLang={() => setLang((l) => (l === 'zh' ? 'en' : 'zh'))}
        onToggleDark={() => setDark((d) => !d)}
        onOpenShare={() => setShowShareModal(true)}
        onToggleHistory={() => setShowHistory((v) => !v)}
      />

      <main className="mx-auto max-w-6xl space-y-5 px-4 py-6 sm:px-6 sm:py-8">
        {/* 极简导语 + 经典命例注记 */}
        <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
          <p className="text-xs text-[var(--ink-secondary)] sm:text-sm">{t.tagline}</p>
          {activePreset && (
            <span className="text-xs text-[var(--ink-muted)]">{activePreset.sourceNote}</span>
          )}
        </div>

        {/* 1. 极简生辰输入条 */}
        <InputPanel
          lang={lang}
          value={input}
          activePresetId={activePresetId}
          history={history}
          showHistory={showHistory}
          onSubmit={handleSubmit}
          onDeleteHistory={handleDeleteHistory}
        />

        {/* 2. 核心主角：0–80 岁人生运势曲线 */}
        <LifeCurveChart
          lang={lang}
          curve={result.curve}
          daYunList={result.bazi.daYunList}
          selectedAge={selectedPoint.age}
          onSelectAge={setSelectedAge}
        />

        {/* 3. 选中年份的实时联动详情与古籍依据 */}
        <YearDetailCard
          lang={lang}
          point={selectedPoint}
          ziweiYear={selectedZiweiYear}
        />

        {/* 4. 八大人生维度详批（事业/钱财/感情/亲情/友情/子女/身体/精神世界，句句附原因） */}
        <EightDimensionsPanel lang={lang} dimensions={eightDimensions} />

        {/* 5. 八字四柱与《千里命稿》定量诊断 */}
        <BaziBoard
          lang={lang}
          bazi={result.bazi}
          selectedPoint={selectedPoint}
          onSelectAge={setSelectedAge}
        />

        {/* 5. 紫微斗数十二宫传统方盘（同步大限/流年与三方四正） */}
        <ZiweiBoard
          lang={lang}
          ziwei={result.ziwei}
          ziweiYear={selectedZiweiYear}
        />

        {/* 6. 零成本 AI 八步评断解盘 */}
        <AiReadingPanel
          lang={lang}
          result={result}
          selectedPoint={selectedPoint}
        />
      </main>

      <footer className="mt-10 border-t border-[var(--border-hairline)] py-6 text-center text-xs text-[var(--ink-muted)]">
        <div className="mx-auto max-w-6xl px-4">{t.footerNote}</div>
      </footer>

      <ShareCardModal
        open={showShareModal}
        result={result}
        selectedPoint={selectedPoint}
        onClose={() => setShowShareModal(false)}
      />
    </div>
  );
}
