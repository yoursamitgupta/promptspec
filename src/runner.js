import { runAssertions } from './assertions.js';

export async function executePrompt(promptText, options = {}) {
  const provider = options.provider || 'mock';
  const startTime = Date.now();

  // If a mock output or offline fixture is supplied
  if (provider === 'mock' || options.mockResponse) {
    const output = options.mockResponse || '{"status": "success", "result": "mock output"}';
    const latencyMs = Date.now() - startTime + 5;
    const estimatedTokens = Math.max(1, Math.round(output.length / 4));
    return { output, latencyMs, estimatedTokens };
  }

  // LocalFoundry / Ollama / custom OpenAI-compatible local endpoint
  if (provider === 'localfoundry' || provider === 'ollama') {
    const endpoint =
      options.endpoint ||
      process.env.LOCALFOUNDRY_URL ||
      process.env.OPENAI_BASE_URL ||
      'http://127.0.0.1:8090/v1/chat/completions';
    const messages = [];
    if (options.systemPrompt) {
      messages.push({ role: 'system', content: options.systemPrompt });
    }
    messages.push({ role: 'user', content: promptText });

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-forge-vce': 'off'
      },
      body: JSON.stringify({
        model: options.model || process.env.LOCALFOUNDRY_MODEL || 'qwen2.5:3b',
        messages,
        temperature: options.temperature ?? 0.1,
        max_tokens: options.maxTokens || 256
      })
    });
    if (!res.ok) {
      const detail = await res.text().catch(() => '');
      throw new Error(`LocalFoundry endpoint returned HTTP ${res.status}: ${detail.slice(0, 160)}`);
    }
    const data = await res.json();
    const msg = data.choices?.[0]?.message || {};
    const output = (msg.content || msg.reasoning || '').trim();
    const latencyMs = Date.now() - startTime;
    const estimatedTokens = data.usage?.total_tokens || Math.max(1, Math.round(output.length / 4));
    return { output, latencyMs, estimatedTokens };
  }

  // OpenAI-compatible endpoint
  if (provider === 'openai') {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) throw new Error('OPENAI_API_KEY environment variable is required');
    const endpoint = process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1/chat/completions';
    const messages = [];
    if (options.systemPrompt) {
      messages.push({ role: 'system', content: options.systemPrompt });
    }
    messages.push({ role: 'user', content: promptText });

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: options.model || 'gpt-4o-mini',
        messages,
        temperature: options.temperature || 0.2
      })
    });
    if (!res.ok) {
      throw new Error(`OpenAI endpoint returned HTTP ${res.status}`);
    }
    const data = await res.json();
    const msg = data.choices?.[0]?.message || {};
    const output = (msg.content || msg.reasoning || '').trim();
    const latencyMs = Date.now() - startTime;
    const estimatedTokens = data.usage?.total_tokens || Math.round(output.length / 4);
    return { output, latencyMs, estimatedTokens };
  }

  // Fallback for custom or unsupported provider
  throw new Error(`Provider '${provider}' not supported or API key missing.`);
}

export async function runTestSpec(spec, options = {}) {
  const prompt = spec.prompt || '';
  const assertions = spec.assert || {};

  const execution = await executePrompt(prompt, {
    ...options,
    provider: spec.provider || options.provider,
    model: spec.model || options.model,
    systemPrompt: spec.systemPrompt || options.systemPrompt,
    endpoint: spec.endpoint || options.endpoint,
    mockResponse: spec.mockResponse
  });

  const assertionReport = runAssertions(execution.output, assertions, {
    latencyMs: execution.latencyMs,
    estimatedTokens: execution.estimatedTokens
  });

  return {
    name: spec.name || 'Unnamed Prompt Spec',
    prompt,
    output: execution.output,
    latencyMs: execution.latencyMs,
    estimatedTokens: execution.estimatedTokens,
    report: assertionReport
  };
}
