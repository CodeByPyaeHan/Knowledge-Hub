export function vibrate(pattern = 10) {
  if (!navigator.vibrate) return;
  navigator.vibrate(pattern);
}
