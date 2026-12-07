/**
 * Keeps a shared module-initialization promise alive in every request context
 * that awaits it. Cloudflare may cancel continuations owned by a completed
 * request unless the pending work is registered with that request's waitUntil.
 */
export function createSharedInitializer() {
  let pending = null;
  let initialized = false;

  return function runSharedInitialization(initialize, context) {
    if (initialized) return Promise.resolve(true);

    if (!pending) {
      pending = Promise.resolve()
        .then(() => initialize())
        .then((result) => {
          initialized = true;
          return result ?? true;
        })
        .catch((error) => {
          pending = null;
          throw error;
        });
    }

    const current = pending;
    if (context && typeof context.waitUntil === "function") {
      context.waitUntil(current.then(
        () => undefined,
        () => undefined,
      ));
    }
    return current;
  };
}
