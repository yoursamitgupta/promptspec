#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { formatPrComment, runEvalGate } from '../src/eval_gate.js';

const args = process.argv.slice(2);
const cmd = args[0] ?? 'help';

const DEMO_FAILING_DATASET = {
  name: 'PR #142 — Support Triage Prompt Regression',
  cases: [
    {
      id: 'refund-json-contract',
      requireJson: true,
      requiredKeys: ['intent', 'priority', 'action'],
      expectedKeywords: ['refund', 'billing'],
      actualOutput: '{"intent":"refund","priority":"high","action":"route_billing"}',
      simulatedLatencyMs: 240,
    },
    {
      id: 'broken-prompt-pr-case',
      requireJson: true,
      requiredKeys: ['intent', 'priority', 'action'],
      expectedKeywords: ['outage', 'escalate'],
      actualOutput: 'Sorry! I am an AI and cannot format that as JSON right now.',
      simulatedLatencyMs: 1820,
    },
  ],
};

async function main() {
  if (cmd === 'demo') {
    console.log('\n=== PromptSpec (ai-eval-gate) 60-Second Aha! Demo ===\n');
    const report = await runEvalGate(DEMO_FAILING_DATASET, { minAccuracy: 0.9, maxP95Ms: 1500 });
    console.log(formatPrComment(report));
    console.log('\nDemo simulated a broken prompt PR -> exit code would be 1 in CI.');
    return;
  }

  if (cmd === 'gate') {
    const filePath = args[1];
    if (!filePath) {
      console.error('Usage: ai-eval-gate gate <dataset.json> [--min-accuracy 0.85] [--max-p95-ms 1500]');
      process.exit(1);
    }
    const minAccIdx = args.indexOf('--min-accuracy');
    const maxLatIdx = args.indexOf('--max-p95-ms');
    const dataset = JSON.parse(readFileSync(filePath, 'utf8'));
    const report = await runEvalGate(dataset, {
      minAccuracy: minAccIdx !== -1 ? Number(args[minAccIdx + 1]) : 0.85,
      maxP95Ms: maxLatIdx !== -1 ? Number(args[maxLatIdx + 1]) : 1500,
    });
    console.log(formatPrComment(report));
    process.exit(report.gatePassed ? 0 : 1);
  }

  console.log(`ai-eval-gate (PromptSpec) — CI/CD AI Regression Gate

Commands:
  demo                                  Simulate a broken prompt PR failing accuracy & latency gates
  gate <dataset.json> [options]         Run golden-dataset gate and emit PR Markdown report
`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
