import { WebTracerProvider } from '@opentelemetry/sdk-trace-web';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';
import { BatchSpanProcessor } from '@opentelemetry/sdk-trace-web';
import { Resource } from '@opentelemetry/resources';
import { ATTR_SERVICE_NAME } from '@opentelemetry/semantic-conventions';

export function initOtel(): void {
  if (import.meta.env['MODE'] === 'test') return;
  const endpoint = String(import.meta.env['VITE_OTEL_ENDPOINT'] ?? '').trim();
  // No OTLP receiver is provisioned on the retired .io endpoint. Keep tracing
  // opt-in until a verified collector endpoint is configured in the deployment.
  if (!endpoint) return;
  let parsed: URL;
  try {
    parsed = new URL(endpoint);
  } catch {
    return;
  }
  if (parsed.protocol !== 'https:' && !(import.meta.env.DEV && parsed.hostname === 'localhost')) return;
  const provider = new WebTracerProvider({
    resource: new Resource({ [ATTR_SERVICE_NAME]: 'sonalit-web' }),
    spanProcessors: [
      new BatchSpanProcessor(new OTLPTraceExporter({ url: endpoint })),
    ],
  });
  provider.register();
}
