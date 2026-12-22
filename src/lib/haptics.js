export function tapHaptic(device = globalThis) {
  if (device.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return false;
  if (typeof device.navigator?.vibrate !== 'function') return false;
  try {
    return device.navigator.vibrate(8);
  } catch {
    return false;
  }
}

export function handleTapFeedback(event) {
  const control = event.target?.closest?.('button, a[href], [role="button"], .reader-verse-card');
  if (!control || control.disabled || control.closest('[aria-disabled="true"]')) return;
  if (control.matches('.reader-verse-card') && !window.getSelection()?.isCollapsed) return;
  tapHaptic();
}
