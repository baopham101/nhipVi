export function keyboardOverlap(
  top: number,
  height: number,
  keyboardTop?: number,
) {
  if (keyboardTop === undefined || keyboardTop <= 0) return 0;
  return Math.max(0, Math.min(height, top + height - keyboardTop));
}

export function inputScrollTarget(
  offset: number,
  viewport: number,
  top: number,
  height: number,
) {
  const bottom = top + height + 12;
  if (bottom > viewport)
    return Math.max(0, offset + Math.min(top, bottom - viewport));
  if (top < 12) return Math.max(0, offset + top - 12);
  return offset;
}
