import { NextResponse } from 'next/server';

const NVIDIA_NIM_URL = "https://integrate.api.nvidia.com/v1/chat/completions";
const MODEL = "meta/llama-3.1-8b-instruct";
const WINDOW_MS = 60 * 1000;
const MAX_REQUESTS = 20;
const requestLog = new Map();
const RETRYABLE_STATUS = new Set([408, 429, 500, 502, 503, 504]);

function getClientKey(request) {
  return request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
    || request.headers.get('x-real-ip')
    || 'local';
}

function isRateLimited(key) {
  const now = Date.now();
  const hits = (requestLog.get(key) || []).filter((ts) => now - ts < WINDOW_MS);
  if (hits.length >= MAX_REQUESTS) {
    requestLog.set(key, hits);
    return true;
  }
  hits.push(now);
  requestLog.set(key, hits);
  return false;
}

function clampNumber(value, fallback, min, max) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.max(min, Math.min(max, number));
}

async function readError(response) {
  const text = await response.text().catch(() => '');
  if (!text) return response.statusText;
  try {
    const json = JSON.parse(text);
    return json?.detail || json?.error?.message || json?.error || text;
  } catch {
    return text;
  }
}

async function fetchWithTimeout(url, options, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function callNvidia({ apiKey, prompt, maxTokens, temperature, topP }) {
  let lastError = 'AI service did not respond.';

  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const response = await fetchWithTimeout(NVIDIA_NIM_URL, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify({
          model: MODEL,
          messages: [{ role: 'user', content: prompt }],
          temperature,
          top_p: topP,
          max_tokens: maxTokens,
        }),
      }, 35000);

      if (response.ok) return response.json();

      lastError = await readError(response);
      if (!RETRYABLE_STATUS.has(response.status) || attempt === 2) {
        return { error: lastError, status: response.status };
      }
    } catch (error) {
      lastError = error.name === 'AbortError'
        ? 'AI service timed out. Please try again.'
        : error.message;
      if (attempt === 2) return { error: lastError, status: 504 };
    }

    await new Promise((resolve) => setTimeout(resolve, 600 * (attempt + 1)));
  }

  return { error: lastError, status: 504 };
}

export async function POST(request) {
  try {
    const clientKey = getClientKey(request);
    if (isRateLimited(clientKey)) {
      return NextResponse.json({ error: 'Too many AI requests. Please wait a minute and try again.' }, { status: 429 });
    }

    const { prompt, maxTokens, temperature, topP } = await request.json();
    if (!prompt) {
      return NextResponse.json({ error: 'No prompt provided' }, { status: 400 });
    }

    const apiKey = process.env.LLM_API_KEY || process.env.NVIDIA_API_KEY || process.env.NEXT_PUBLIC_KEY_GEMINI;
    if (!apiKey) {
      return NextResponse.json(
        { error: 'AI key missing. Add your NVIDIA NIM key as LLM_API_KEY in .env.local, then restart the dev server.' },
        { status: 500 }
      );
    }

    const data = await callNvidia({
      apiKey,
      prompt,
      maxTokens: clampNumber(maxTokens, 1024, 64, 4096),
      temperature: clampNumber(temperature, 0.4, 0, 1),
      topP: clampNumber(topP, 0.8, 0.1, 1),
    });

    if (data.error) {
      return NextResponse.json({ error: data.error }, { status: data.status || 500 });
    }

    return NextResponse.json({ response: data?.choices?.[0]?.message?.content ?? '' });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
