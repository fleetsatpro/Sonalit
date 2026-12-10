const MODEL_CHAIN = [
  "@cf/deepseek-ai/deepseek-v4.1-flash-1017",
  "@cf/openai/gpt-oss-120b",
  "@cf/qwen/qwen3.8-27b",
  "@cf/zai-org/glm-5.3",
  "@cf/google/gemma-4-26b-a4b-it"
];
const MAX_BODY_BYTES = 1024 * 1024;
const MAX_TOKENS = 12000;
function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers }
  });
}
function constantTimeEqual(a, b) {
  a = String(a || ""); b = String(b || "");
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
function extractText(result) {
  const message = result?.choices?.[0]?.message;
  if (typeof message?.content === "string" && message.content.trim()) return message.content;
  if (Array.isArray(message?.content)) {
    const value = message.content.map(part => typeof part === "string" ? part : (part?.text || "")).join("\n");
    if (value.trim()) return value;
  }
  if (typeof result?.response === "string" && result.response.trim()) return result.response;
  if (typeof result?.output_text === "string" && result.output_text.trim()) return result.output_text;
  if (typeof result?.text === "string" && result.text.trim()) return result.text;
  return "";
}
function matchesJsonSchema(value, schema, depth = 0) {
  if (!schema || typeof schema !== "object") return true;
  if (depth > 24) return false;
  const type = schema.type;
  if (Array.isArray(schema.enum) && !schema.enum.some(item => JSON.stringify(item) === JSON.stringify(value))) return false;
  if (type === "object") {
    if (!value || typeof value !== "object" || Array.isArray(value)) return false;
    const properties = schema.properties && typeof schema.properties === "object" ? schema.properties : {};
    if (Array.isArray(schema.required) && !schema.required.every(key => Object.prototype.hasOwnProperty.call(value, key))) return false;
    if (schema.additionalProperties === false && Object.keys(value).some(key => !Object.prototype.hasOwnProperty.call(properties, key))) return false;
    for (const key of Object.keys(properties)) {
      if (Object.prototype.hasOwnProperty.call(value, key) && !matchesJsonSchema(value[key], properties[key], depth + 1)) return false;
    }
    return true;
  }
  if (type === "array") {
    if (!Array.isArray(value)) return false;
    if (Number.isInteger(schema.minItems) && value.length < schema.minItems) return false;
    if (Number.isInteger(schema.maxItems) && value.length > schema.maxItems) return false;
    return !schema.items || value.every(item => matchesJsonSchema(item, schema.items, depth + 1));
  }
  if (type === "string") {
    if (typeof value !== "string") return false;
    if (Number.isInteger(schema.minLength) && value.length < schema.minLength) return false;
    if (Number.isInteger(schema.maxLength) && value.length > schema.maxLength) return false;
    return true;
  }
  if (type === "integer") return Number.isInteger(value);
  if (type === "number") {
    return typeof value === "number" && Number.isFinite(value) &&
      !(Number.isFinite(schema.minimum) && value < schema.minimum) &&
      !(Number.isFinite(schema.maximum) && value > schema.maximum);
  }
  if (type === "boolean") return typeof value === "boolean";
  if (type === "null") return value === null;
  return true;
}
function hasUsableOutput(result, responseFormat) {
  const choice = result?.choices?.[0];
  const message = choice?.message;
  if (Array.isArray(message?.tool_calls) && message.tool_calls.length) return !responseFormat;
  const text = extractText(result);
  if (!text) return false;
  if (!responseFormat) return true;
  try {
    const fence = String.fromCharCode(96).repeat(3);
    const cleaned = text.trim().replace(new RegExp("^" + fence + "(?:json)?\\s*", "i"), "").replace(new RegExp("\\s*" + fence + "$"), "");
    const parsed = JSON.parse(cleaned);
    if (!parsed || typeof parsed !== "object") return false;
    const schema = responseFormat.type === "json_schema" ? responseFormat.json_schema?.schema : null;
    return schema ? matchesJsonSchema(parsed, schema) : true;
  } catch { return false; }
}
function normalizeCompletion(result, model, attempt) {
  if (result && Array.isArray(result.choices) && result.choices.length) {
    return { ...result, model, sonalit_ai: { provider: "cloudflare-workers-ai", model, fallback_index: attempt } };
  }
  const content = extractText(result);
  if (!content) throw new Error("empty_model_output");
  return {
    id: "sonalit-" + Date.now().toString(36),
    object: "chat.completion",
    created: Math.floor(Date.now() / 1000),
    model,
    choices: [{ index: 0, message: { role: "assistant", content }, finish_reason: "stop" }],
    usage: result?.usage || {},
    sonalit_ai: { provider: "cloudflare-workers-ai", model, fallback_index: attempt }
  };
}
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "GET" && url.pathname === "/health") {
      return json({ status: "ok", service: "sonalit-intel-ai-gateway", provider: "cloudflare-workers-ai", model_lanes: MODEL_CHAIN.length });
    }
    if (request.method !== "POST" || url.pathname !== "/v1/chat/completions") {
      return json({ error: { code: "not_found", message: "Not found" } }, 404);
    }
    const authorization = request.headers.get("authorization") || "";
    const expected = "Bearer " + String(env.SONALIT_AI_GATEWAY_TOKEN || "");
    if (!env.SONALIT_AI_GATEWAY_TOKEN || !constantTimeEqual(authorization, expected)) {
      return json({ error: { code: "unauthorized", message: "Unauthorized" } }, 401);
    }
    if (String(request.headers.get("x-sonalit-data-classification") || "").toLowerCase() !== "public") {
      return json({ error: { code: "classification_blocked", message: "This gateway accepts public-classified research only" } }, 403);
    }
    const declaredLength = Number(request.headers.get("content-length") || 0);
    if (declaredLength > MAX_BODY_BYTES) return json({ error: { code: "body_too_large", message: "Request too large" } }, 413);
    let body;
    try {
      const raw = await request.text();
      if (new TextEncoder().encode(raw).length > MAX_BODY_BYTES) return json({ error: { code: "body_too_large", message: "Request too large" } }, 413);
      body = JSON.parse(raw);
    } catch { return json({ error: { code: "invalid_json", message: "Invalid JSON body" } }, 400); }
    if (!Array.isArray(body?.messages) || body.messages.length === 0 || body.messages.length > 80) {
      return json({ error: { code: "invalid_messages", message: "A non-empty messages array is required" } }, 400);
    }
    const maxTokens = Math.max(64, Math.min(MAX_TOKENS, Math.floor(Number(body.max_tokens || body.max_completion_tokens || 6000))));
    const temperature = Number.isFinite(Number(body.temperature)) ? Math.max(0, Math.min(1.5, Number(body.temperature))) : 0.2;
    const topP = Number.isFinite(Number(body.top_p)) ? Math.max(0.05, Math.min(1, Number(body.top_p))) : 0.9;
    const responseFormat = body.response_format && ["json_object", "json_schema"].includes(body.response_format.type)
      ? body.response_format : undefined;
    if (responseFormat?.type === "json_schema" && !responseFormat.json_schema?.schema) {
      return json({ error: { code: "invalid_response_schema", message: "A JSON Schema is required for schema mode" } }, 400);
    }
    // Workers AI models consistently support JSON-object mode. Keep Sonalit's
    // stricter JSON Schema locally and validate every model result against it
    // before accepting the answer or moving to the next fallback.
    const modelResponseFormat = responseFormat ? { type: "json_object" } : undefined;
    const input = {
      messages: body.messages, max_tokens: maxTokens, temperature, top_p: topP,
      ...(modelResponseFormat ? { response_format: modelResponseFormat } : {}),
      ...(Array.isArray(body.tools) && body.tools.length ? { tools: body.tools, tool_choice: body.tool_choice || "auto" } : {})
    };
    const failures = [];
    for (let index = 0; index < MODEL_CHAIN.length; index += 1) {
      const model = MODEL_CHAIN[index];
      try {
        const inference = await env.AI.run(model, input);
        if (!hasUsableOutput(inference, responseFormat)) {
          failures.push({ model, reason: "invalid_or_empty_output" });
          continue;
        }
        const completion = normalizeCompletion(inference, model, index);
        return json(completion, 200, {
          "x-sonalit-ai-provider": "cloudflare-workers-ai",
          "x-sonalit-ai-model": model,
          "x-sonalit-ai-fallback-index": String(index)
        });
      } catch { failures.push({ model, reason: "inference_failed" }); }
    }
    return json({
      error: {
        code: "all_open_weight_models_unavailable",
        message: "All configured open-weight inference lanes failed or returned invalid output",
        attempted: failures.length
      }
    }, 503, { "retry-after": "30" });
  }
};