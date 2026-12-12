# Architecture — PromptSpec (`ai-eval-gate`)

## System Overview

```mermaid
flowchart LR
    A[PR / CI Trigger] --> B[ai-eval-gate CLI / GitHub Action]
    B --> C[Golden Dataset Loader]
    C --> D[Deterministic Gate<br/>JSON Schema · Regex · Token Ceiling]
    D --> E[Semantic / LLM-as-Judge Gate<br/>Pluggable Rubric Scorer]
    E --> F[p95 Latency & Accuracy Aggregator]
    F -->|Pass >= Threshold| G[Exit 0 · PR Pass Comment]
    F -->|Fail < Threshold| H[Exit 1 · PR Regression Block]
```

## Deterministic vs. Probabilistic Trade-Offs
- **Deterministic contracts first:** JSON schema validation, required keys, forbidden substrings, and token ceilings run in `< 1ms` with zero flakiness.
- **LLM-as-a-judge second:** Only cases passing structural contracts are scored for semantic faithfulness/accuracy against golden answers, keeping CI fast and costs bounded.
- **PR Comment Reporter:** Generates a clean Markdown summary table (`Accuracy`, `Schema Pass Rate`, `p95 Latency`, `Regressions`) directly for GitHub Pull Requests.
