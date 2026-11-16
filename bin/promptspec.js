#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';
import { runTestSpec } from '../src/runner.js';
import { formatReport } from '../src/reporters/terminal.js';

const args = process.argv.slice(2);

function showHelp() {
  console.log(`
PromptSpec - Declarative prompt contract and regression tester for CI/CD

Usage:
  npx promptspec <spec-file.json> [options]

Options:
  --provider <name>   Model provider: mock (default), openai
  --json              Output raw JSON test report
  -h, --help          Show help message

Examples:
  npx promptspec ./prompts/invoice.spec.json
  npx promptspec ./prompts/invoice.spec.json --provider mock
`);
}

if (args.includes('-h') || args.includes('--help') || args.length === 0) {
  showHelp();
  process.exit(args.length === 0 ? 1 : 0);
}

const isJson = args.includes('--json');
const targetFile = args.find(a => !a.startsWith('-'));

const providerIndex = args.indexOf('--provider');
const provider = providerIndex !== -1 ? args[providerIndex + 1] : 'mock';

if (!targetFile || !fs.existsSync(targetFile)) {
  console.error(`Error: Spec file not found: ${targetFile}`);
  process.exit(1);
}

let specs;
try {
  const content = fs.readFileSync(path.resolve(targetFile), 'utf-8');
  const parsed = JSON.parse(content);
  specs = Array.isArray(parsed) ? parsed : [parsed];
} catch (err) {
  console.error(`Error: Failed to parse spec JSON: ${err.message}`);
  process.exit(1);
}

async function main() {
  const results = [];
  for (const spec of specs) {
    const res = await runTestSpec(spec, { provider });
    results.push(res);
  }

  if (isJson) {
    console.log(JSON.stringify(results, null, 2));
    const allPassed = results.every(r => r.report.isPassed);
    process.exit(allPassed ? 0 : 1);
  }

  const report = formatReport(results);
  console.log(report.output);
  process.exit(report.allPassed ? 0 : 1);
}

main().catch(err => {
  console.error(`Execution failed: ${err.message}`);
  process.exit(1);
});
