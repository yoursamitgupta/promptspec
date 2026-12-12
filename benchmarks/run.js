import { runEvalGate } from '../src/eval_gate.js';

const CASES = Array.from({ length: 500 }, (_, i) => ({
  id: `case-${i}`,
  requireJson: true,
  requiredKeys: ['intent', 'confidence'],
  expectedKeywords: ['support', 'resolved'],
  actualOutput: JSON.stringify({ intent: 'support', confidence: 0.96, summary: 'Issue resolved' }),
}));

async function run() {
  const start = performance.now();
  const report = await runEvalGate({ cases: CASES }, { minAccuracy: 0.95, maxP95Ms: 50 });
  const totalMs = (performance.now() - start).toFixed(2);
  const rssMb = (process.memoryUsage().rss / (1024 * 1024)).toFixed(1);

  console.log('| Metric | Measured Value |');
  console.log('| :--- | :--- |');
  console.log(`| Golden Cases Evaluated | ${report.totalCases} |`);
  console.log(`| Total Suite Time | ${totalMs} ms |`);
  console.log(`| p95 Gate Overhead | ${report.p95LatencyMs} ms |`);
  console.log(`| Memory Footprint (RSS) | ${rssMb} MB |`);
  console.log(`| Schema Pass Rate | ${(report.schemaPassRate * 100).toFixed(1)}% |`);
}

run();
