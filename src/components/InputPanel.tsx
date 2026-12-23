import { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, MapPin, SlidersHorizontal, Sparkles, Trash2 } from 'lucide-react';
import { PRESET_CASES, resolveBirthPlace, type BirthInput } from '../engine';
import { TEXT, type Lang } from '../i18n/translations';
import type { SavedChartRecord } from '../services/storage';

interface InputPanelProps {
  lang: Lang;
  value: BirthInput;
  activePresetId: string | null;
  history: SavedChartRecord[];
  showHistory: boolean;
  onSubmit: (input: BirthInput, presetId?: string | null) => void;
  onDeleteHistory: (id: string) => void;
}

export function InputPanel({
  lang,
  value,
  activePresetId,
  history,
  showHistory,
  onSubmit,
  onDeleteHistory,
}: InputPanelProps) {
  const t = TEXT[lang];
  const [form, setForm] = useState<BirthInput>(value);
  const [placeText, setPlaceText] = useState<string>(value.cityName ?? '');
  const [manualLongitude, setManualLongitude] = useState<boolean>(false);
  const [showAdvanced, setShowAdvanced] = useState(false);

  const resolvedGeo = useMemo(() => resolveBirthPlace(placeText), [placeText]);

  const dateString = `${String(form.year).padStart(4, '0')}-${String(form.month).padStart(2, '0')}-${String(form.day).padStart(2, '0')}`;
  const timeString = `${String(form.hour).padStart(2, '0')}:${String(form.minute).padStart(2, '0')}`;

  const handleDateChange = (raw: string) => {
    const [y, m, d] = raw.split('-').map(Number);
    if (y && m && d) {
      setForm((prev) => ({ ...prev, year: y, month: m, day: d }));
    }
  };

  const handleTimeChange = (raw: string) => {
    const [h, min] = raw.split(':').map(Number);
    if (!Number.isNaN(h) && !Number.isNaN(min)) {
      setForm((prev) => ({ ...prev, hour: h, minute: min }));
    }
  };

  const handlePlaceChange = (raw: string) => {
    setPlaceText(raw);
    setManualLongitude(false);
    const geo = resolveBirthPlace(raw);
    setForm((prev) => ({
      ...prev,
      cityName: raw.trim() || geo.label,
      longitude: geo.longitude,
      useTrueSolarTime: geo.matched ? true : prev.useTrueSolarTime,
    }));
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalInput: BirthInput = manualLongitude
      ? { ...form, cityName: placeText.trim() || `东经${form.longitude}°` }
      : {
          ...form,
          cityName: placeText.trim() || resolvedGeo.label,
          longitude: placeText.trim() ? resolvedGeo.longitude : form.longitude,
          useTrueSolarTime: placeText.trim() ? true : form.useTrueSolarTime,
        };
    onSubmit(finalInput, null);
  };

  const applyPreset = (presetId: string) => {
    const found = PRESET_CASES.find((p) => p.id === presetId);
    if (!found) return;
    setForm(found.input);
    setPlaceText(found.input.cityName ?? '');
    setManualLongitude(true);
    onSubmit(found.input, found.id);
  };

  const applyHistory = (rec: SavedChartRecord) => {
    setForm(rec.input);
    setPlaceText(rec.input.cityName ?? '');
    setManualLongitude(true);
    onSubmit(rec.input, null);
  };

  return (
    <section className="surface-card rounded-xl p-4 sm:p-5">
      <form onSubmit={handleFormSubmit} className="space-y-3.5">
        {/* 极简四项核心输入：姓名 · 出生时间 · 出生地 · 性别 + 开始排盘 */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12 lg:items-end">
          {/* 1. 姓名 */}
          <div className="lg:col-span-2">
            <label className="mb-1 block text-[11px] font-medium text-[var(--ink-muted)]">
              {lang === 'zh' ? '姓名' : 'Name'}
            </label>
            <input
              type="text"
              value={form.name ?? ''}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              placeholder={lang === 'zh' ? '输入姓名（可选）' : 'Name (Optional)'}
              className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-sm outline-none transition focus:border-[var(--ink-primary)]"
            />
          </div>

          {/* 2. 出生时间（含公历/农历极简切换） */}
          <div className="lg:col-span-4">
            <div className="mb-1 flex items-center justify-between">
              <label className="text-[11px] font-medium text-[var(--ink-muted)]">
                {lang === 'zh' ? '出生时间' : 'Birth Date & Time'}
              </label>
              <div className="inline-flex rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-0.5 text-[10px]">
                {(['solar', 'lunar'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setForm((p) => ({ ...p, calendarType: mode }))}
                    className={`rounded px-1.5 py-0.5 font-medium transition ${
                      form.calendarType === mode
                        ? 'bg-[var(--ink-primary)] text-[var(--bg-surface)]'
                        : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    {mode === 'solar' ? t.solar : t.lunar}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              <input
                type="date"
                min="1850-01-01"
                max="2060-12-31"
                value={dateString}
                onChange={(e) => handleDateChange(e.target.value)}
                className="font-mono-num col-span-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-2 text-sm outline-none transition focus:border-[var(--ink-primary)]"
              />
              <input
                type="time"
                value={timeString}
                onChange={(e) => handleTimeChange(e.target.value)}
                className="font-mono-num col-span-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2 py-2 text-sm outline-none transition focus:border-[var(--ink-primary)]"
              />
            </div>
          </div>

          {/* 3. 出生地（直接输入省市区县，自动识别经度并换算真太阳时） */}
          <div className="lg:col-span-3">
            <label className="mb-1 flex items-center justify-between text-[11px] font-medium text-[var(--ink-muted)]">
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3 w-3" />
                <span>{lang === 'zh' ? '出生地' : 'Birth Place'}</span>
              </span>
              {placeText.trim() && (
                <span className="font-mono-num text-[10px] text-[var(--accent-jade)]">
                  {resolvedGeo.matched
                    ? `${resolvedGeo.label} ${resolvedGeo.longitude}°E`
                    : `${form.longitude}°E`}
                </span>
              )}
            </label>
            <input
              type="text"
              value={placeText}
              onChange={(e) => handlePlaceChange(e.target.value)}
              placeholder={lang === 'zh' ? '例：安徽滁州明光 / 北京' : 'e.g. Beijing, Shanghai'}
              className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-sm outline-none transition focus:border-[var(--ink-primary)]"
            />
          </div>

          {/* 4. 性别 */}
          <div className="lg:col-span-1">
            <label className="mb-1 block text-[11px] font-medium text-[var(--ink-muted)]">
              {lang === 'zh' ? '性别' : 'Gender'}
            </label>
            <div className="grid grid-cols-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-0.5 text-xs">
              {(['male', 'female'] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, gender: g }))}
                  className={`rounded-md py-1.5 font-medium transition ${
                    form.gender === g
                      ? 'bg-[var(--ink-primary)] text-[var(--bg-surface)]'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  {g === 'male' ? (lang === 'zh' ? '男' : 'M') : lang === 'zh' ? '女' : 'F'}
                </button>
              ))}
            </div>
          </div>

          {/* 开始排盘按钮 */}
          <div className="lg:col-span-2">
            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[var(--ink-primary)] px-4 py-2 text-sm font-medium text-[var(--bg-surface)] transition hover:opacity-90 active:scale-[0.99]"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>{lang === 'zh' ? '开始排盘' : t.calculate}</span>
            </button>
          </div>
        </div>

        {/* 底部辅助条：经典命例 + 高级设置折叠 */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-3">
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="text-[var(--ink-muted)]">{t.presetsLabel}</span>
            {PRESET_CASES.map((p) => {
              const active = activePresetId === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => applyPreset(p.id)}
                  className={`rounded-full px-2.5 py-1 text-xs transition ${
                    active
                      ? 'bg-[var(--ink-primary)] text-[var(--bg-surface)]'
                      : 'subtle-chip text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  {lang === 'zh' ? p.name : p.nameEn}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setShowAdvanced((v) => !v)}
            className="inline-flex items-center gap-1 text-xs text-[var(--ink-muted)] transition hover:text-[var(--ink-primary)]"
          >
            <SlidersHorizontal className="h-3 w-3" />
            <span>{t.advanced}</span>
            {showAdvanced ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
          </button>
        </div>

        {/* 高级排盘流派设置（平时隐藏，保持界面极简） */}
        {showAdvanced && (
          <div className="grid grid-cols-1 gap-3 rounded-lg bg-[var(--bg-subtle)] p-3 text-xs sm:grid-cols-3">
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={form.useTrueSolarTime}
                onChange={(e) => setForm((p) => ({ ...p, useTrueSolarTime: e.target.checked }))}
                className="accent-[var(--ink-primary)]"
              />
              <span>
                {lang === 'zh' ? '启用真太阳时校正（自动按出生地经度）' : 'Enable True Solar Time'}
              </span>
            </label>

            <div className="flex items-center gap-2">
              <span className="shrink-0 text-[var(--ink-muted)]">
                {lang === 'zh' ? '手动东经(°)：' : 'Longitude (°E):'}
              </span>
              <input
                type="number"
                step="0.01"
                min="-180"
                max="180"
                value={form.longitude}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  if (!Number.isNaN(val)) {
                    setManualLongitude(true);
                    setForm((p) => ({ ...p, longitude: val }));
                  }
                }}
                className="font-mono-num w-24 rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-1 text-xs outline-none"
              />
            </div>

            {form.calendarType === 'lunar' && (
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={Boolean(form.isLeapMonth)}
                  onChange={(e) => setForm((p) => ({ ...p, isLeapMonth: e.target.checked }))}
                  className="accent-[var(--ink-primary)]"
                />
                <span>{lang === 'zh' ? '农历闰月' : 'Leap Lunar Month'}</span>
              </label>
            )}

            <div className="flex items-center gap-2 sm:col-span-3">
              <span className="shrink-0 text-[var(--ink-muted)]">
                {lang === 'zh' ? '晚子时(23-24点)：' : 'Late Zi Hour:'}
              </span>
              <select
                value={form.ziHourMode}
                onChange={(e) =>
                  setForm((p) => ({ ...p, ziHourMode: e.target.value as BirthInput['ziHourMode'] }))
                }
                className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-1 text-xs outline-none"
              >
                <option value="next_day">{t.ziNextDay}</option>
                <option value="same_day">{t.ziSameDay}</option>
              </select>
            </div>
          </div>
        )}
      </form>

      {/* 本地历史记录展开区 */}
      {showHistory && (
        <div className="mt-3 border-t border-[var(--border-hairline)] pt-3">
          <div className="mb-2 text-xs font-medium text-[var(--ink-muted)]">
            {lang === 'zh'
              ? '本地排盘历史（仅存浏览器 localStorage，永不上传）'
              : 'Local Chart History (stored only in your browser)'}
          </div>
          {history.length === 0 ? (
            <p className="text-xs text-[var(--ink-muted)]">
              {lang === 'zh' ? '暂无保存的排盘记录，提交一次自定义生辰后将自动保存。' : 'No saved charts yet.'}
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {history.map((rec) => (
                <div
                  key={rec.id}
                  className="subtle-chip inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs"
                >
                  <button
                    type="button"
                    onClick={() => applyHistory(rec)}
                    className="hover:underline"
                  >
                    {rec.label}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteHistory(rec.id)}
                    className="text-[var(--ink-muted)] hover:text-[var(--accent-seal)]"
                    aria-label="Delete"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
