import { createSharedInitializer } from "../cloudflare/requestLifecycle.mjs";

function assert(condition, message) {
  if (!condition) throw new Error(message);
  console.log("PASS:", message);
}

const shared = createSharedInitializer();
let initializeCalls = 0;
let releaseInitialization;
const initGate = new Promise((resolve) => { releaseInitialization = resolve; });
const firstWaits = [];
const secondWaits = [];

const first = shared(async () => {
  initializeCalls += 1;
  await initGate;
  return true;
}, { waitUntil(promise) { firstWaits.push(promise); } });

const second = shared(async () => {
  initializeCalls += 1;
  return true;
}, { waitUntil(promise) { secondWaits.push(promise); } });

assert(initializeCalls === 0, "shared initialization starts asynchronously");
assert(firstWaits.length === 1, "first request registers shared initialization with waitUntil");
assert(secondWaits.length === 1, "concurrent request registers shared initialization with waitUntil");

await Promise.resolve();
assert(initializeCalls === 1, "concurrent requests share one initialization operation");
releaseInitialization();
const results = await Promise.all([first, second, ...firstWaits, ...secondWaits]);
assert(results[0] === true && results[1] === true, "all request contexts observe successful initialization");

let warmWaitUntilCalls = 0;
const warm = await shared(async () => {
  throw new Error("warm initialization must not rerun");
}, { waitUntil() { warmWaitUntilCalls += 1; } });
assert(warm === true && warmWaitUntilCalls === 0, "ready isolate returns immediately without repeating initialization");

const retryable = createSharedInitializer();
let attempts = 0;
try {
  await retryable(async () => {
    attempts += 1;
    throw new Error("expected first-attempt failure");
  }, { waitUntil() {} });
} catch (error) {
  assert(error.message === "expected first-attempt failure", "initialization failure is propagated to its caller");
}
const retried = await retryable(async () => {
  attempts += 1;
  return true;
}, { waitUntil() {} });
assert(retried === true && attempts === 2, "failed initialization clears the shared promise and allows retry");

console.log("All Worker request-lifecycle checks passed.");
