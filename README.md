# PromptSpec

Declarative prompt contract and regression testing for LLM pipelines and CI/CD.

## Usage

```bash
npx promptspec ./examples/sample.spec.json
```

## Features

- Zero runtime dependencies
- Validates JSON output schemas (`json_valid`, `has_keys`)
- Substring & keyword assertions (`contains`, `not_contains`)
- Regex matching (`matches_regex`)
- Latency and token ceiling verification (`max_tokens`, `max_latency_ms`)
- Offline mock mode for deterministic CI builds

## License

MIT (c) Amit Gupta
