/**
 * Initialise the shared Express/Node compatibility app without awaiting a
 * Promise created by another Cloudflare request context.
 *
 * Cloudflare isolates may serve overlapping requests. A module-global Promise
 * cannot be safely awaited by a different request after its creator has ended.
 * The first request owns the initialisation Promise and registers it with
 * waitUntil; concurrent requests poll the shared state using their own timers
 * and request-owned Promise chains.
 */
export function createSharedInitializer({
  pollIntervalMs = 25,
  waitTimeoutMs = 25000,
} = {}) {
  let initialized = false;
  let initializing = false;
  let lastFailure = null;
  let generation = 0;

  return function runSharedInitialization(initialize, context) {
    if (initialized) return Promise.resolve(true);

    if (!initializing) {
      initializing = true;
      lastFailure = null;
      const currentGeneration = ++generation;
      const operation = Promise.resolve()
        .then(() => initialize())
        .then((result) => {
          if (generation === currentGeneration) initialized = true;
          return result ?? true;
        })
        .catch((error) => {
          if (generation === currentGeneration) {
            lastFailure = String(error?.message || error || "initialization_failed");
          }
          throw error;
        })
        .finally(() => {
          if (generation === currentGeneration) initializing = false;
        });

      if (context && typeof context.waitUntil === "function") {
        context.waitUntil(operation.then(
          () => undefined,
          () => undefined,
        ));
      }
      // This Promise is returned only to the request that created it.
      return operation;
    }

    // Never expose the creator's Promise to a different request. Poll only
    // primitive isolate state, so every continuation belongs to this request.
    return new Promise((resolve, reject) => {
      const startedAt = Date.now();
      const check = () => {
        if (initialized) {
          resolve(true);
          return;
        }
        if (!initializing) {
          if (lastFailure) {
            reject(new Error(lastFailure));
            return;
          }
          runSharedInitialization(initialize, context).then(resolve, reject);
          return;
        }
        if (Date.now() - startedAt >= waitTimeoutMs) {
          reject(new Error("Sonalit app initialisation is still in progress; retry the request"));
          return;
        }
        setTimeout(check, pollIntervalMs);
      };
      setTimeout(check, pollIntervalMs);
    });
  };
}
