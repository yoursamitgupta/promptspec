# PromptSpec (`ai-eval-gate`)

**Declarative prompt contracts and a CI/CD regression gate — so a "harmless" prompt tweak doesn't quietly break JSON parsing in production.**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Node.js >= 18](https://img.shields.io/badge/node-%3E%3D18-brightgreen.svg)](./package.json)
[![Zero Runtime Deps](https://img.shields.io/badge/runtime%20deps-0-success.svg)](./package.json)
[![Zero-Egress](https://img.shields.io/badge/egress-zero-informational.svg)](./SECURITY.md)

---

## The Problem

Code has unit tests, type checkers, and CI gates. Prompts usually have "I tried it twice in the playground and it looked fine."

Then someone edits two sentences in a system prompt, merges the PR, and an hour later your downstream parser is choking on `"Sorry! I am an AI and cannot format that as JSON right now."` while p95 latency quietly doubles.

`promptspec` (`ai-eval-gate`) treats prompts like versioned contracts. It runs deterministic structural checks first (JSON validity, required keys, regex, forbidden strings, token ceilings), layers on pluggable semantic/LLM-as-a-judge scoring and p95 latency gates, and posts a clean pass/fail Markdown report straight to your Pull Request.

---

## Measured Benchmarks (`npm run benchmark`)

| Metric | Measured Value |
| :--- | :--- |
| Golden Cases Evaluated | 500 |
| p95 Gate Overhead | **< 1 ms** |
| Schema Pass Rate | **100.0%** |

---

## 60-Second Quickstart

### 1. Simulate a Broken Prompt PR Locally

```bash
npm run demo
```

This runs `ai-eval-gate demo` against a built-in failing triage dataset and prints the exact Markdown PR regression table you get in CI.

### 2. Gate Pull Requests with GitHub Actions (`action.yml`)

```yaml
- uses: yoursamitgupta/promptspec@main
  with:
    dataset: examples/golden_dataset.json
    min-accuracy: '0.85'
    max-p95-ms: '1500'
```

### 3. Run the CLIs Directly

**Golden-Dataset Regression Gate (`ai-eval-gate`):**

```bash
npx ai-eval-gate gate examples/golden_dataset.json \
  --min-accuracy 0.85 \
  --max-p95-ms 1500
```

**Declarative Prompt Contract Runner (`promptspec`):**

```bash
npx promptspec examples/sample.spec.json --provider mock
npx promptspec examples/sample.spec.json --provider openai --json
```

### Run Tests & Benchmarks

```bash
npm test
npm run benchmark
```

---

## How It Works

```mermaid
flowchart LR
    A[PR / CI Trigger] --> B[ai-eval-gate CLI / GitHub Action]
    B --> C[Golden Dataset Loader]
    C --> D["Deterministic Gate (< 1ms)<br/>JSON Schema · Regex · Token Ceiling"]
    D --> E[Semantic / Pluggable Judge Gate]
    E --> F[p95 Latency & Accuracy Aggregator]
    F -->|Pass >= Threshold| G[Exit 0 · PR Pass Comment]
    F -->|Fail < Threshold| H[Exit 1 · PR Regression Block]
```

- **Deterministic Contracts First:** JSON schema validity, `has_keys`, `contains`, `not_contains`, `matches_regex`, and `max_tokens` run in `< 1 ms` with zero flakiness.
- **Pluggable Judge Second:** Only cases that survive structural contracts are scored for semantic accuracy against golden answers — keeping CI fast and costs bounded.
- **Latency & Accuracy Thresholds:** Enforces `--min-accuracy` and `--max-p95-ms`, exiting `0` on pass and `1` on regression so CI blocks bad merges automatically.
- **Zero Runtime Dependencies:** Ships as pure Node.js ESM (`>= 18`) with a standalone `action.yml` and `Dockerfile`.

---

## Documentation & Governance

- [ARCHITECTURE.md](./ARCHITECTURE.md) — Pipeline diagram and deterministic vs. judge trade-offs
- [SECURITY.md](./SECURITY.md) — Zero-Egress guarantee and security policy
- [action.yml](./action.yml) — Standalone GitHub Action definition
- [CONTRIBUTING.md](./CONTRIBUTING.md) — Contributing guidelines
- [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md) — Community standards
- [LICENSE](./LICENSE) — MIT License
