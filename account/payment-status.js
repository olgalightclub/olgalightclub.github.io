// A payment-return URL starts a bounded status check, not an access grant.
// The caller must verify the exact, active entitlement for the current session.
export const FIRST_PRACTICE_SLUG = "proshchenie-i-prinyatie-roditeley";
const CHECK_INTERVAL = 3000;
const MAX_CHECKS = 10;

export function watchEntitlement({ check, isCurrent, onGranted, onTimeout,
  delay = CHECK_INTERVAL, maxChecks = MAX_CHECKS }) {
  let active = true, timer = null, remaining = maxChecks;
  function stop() {
    active = false;
    if (timer !== null) clearTimeout(timer);
    timer = null;
  }
  function current() {
    return active && isCurrent();
  }
  function schedule() {
    if (!current()) { stop(); return; }
    timer = setTimeout(tick, delay);
  }
  async function tick() {
    timer = null;
    if (!current()) { stop(); return; }
    --remaining;
    let granted = false;
    try { granted = await check(); } catch { /* A failed read is not confirmation. */ }
    if (!current()) { stop(); return; }
    if (granted === true) {
      stop();
      onGranted();
    } else if (remaining > 0) schedule();
    else {
      stop();
      onTimeout?.();
    }
  }
  schedule();
  return stop;
}
