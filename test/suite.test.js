import test from 'node:test';
import assert from 'node:assert';
import { runAssertions } from '../src/assertions.js';
import { runTestSpec } from '../src/runner.js';

test('validates json_valid and has_keys assertions', () => {
  const jsonOutput = '{"order_id": "12345", "amount": 99.99, "currency": "USD"}';
  const assertions = {
    json_valid: true,
    has_keys: ['order_id', 'amount', 'currency']
  };

  const report = runAssertions(jsonOutput, assertions);
  assert.strictEqual(report.isPassed, true);
  assert.strictEqual(report.failedCount, 0);
});

test('catches missing JSON keys and forbidden keywords', () => {
  const badOutput = '{"order_id": "12345", "error": "hallucination detected"}';
  const assertions = {
    json_valid: true,
    has_keys: ['order_id', 'amount'], // missing amount
    not_contains: 'hallucination'     // has hallucination
  };

  const report = runAssertions(badOutput, assertions);
  assert.strictEqual(report.isPassed, false);
  assert.strictEqual(report.failedCount, 2);
});

test('enforces token ceiling and latency limits', () => {
  const output = 'Short answer';
  const report = runAssertions(output, { max_tokens: 100, max_latency_ms: 500 }, { estimatedTokens: 25, latencyMs: 120 });
  assert.strictEqual(report.isPassed, true);
});

test('executes end-to-end test spec with mock response', async () => {
  const spec = {
    name: 'Invoice Extractor Prompt Spec',
    prompt: 'Extract details from invoice text',
    mockResponse: '{"vendor": "Acme Corp", "total": 450.00}',
    assert: {
      json_valid: true,
      has_keys: ['vendor', 'total'],
      contains: 'Acme Corp'
    }
  };

  const result = await runTestSpec(spec, { provider: 'mock' });
  assert.strictEqual(result.report.isPassed, true);
  assert.strictEqual(result.report.failedCount, 0);
});
