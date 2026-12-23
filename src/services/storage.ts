import type { BirthInput } from '../engine/types';

export interface SavedChartRecord {
  id: string;
  label: string;
  savedAt: string;
  input: BirthInput;
}

export interface LlmConfig {
  provider: 'deepseek' | 'openai' | 'openrouter' | 'ollama' | 'custom';
  baseUrl: string;
  apiKey: string;
  model: string;
}

const HISTORY_KEY = 'cyber_divination_history_v1';
const LLM_CONFIG_KEY = 'cyber_divination_llm_v1';

export const DEFAULT_LLM_CONFIG: LlmConfig = {
  provider: 'deepseek',
  baseUrl: 'https://api.deepseek.com/v1',
  apiKey: '',
  model: 'deepseek-chat',
};

export const LLM_PROVIDER_PRESETS: Record<
  LlmConfig['provider'],
  { name: string; baseUrl: string; model: string; hint: string }
> = {
  deepseek: {
    name: 'DeepSeek',
    baseUrl: 'https://api.deepseek.com/v1',
    model: 'deepseek-chat',
    hint: '性价比极高，单次八步评断约 ¥0.01',
  },
  openai: {
    name: 'OpenAI',
    baseUrl: 'https://api.openai.com/v1',
    model: 'gpt-4o-mini',
    hint: 'OpenAI 官方接口',
  },
  openrouter: {
    name: 'OpenRouter',
    baseUrl: 'https://openrouter.ai/api/v1',
    model: 'deepseek/deepseek-chat-v3-0324:free',
    hint: '聚合多家模型，含免费额度模型',
  },
  ollama: {
    name: '本地 Ollama（完全免费）',
    baseUrl: 'http://localhost:11434/v1',
    model: 'qwen2.5:7b',
    hint: '需本地运行 Ollama 且开启 CORS（OLLAMA_ORIGINS=*）',
  },
  custom: {
    name: '自定义 OpenAI 兼容接口',
    baseUrl: '',
    model: '',
    hint: '支持硅基流动、智谱、Kimi、通义等兼容接口',
  },
};

export function loadHistory(): SavedChartRecord[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveHistoryRecord(input: BirthInput, label: string): SavedChartRecord[] {
  const existing = loadHistory();
  const signature = `${input.calendarType}-${input.year}-${input.month}-${input.day}-${input.hour}-${input.minute}-${input.gender}-${input.longitude}`;
  const filtered = existing.filter((r) => r.id !== signature);
  const next: SavedChartRecord[] = [
    {
      id: signature,
      label,
      savedAt: new Date().toISOString(),
      input,
    },
    ...filtered,
  ].slice(0, 15);
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
  } catch {
    // ignore quota errors
  }
  return next;
}

export function deleteHistoryRecord(id: string): SavedChartRecord[] {
  const next = loadHistory().filter((r) => r.id !== id);
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function loadLlmConfig(): LlmConfig {
  try {
    const raw = localStorage.getItem(LLM_CONFIG_KEY);
    if (!raw) return DEFAULT_LLM_CONFIG;
    return { ...DEFAULT_LLM_CONFIG, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_LLM_CONFIG;
  }
}

export function saveLlmConfig(config: LlmConfig): void {
  try {
    localStorage.setItem(LLM_CONFIG_KEY, JSON.stringify(config));
  } catch {
    // ignore
  }
}
