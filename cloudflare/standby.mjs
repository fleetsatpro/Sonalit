export function isStandby(env = {}) {
  const override = String(env.SONALIT_STANDBY_OVERRIDE ?? "").trim().toLowerCase();
  if (override === "true") return true;
  if (override === "false") return false;

  // Default closed. Only an explicit "false" in the legacy setting or the
  // separately managed override can release queue and cron processing.
  return String(env.SONALIT_STANDBY ?? "true").trim().toLowerCase() !== "false";
}
