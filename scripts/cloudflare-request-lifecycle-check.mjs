import { createSharedInitializer } from "../cloudflare/requestLifecycle.mjs";

function assert(condition, message) {
  if (!condition) throw new Error(message);
  console.log("PASS:", message);
}

const shared = createSharedInitializer({ pollIntervalMs: 1, waitTimeoutMs: 1000 });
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
assert(firstWaits.length === 1, "initialising request registers its operation with waitUntil");
assert(secondWaits.length === 0, "concurrent request does not subscribe to another request's Promise");

await Promise.resolve();
assert(initializeCalls === 1, "concurrent requests do not duplicate initialization");
releaseInitialization();
const results = await Promise.all([first, second, ...firstWaits]);
assert(results[0] === true && results[1] === true, "each request observes successful initialization in its own context");

let warmWaitUntilCalls = 0;
const warm = await shared(async () => {
  throw new Error("warm initialization must not rerun");
}, { waitUntil() { warmWaitUntilCalls += 1; } });
assert(warm === true && warmWaitUntilCalls === 0, "ready isolate returns immediately without repeating initialization");

const retryable = createSharedInitializer({ pollIntervalMs: 1, waitTimeoutMs: 1000 });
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
assert(retried === true && attempts === 2, "failed initialization clears shared state and allows retry");

const concurrentFailure = createSharedInitializer({ pollIntervalMs: 1, waitTimeoutMs: 1000 });
let releaseFailure;
const failureGate = new Promise((resolve) => { releaseFailure = resolve; });
const failedFirst = concurrentFailure(async () => {
  await failureGate;
  throw new Error("shared initialisation failed");
}, { waitUntil() {} });
const failedSecond = concurrentFailure(async () => {
  throw new Error("must not execute twice");
}, { waitUntil() {} });
releaseFailure();
const failures = await Promise.allSettled([failedFirst, failedSecond]);
assert(failures.every((result) => result.status === "rejected"), "concurrent requests independently observe initialisation failure");

console.log("All Worker request-lifecycle checks passed.");
