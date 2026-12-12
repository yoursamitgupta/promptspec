import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { formatPrComment, runEvalGate } from '../src/index.js';

describe('ai-eval-gate (PromptSpec)', () => {
  it('passes when golden cases meet schema, accuracy, and latency thresholds', async () => {
    const report = await runEvalGate(
      {
        cases: [
          {
            id: 'ok-1',
            requireJson: true,
            requiredKeys: ['intent'],
            expectedKeywords: ['billing'],
            actualOutput: '{"intent":"billing"}',
            simulatedLatencyMs: 120,
          },
        ],
      },
      { minAccuracy: 0.9, maxP95Ms: 1000 },
    );
    assert.equal(report.gatePassed, true);
    assert.equal(report.accuracy, 1);
    assert.ok(formatPrComment(report).includes('PASS'));
  });

  it('blocks PR when broken prompt fails JSON schema or accuracy', async () => {
    const report = await runEvalGate(
      {
        cases: [
          {
            id: 'bad-1',
            requireJson: true,
            requiredKeys: ['intent'],
            expectedKeywords: ['refund'],
            actualOutput: 'not json',
            simulatedLatencyMs: 2100,
          },
        ],
      },
      { minAccuracy: 0.85, maxP95Ms: 1500 },
    );
    assert.equal(report.gatePassed, false);
    assert.equal(report.schemaPassRate, 0);
    assert.ok(formatPrComment(report).includes('FAIL (MERGE BLOCKED)'));
  });
});
