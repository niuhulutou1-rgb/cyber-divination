import type { LlmConfig } from './storage';

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

/**
 * 纯前端浏览器直连 OpenAI 兼容 / DeepSeek / Ollama SSE 流式客户端
 * 零服务端代理成本，API Key 仅存于用户本地浏览器
 */
export async function streamChatCompletion(
  config: LlmConfig,
  messages: ChatMessage[],
  onDelta: (chunk: string) => void,
  signal?: AbortSignal
): Promise<string> {
  const baseUrl = config.baseUrl.replace(/\/+$/, '');
  if (!baseUrl) {
    throw new Error('请先填写接口地址（Base URL）');
  }
  if (config.provider !== 'ollama' && !config.apiKey.trim()) {
    throw new Error('请先填写 API Key（仅保存在你的本地浏览器中）');
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (config.apiKey.trim()) {
    headers['Authorization'] = `Bearer ${config.apiKey.trim()}`;
  }

  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers,
    signal,
    body: JSON.stringify({
      model: config.model || 'deepseek-chat',
      messages,
      stream: true,
      temperature: 0.65,
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`请求失败 (${res.status})：${errText.slice(0, 200) || res.statusText}`);
  }

  const reader = res.body?.getReader();
  if (!reader) {
    throw new Error('当前环境不支持流式响应');
  }

  const decoder = new TextDecoder('utf-8');
  let buffer = '';
  let fullText = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line || !line.startsWith('data:')) continue;
      const data = line.slice(5).trim();
      if (data === '[DONE]') return fullText;
      try {
        const json = JSON.parse(data);
        const delta = json?.choices?.[0]?.delta?.content;
        if (typeof delta === 'string' && delta.length > 0) {
          fullText += delta;
          onDelta(delta);
        }
      } catch {
        // ignore partial json chunks
      }
    }
  }

  return fullText;
}
