# Sonalit Intel Hub — Open-weight AI gateway

This Worker provides Sonalit's internal, OpenAI-compatible inference endpoint for public-classified intelligence research and editorial tasks.

## Endpoint

- Health: `GET /health`
- Chat completions: `POST /v1/chat/completions`
- Runtime URL: `https://sonalit-intel-ai-gateway.griffinonyari.workers.dev`

The completions route requires both:
- `Authorization: Bearer <SONALIT_AI_GATEWAY_TOKEN>`
- `x-sonalit-data-classification: public`

The same randomly generated secret is stored as a Cloudflare secret binding on this gateway and on the Sonalit API Worker. The value is intentionally not committed to source control or returned by management APIs.

## Open-weight model fallback chain

1. `@cf/deepseek-ai/deepseek-v4.1-flash-1017`
2. `@cf/openai/gpt-oss-120b`
3. `@cf/qwen/qwen3.8-27b`
4. `@cf/zai-org/glm-5.3`
5. `@cf/google/gemma-4-26b-a4b-it`

The gateway attempts models sequentially. A provider error, empty completion, invalid JSON, or JSON that fails the supplied schema (required fields, nested object/array types, and additional-property rules) advances to the next model. The gateway asks models for JSON-object mode and enforces the original JSON Schema itself because model support for provider-specific schema modes varies. Exhaustion returns HTTP 503; it never substitutes fabricated evidence or bypasses Sonalit's publication quality gates.

## Data and safety boundary

This gateway accepts **public-classified** material only. Requests without the public classification header are rejected. It does not receive API keys for Anthropic, OpenAI, OpenRouter, Gemini, or other paid model providers. It does not perform web research by itself; Sonalit's existing research pipeline assembles and fetches attributed public evidence, then passes those evidence packets to the model for analysis.

## Deployment configuration

`wrangler.jsonc` declares the Workers AI binding as `AI`. Configure `SONALIT_AI_GATEWAY_TOKEN` as a Cloudflare secret binding for both the gateway Worker and the Sonalit API Worker. Never put the token in this repository, a plain-text Worker variable, a Vercel client-side variable, or a log.

Workers AI inference is usage-priced. Monitor account usage and model availability; avoid synthetic production probes that consume inference quota.
