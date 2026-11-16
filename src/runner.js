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

  // OpenAI-compatible endpoint
  if (provider === 'openai') {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) throw new Error('OPENAI_API_KEY environment variable is required');

    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: options.model || 'gpt-4o-mini',
        messages: [{ role: 'user', content: promptText }],
        temperature: options.temperature || 0.2
      })
    });

    const data = await res.json();
    const output = data.choices?.[0]?.message?.content || '';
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
