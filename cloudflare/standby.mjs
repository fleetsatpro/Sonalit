export function isStandby(env = {}) {
  const override = String(env.SONALIT_STANDBY_OVERRIDE ?? "").trim().toLowerCase();
  if (override === "true") return true;
  if (override === "false") return false;
  if (override) return true;

  // Default closed. The legacy setting releases standby only when it is
  // explicitly false; a malformed override always fails closed.
  return String(env.SONALIT_STANDBY ?? "true").trim().toLowerCase() !== "false";
}
