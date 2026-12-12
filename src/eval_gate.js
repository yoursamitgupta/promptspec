/**
 * Golden-dataset AI Regression Gate (`ai-eval-gate`).
 * Evaluates schema validity, deterministic rules, pluggable LLM-as-a-judge accuracy,
 * and p95 latency against release thresholds, emitting a Markdown PR comment report.
 */

export function defaultRubricJudge(outputText, expectedKeywords = []) {
  if (!expectedKeywords || expectedKeywords.length === 0) return 1.0;
  const lower = String(outputText).toLowerCase();
  const hits = expectedKeywords.filter((kw) => lower.includes(String(kw).toLowerCase())).length;
  return hits / expectedKeywords.length;
}

export async function runEvalGate(dataset, options = {}) {
  const minAccuracy = options.minAccuracy ?? 0.85;
  const maxP95Ms = options.maxP95Ms ?? 1500;
  const judgeFn = options.judgeFn ?? defaultRubricJudge;

  const caseResults = [];
  const latencies = [];

  for (const item of dataset.cases ?? []) {
    const start = performance.now();
    const output = item.actualOutput ?? '';
    let schemaValid = true;
    const errors = [];

    if (item.requireJson) {
      try {
        const parsed = JSON.parse(output);
        for (const key of item.requiredKeys ?? []) {
          if (!(key in parsed)) {
            schemaValid = false;
            errors.push(`Missing required key: ${key}`);
          }
        }
      } catch {
        schemaValid = false;
        errors.push('Invalid JSON output');
      }
    }

    for (const forbidden of item.forbiddenPatterns ?? []) {
      if (new RegExp(forbidden, 'i').test(output)) {
        schemaValid = false;
        errors.push(`Matched forbidden pattern: ${forbidden}`);
      }
    }

    const judgeScore = await judgeFn(output, item.expectedKeywords ?? []);
    const latencyMs = item.simulatedLatencyMs ?? parseFloat((performance.now() - start).toFixed(2));
    latencies.push(latencyMs);

    const passed = schemaValid && judgeScore >= (item.minCaseScore ?? 0.7);
    caseResults.push({
      id: item.id,
      passed,
      schemaValid,
      judgeScore: parseFloat(judgeScore.toFixed(3)),
      latencyMs,
      errors,
    });
  }

  latencies.sort((a, b) => a - b);
  const p95LatencyMs = latencies.length > 0 ? latencies[Math.floor(latencies.length * 0.95)] : 0;
  const passedCount = caseResults.filter((c) => c.passed).length;
  const accuracy = caseResults.length > 0 ? passedCount / caseResults.length : 1;
  const schemaPassRate =
    caseResults.length > 0 ? caseResults.filter((c) => c.schemaValid).length / caseResults.length : 1;

  const gatePassed = accuracy >= minAccuracy && p95LatencyMs <= maxP95Ms;

  return {
    gatePassed,
    accuracy: parseFloat(accuracy.toFixed(4)),
    schemaPassRate: parseFloat(schemaPassRate.toFixed(4)),
    p95LatencyMs: parseFloat(p95LatencyMs.toFixed(2)),
    minAccuracy,
    maxP95Ms,
    totalCases: caseResults.length,
    passedCases: passedCount,
    failedCases: caseResults.filter((c) => !c.passed),
    caseResults,
  };
}

export function formatPrComment(report) {
  const statusBadge = report.gatePassed ? 'PASS' : 'FAIL (MERGE BLOCKED)';
  const rows = report.caseResults
    .map(
      (c) =>
        `| \`${c.id}\` | ${c.passed ? 'PASS' : 'FAIL'} | ${c.schemaValid ? 'OK' : 'INVALID'} | ${(c.judgeScore * 100).toFixed(0)}% | ${c.latencyMs} ms | ${c.errors.join('; ') || '—'} |`,
    )
    .join('\n');

  return [
    `## AI Eval Regression Gate — **${statusBadge}**`,
    '',
    `- **Accuracy:** ${(report.accuracy * 100).toFixed(1)}% (threshold: ${(report.minAccuracy * 100).toFixed(1)}%)`,
    `- **Schema Pass Rate:** ${(report.schemaPassRate * 100).toFixed(1)}%`,
    `- **p95 Latency:** ${report.p95LatencyMs} ms (limit: ${report.maxP95Ms} ms)`,
    '',
    '| Case ID | Status | Schema | Judge Score | Latency | Notes |',
    '| :--- | :--- | :--- | :--- | :--- | :--- |',
    rows,
  ].join('\n');
}
