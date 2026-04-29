/**
 * Small LLM client backed by NVIDIA NIM / Llama 3.1.
 */

const NVIDIA_NIM_URL = "https://integrate.api.nvidia.com/v1/chat/completions";
const MODEL = "meta/llama-3.1-8b-instruct"; // Fast Llama-3.1 8B — ~5-8x faster than 70B

function getApiKey() {
  return process.env.LLM_API_KEY || process.env.NVIDIA_API_KEY || process.env.NEXT_PUBLIC_KEY_GEMINI;
}

/**
 * Sends a single message to NVIDIA NIM and returns the text response.
 * @param {string} userMessage
 * @returns {Promise<string>}
 */
async function sendToOpenRouter(userMessage, options = {}) {
  // If called from the browser, proxy through internal API to bypass CORS
  if (typeof window !== "undefined") {
    const proxyRes = await fetch("/api/llm", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        prompt: userMessage,
        maxTokens: options.maxTokens,
        temperature: options.temperature,
        topP: options.topP,
      }),
    });

    if (!proxyRes.ok) {
      const errorData = await proxyRes.json().catch(() => ({}));
      throw new Error(`Proxy error: ${errorData?.error || proxyRes.statusText}`);
    }

    const data = await proxyRes.json();
    return data.response;
  }

  // Server-side Direct Fetch
  const apiKey = getApiKey();

  if (!apiKey) {
    throw new Error("NVIDIA API key not found. Set LLM_API_KEY in .env.local");
  }

  const response = await fetch(NVIDIA_NIM_URL, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "Accept": "application/json",
    },
    body: JSON.stringify({
      model: MODEL,
      messages: [
        {
          role: "user",
          content: userMessage,
        },
      ],
      temperature: options.temperature ?? 0.4,
      top_p: options.topP ?? 0.8,
      max_tokens: options.maxTokens ?? 1024,
    }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      `NVIDIA API error ${response.status}: ${errorData?.error?.message || response.statusText}`
    );
  }

  const data = await response.json();
  const text = data?.choices?.[0]?.message?.content ?? "";
  return text;
}

/**
 * chatSession — tiny compatibility wrapper used across the app.
 * Usage: const result = await chatSession.sendMessage(prompt);
 *        const text = result.response.text();
 */
export const chatSession = {
  sendMessage: async (userMessage, options = {}) => {
    const text = await sendToOpenRouter(userMessage, options);
    return {
      response: {
        text: () => text,
      },
    };
  },
};
