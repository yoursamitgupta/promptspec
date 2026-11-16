/**
 * Formats test results into a clean, Jest-like terminal output.
 */

export function formatReport(testResults) {
  const lines = ['\nPromptSpec Test Execution Report\n'];
  let passedSuites = 0;
  let failedSuites = 0;
  let totalAssertions = 0;
  let passedAssertions = 0;

  for (const test of testResults) {
    const isPass = test.report.isPassed;
    const badge = isPass ? ' PASS ' : ' FAIL ';
    lines.push(` ${badge} ${test.name} (${test.latencyMs}ms, ~${test.estimatedTokens} tokens)`);

    for (const res of test.report.results) {
      totalAssertions++;
      if (res.passed) {
        passedAssertions++;
        lines.push(`    ✔ ${res.message}`);
      } else {
        lines.push(`    ✖ ${res.message}`);
      }
    }

    if (isPass) {
      passedSuites++;
    } else {
      failedSuites++;
      lines.push(`\n    Output preview:\n    ${test.output.slice(0, 120)}...\n`);
    }
  }

  lines.push('\n----------------------------------------');
  lines.push(`Test Suites: ${passedSuites} passed, ${failedSuites} failed, ${testResults.length} total`);
  lines.push(`Assertions:  ${passedAssertions} passed, ${totalAssertions - passedAssertions} failed, ${totalAssertions} total`);

  return {
    output: lines.join('\n'),
    allPassed: failedSuites === 0
  };
}
