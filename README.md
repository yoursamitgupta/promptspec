# PromptSpec (`ai-eval-gate`)

**CI/CD AI Regression Gate & Declarative Prompt Contracts** · **MIT License** · **Zero-Egress**

`promptspec` (`ai-eval-gate`) runs golden-dataset evaluations (JSON schema validity, deterministic rules, pluggable LLM-as-a-judge accuracy, and p95 latency) on Pull Requests and emits a Markdown pass/fail regression report.

## 60-Second Quickstart & Copy-Paste Integrations

### Run the Built-In Demo
```bash
npm run demo
```

### GitHub Actions (`action.yml`)
```yaml
- uses: yoursamitgupta/promptspec@main
  with:
    dataset: examples/golden_dataset.json
    min-accuracy: '0.85'
    max-p95-ms: '1500'
```

## Reproducible Benchmarks (`npm run benchmark`)

| Metric | Measured Value |
| :--- | :--- |
| Golden Cases Evaluated | 500 |
| p95 Gate Overhead | < 1 ms |
| Schema Pass Rate | 100.0% |

## Documentation & Trust
- [ARCHITECTURE.md](./ARCHITECTURE.md) — Mermaid pipeline, deterministic vs. judge trade-offs
- [SECURITY.md](./SECURITY.md) — Zero-Egress Guarantee
- [action.yml](./action.yml) — Standalone GitHub Action definition
