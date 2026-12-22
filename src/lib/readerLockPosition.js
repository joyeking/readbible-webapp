function positionPercent(offset, availableSpace) {
  if (availableSpace <= 0) return 0;
  return Math.min(100, Math.max(0, (offset / availableSpace) * 100));
}

export function getLockPosition(area, button, left, top) {
  return {
    x: positionPercent(left - area.left, area.width - button.width),
    y: positionPercent(top - area.top, area.height - button.height),
  };
}
