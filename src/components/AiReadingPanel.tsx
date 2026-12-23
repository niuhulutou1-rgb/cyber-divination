import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Send,
  Sparkles,
  Square,
} from 'lucide-react';
import {
  generateMasterPrompt,
  type FullReadingResult,
  type LifeCurvePoint,
  type PromptStyle,
} from '../engine';
import { TEXT, type Lang } from '../i18n/translations';
import { streamChatCompletion, type ChatMessage } from '../services/llm';
import {
  LLM_PROVIDER_PRESETS,
  loadLlmConfig,
  saveLlmConfig,
  type LlmConfig,
} from '../services/storage';

interface AiReadingPanelProps {
  lang: Lang;
  result: FullReadingResult;
  selectedPoint: LifeCurvePoint;
}

const TOPIC_PRESETS = [
  '完整八步评断与人生三段大势',
  '事业发展、财富格局与最佳发力期',
  '感情婚姻与人际合作节奏',
  '选中年份流年吉凶与避险建议',
];

export function AiReadingPanel({ lang, result, selectedPoint }: AiReadingPanelProps) {
  const t = TEXT[lang];
  const [tab, setTab] = useState<'free' | 'direct'>('free');
  const [promptStyle, setPromptStyle] = useState<PromptStyle>('plain');
  const [focusTopic, setFocusTopic] = useState(TOPIC_PRESETS[0]);
  const [copied, setCopied] = useState(false);
  const [showPromptPreview, setShowPromptPreview] = useState(false);

  // BYOK / Ollama state
  const [config, setConfig] = useState<LlmConfig>(() => loadLlmConfig());
  const [showKey, setShowKey] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [followUp, setFollowUp] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    abortRef.current?.abort();
    setMessages([]);
    setError(null);
    setStreaming(false);
  }, [result.bazi.solarText, result.input.gender]);

  const promptText = useMemo(
    () => generateMasterPrompt(result, selectedPoint, focusTopic, promptStyle),
    [result, selectedPoint, focusTopic, promptStyle]
  );

  const approxTokens = Math.round(promptText.length * 0.75);

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(promptText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setShowPromptPreview(true);
    }
  };

  const updateConfig = (patch: Partial<LlmConfig>) => {
    setConfig((prev) => {
      const next = { ...prev, ...patch };
      saveLlmConfig(next);
      return next;
    });
  };

  const handleProviderChange = (provider: LlmConfig['provider']) => {
    const preset = LLM_PROVIDER_PRESETS[provider];
    updateConfig({
      provider,
      baseUrl: preset.baseUrl || config.baseUrl,
      model: preset.model || config.model,
    });
  };

  const runStream = async (nextMessages: ChatMessage[]) => {
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;

    setError(null);
    setStreaming(true);
    setMessages([...nextMessages, { role: 'assistant', content: '' }]);

    try {
      await streamChatCompletion(
        config,
        nextMessages,
        (chunk) => {
          setMessages((prev) => {
            const copy = [...prev];
            const last = copy[copy.length - 1];
            if (last && last.role === 'assistant') {
              copy[copy.length - 1] = { ...last, content: last.content + chunk };
            }
            return copy;
          });
        },
        ctrl.signal
      );
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        setError((err as Error).message || '请求失败，请检查接口地址与 Key');
      }
    } finally {
      setStreaming(false);
    }
  };

  const handleStartReading = () => {
    const initial: ChatMessage[] = [{ role: 'user', content: promptText }];
    void runStream(initial);
  };

  const handleSendFollowUp = (e: React.FormEvent) => {
    e.preventDefault();
    const q = followUp.trim();
    if (!q || streaming) return;
    setFollowUp('');
    const next: ChatMessage[] = [...messages, { role: 'user', content: q }];
    void runStream(next);
  };

  const handleStop = () => {
    abortRef.current?.abort();
    setStreaming(false);
  };

  return (
    <section className="surface-card rounded-xl p-4 sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-base font-semibold tracking-tight font-serif-cn sm:text-lg">
            {t.aiTitle}
          </h2>
          <p className="mt-0.5 text-xs text-[var(--ink-muted)]">{t.aiSub}</p>
        </div>

        <div className="inline-flex rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setTab('free')}
            className={`rounded-md px-3 py-1.5 font-medium transition ${
              tab === 'free'
                ? 'bg-[var(--ink-primary)] text-[var(--bg-surface)]'
                : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
            }`}
          >
            {t.freeMode}
          </button>
          <button
            type="button"
            onClick={() => setTab('direct')}
            className={`rounded-md px-3 py-1.5 font-medium transition ${
              tab === 'direct'
                ? 'bg-[var(--ink-primary)] text-[var(--bg-surface)]'
                : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
            }`}
          >
            {t.directMode}
          </button>
        </div>
      </div>

      {/* 解盘风格 + 关注维度快选 */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs text-[var(--ink-muted)]">解盘侧重：</span>
          {TOPIC_PRESETS.map((topic) => (
            <button
              key={topic}
              type="button"
              onClick={() => setFocusTopic(topic)}
              className={`rounded-full px-2.5 py-1 text-xs transition ${
                focusTopic === topic
                  ? 'bg-[var(--ink-primary)] text-[var(--bg-surface)]'
                  : 'subtle-chip text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              }`}
            >
              {topic}
            </button>
          ))}
        </div>

        <div className="inline-flex items-center gap-1 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-0.5 text-[11px]">
          <button
            type="button"
            onClick={() => setPromptStyle('plain')}
            className={`rounded-full px-2.5 py-0.5 font-medium transition ${
              promptStyle === 'plain'
                ? 'bg-[var(--ink-primary)] text-[var(--bg-surface)]'
                : 'text-[var(--ink-secondary)]'
            }`}
          >
            通俗白话版
          </button>
          <button
            type="button"
            onClick={() => setPromptStyle('classical')}
            className={`rounded-full px-2.5 py-0.5 font-medium transition ${
              promptStyle === 'classical'
                ? 'bg-[var(--ink-primary)] text-[var(--bg-surface)]'
                : 'text-[var(--ink-secondary)]'
            }`}
          >
            专业古籍版
          </button>
        </div>
      </div>

      {tab === 'free' ? (
        <div className="mt-4 space-y-3">
          <div className="flex flex-col gap-3 rounded-lg bg-[var(--bg-subtle)] p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1 text-xs">
              <div className="font-medium text-[var(--ink-primary)]">
                已按《千里命稿·评断篇》八步程序 + 紫微双盘自动压缩编排
              </div>
              <div className="text-[var(--ink-secondary)]">
                约 <span className="font-mono-num font-medium">{approxTokens}</span> Tokens（已含{' '}
                {selectedPoint.year} 年聚焦）· 复制后直接粘贴至 DeepSeek / ChatGPT / Kimi / 豆包即可免费解读
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => setShowPromptPreview((v) => !v)}
                className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium text-[var(--ink-secondary)] transition hover:text-[var(--ink-primary)]"
              >
                {showPromptPreview ? '收起预览' : '预览内容'}
              </button>
              <button
                type="button"
                onClick={handleCopyPrompt}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--ink-primary)] px-4 py-2 text-xs font-medium text-[var(--bg-surface)] transition hover:opacity-90"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copied ? t.copied : t.copyPrompt}</span>
              </button>
            </div>
          </div>

          {showPromptPreview && (
            <pre className="max-h-72 overflow-auto rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5 text-xs leading-relaxed whitespace-pre-wrap text-[var(--ink-secondary)]">
              {promptText}
            </pre>
          )}
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          {/* BYOK / Ollama 配置栏 */}
          <div className="grid grid-cols-1 gap-2.5 rounded-lg bg-[var(--bg-subtle)] p-3.5 text-xs sm:grid-cols-4">
            <div>
              <label className="mb-1 block text-[11px] text-[var(--ink-muted)]">服务商</label>
              <select
                value={config.provider}
                onChange={(e) => handleProviderChange(e.target.value as LlmConfig['provider'])}
                className="w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 outline-none"
              >
                {Object.entries(LLM_PROVIDER_PRESETS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] text-[var(--ink-muted)]">Base URL</label>
              <input
                type="text"
                value={config.baseUrl}
                onChange={(e) => updateConfig({ baseUrl: e.target.value })}
                placeholder="https://api.deepseek.com/v1"
                className="font-mono-num w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] text-[var(--ink-muted)]">模型名称</label>
              <input
                type="text"
                value={config.model}
                onChange={(e) => updateConfig({ model: e.target.value })}
                placeholder="deepseek-chat"
                className="font-mono-num w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 outline-none"
              />
            </div>

            <div>
              <label className="mb-1 flex items-center gap-1 text-[11px] text-[var(--ink-muted)]">
                <KeyRound className="h-3 w-3" />
                <span>API Key（仅存本地）</span>
              </label>
              <div className="relative">
                <input
                  type={showKey ? 'text' : 'password'}
                  value={config.apiKey}
                  onChange={(e) => updateConfig({ apiKey: e.target.value })}
                  placeholder={config.provider === 'ollama' ? 'Ollama 无需填写' : 'sk-...'}
                  className="font-mono-num w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] py-1.5 pr-7 pl-2.5 outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowKey((v) => !v)}
                  className="absolute top-1/2 right-2 -translate-y-1/2 text-[var(--ink-muted)]"
                  aria-label="Toggle API key visibility"
                >
                  {showKey ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 sm:col-span-4">
              <span className="text-[11px] text-[var(--ink-muted)]">
                {LLM_PROVIDER_PRESETS[config.provider].hint} · 浏览器直连，开发者不经过也不存储你的密钥
              </span>
              <div className="flex items-center gap-2">
                {streaming ? (
                  <button
                    type="button"
                    onClick={handleStop}
                    className="inline-flex items-center gap-1 rounded-md border border-[var(--accent-seal)] px-3 py-1.5 text-xs font-medium text-[var(--accent-seal)]"
                  >
                    <Square className="h-3 w-3" />
                    <span>停止生成</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleStartReading}
                    className="inline-flex items-center gap-1.5 rounded-md bg-[var(--ink-primary)] px-3.5 py-1.5 text-xs font-medium text-[var(--bg-surface)] transition hover:opacity-90"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>开始八步深度解盘</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {error && (
            <div className="rounded-lg border border-[var(--accent-seal)]/40 bg-[var(--accent-seal)]/5 px-3.5 py-2.5 text-xs text-[var(--accent-seal)]">
              {error}
            </div>
          )}

          {/* 对话流输出区 */}
          {messages.length > 0 && (
            <div className="space-y-3">
              {messages.map((m, idx) => {
                // 隐藏首条冗长系统级排盘 Prompt，仅展示用户后续追问与 AI 回答
                if (idx === 0 && m.role === 'user') return null;
                return (
                  <div
                    key={idx}
                    className={`rounded-lg p-4 text-sm leading-relaxed ${
                      m.role === 'user'
                        ? 'ml-auto max-w-2xl bg-[var(--ink-primary)] text-[var(--bg-surface)]'
                        : 'border border-[var(--border-hairline)] bg-[var(--bg-canvas)] whitespace-pre-wrap text-[var(--ink-primary)]'
                    }`}
                  >
                    {m.content || (streaming ? '推演中...' : '')}
                  </div>
                );
              })}

              {/* 多轮追问输入框 */}
              <form onSubmit={handleSendFollowUp} className="flex gap-2">
                <input
                  type="text"
                  value={followUp}
                  onChange={(e) => setFollowUp(e.target.value)}
                  disabled={streaming}
                  placeholder="继续追问（例如：我 35 岁那步大运适合创业还是稳守？）"
                  className="flex-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm outline-none focus:border-[var(--ink-primary)]"
                />
                <button
                  type="submit"
                  disabled={streaming || !followUp.trim()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--ink-primary)] px-4 py-2 text-xs font-medium text-[var(--bg-surface)] disabled:opacity-40"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>追问</span>
                </button>
              </form>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
