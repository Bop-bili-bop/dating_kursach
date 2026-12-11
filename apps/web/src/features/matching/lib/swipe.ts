export function swipeDecision(
  deltaX: number,
  deltaY: number,
  cardWidth: number,
) {
  const threshold = Math.min(120, Math.max(72, cardWidth * 0.25));
  if (Math.abs(deltaX) < threshold || Math.abs(deltaX) <= Math.abs(deltaY)) {
    return null;
  }
  return deltaX > 0 ? "like" : "pass";
}
