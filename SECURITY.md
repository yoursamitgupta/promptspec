# Security Policy & Zero-Egress Guarantee

## Zero-Egress Guarantee
`promptspec` (`ai-eval-gate`) runs **100% locally or inside your CI/CD runner**:
- **Zero hidden telemetry:** No evaluation inputs, golden datasets, or model outputs are sent to any third-party analytics endpoint.
- **Deterministic-first gating:** Schema, regex, token-ceiling, and latency checks execute locally in-process without network calls.
- **Opt-in LLM-as-a-judge:** External judge calls only occur if you explicitly configure a judge endpoint/API key in your own CI secrets.

## Reporting a Vulnerability
Please report security issues privately to **32707843+yoursamitgupta@users.noreply.github.com**.
