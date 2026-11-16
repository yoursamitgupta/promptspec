/**
 * Assertion engine for validating LLM prompt outputs.
 */

export function runAssertions(output, assertions = {}, metadata = {}) {
  const results = [];

  function record(assertionName, passed, expected, actual, message) {
    results.push({
      assertion: assertionName,
      passed,
      expected,
      actual,
      message: passed ? `Passed: ${assertionName}` : (message || `Failed: ${assertionName}`)
    });
  }

  // 1. JSON validity check
  if ('json_valid' in assertions) {
    let parsed = null;
    let isValid = false;
    try {
      // Strip potential markdown code block wrappers
      const cleaned = output.replace(/^```(json)?\n/i, '').replace(/\n```$/, '').trim();
      parsed = JSON.parse(cleaned);
      isValid = true;
    } catch {
      isValid = false;
    }

    record(
      'json_valid',
      isValid === assertions.json_valid,
      assertions.json_valid,
      isValid,
      isValid ? 'Output parsed as valid JSON' : 'Output failed to parse as valid JSON'
    );

    // 2. JSON keys check (if valid JSON)
    if (isValid && assertions.has_keys && Array.isArray(assertions.has_keys)) {
      const keys = Object.keys(parsed);
      const missing = assertions.has_keys.filter(k => !(k in parsed));
      record(
        'has_keys',
        missing.length === 0,
        assertions.has_keys,
        keys,
        missing.length === 0
          ? `All required keys present (${assertions.has_keys.join(', ')})`
          : `Missing required JSON keys: ${missing.join(', ')}`
      );
    }
  }

  // 3. String contains check
  if (assertions.contains) {
    const targets = Array.isArray(assertions.contains) ? assertions.contains : [assertions.contains];
    for (const target of targets) {
      const passed = output.includes(target);
      record(
        'contains',
        passed,
        target,
        passed ? 'found' : 'not found',
        passed ? `Contains '${target}'` : `Output does not contain required substring: '${target}'`
      );
    }
  }

  // 4. String not_contains check (banned keywords / hallucinations)
  if (assertions.not_contains) {
    const targets = Array.isArray(assertions.not_contains) ? assertions.not_contains : [assertions.not_contains];
    for (const target of targets) {
      const passed = !output.includes(target);
      record(
        'not_contains',
        passed,
        `does not contain '${target}'`,
        passed ? 'absent' : 'present',
        passed ? `Correctly does not contain '${target}'` : `Output contains forbidden string: '${target}'`
      );
    }
  }

  // 5. Regular expression match
  if (assertions.matches_regex) {
    const regex = new RegExp(assertions.matches_regex);
    const passed = regex.test(output);
    record(
      'matches_regex',
      passed,
      assertions.matches_regex,
      output.slice(0, 40) + '...',
      passed ? `Matches pattern ${assertions.matches_regex}` : `Output failed regex match: ${assertions.matches_regex}`
    );
  }

  // 6. Token count ceiling
  if (assertions.max_tokens && metadata.estimatedTokens) {
    const passed = metadata.estimatedTokens <= assertions.max_tokens;
    record(
      'max_tokens',
      passed,
      `<=${assertions.max_tokens}`,
      metadata.estimatedTokens,
      passed
        ? `Token count within limit (${metadata.estimatedTokens} <= ${assertions.max_tokens})`
        : `Token count exceeded limit (${metadata.estimatedTokens} > ${assertions.max_tokens})`
    );
  }

  // 7. Latency ceiling
  if (assertions.max_latency_ms && metadata.latencyMs) {
    const passed = metadata.latencyMs <= assertions.max_latency_ms;
    record(
      'max_latency_ms',
      passed,
      `<=${assertions.max_latency_ms}ms`,
      `${metadata.latencyMs}ms`,
      passed
        ? `Latency within threshold (${metadata.latencyMs}ms <= ${assertions.max_latency_ms}ms)`
        : `Latency exceeded threshold (${metadata.latencyMs}ms > ${assertions.max_latency_ms}ms)`
    );
  }

  const failedCount = results.filter(r => !r.passed).length;

  return {
    results,
    passedCount: results.length - failedCount,
    failedCount,
    isPassed: failedCount === 0
  };
}
