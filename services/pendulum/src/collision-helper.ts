// ✅ Collision math helpers
/**
 * Checks if two line segments intersect or are within a safety threshold distance.
 * Returns true if segments intersect or are close enough to indicate an imminent collision.
 * Accounts for bob radii when calculating safe distance.
 * @param p1 Start point of first segment
 * @param p2 End point of first segment
 * @param p3 Start point of second segment
 * @param p4 End point of second segment
 * @param radius1 Radius of bob at end of first segment (default: 0.1)
 * @param radius2 Radius of bob at end of second segment (default: 0.1)
 * @param safetyMargin Additional safety margin beyond radii (default: 0.05)
 * @returns true if segments intersect or are within safety threshold
 */
export function segmentsIntersect(
  p1: any,
  p2: any,
  p3: any,
  p4: any,
  radius1: number = 0.05,
  radius2: number = 0.05,
  safetyMargin: number = 0
): boolean {
  // Calculate safety threshold accounting for both bob radii
  const safetyThreshold = radius1 + radius2 + safetyMargin;

  // First check if segments currently intersect
  const d = (p4.y - p3.y) * (p2.x - p1.x) - (p4.x - p3.x) * (p2.y - p1.y);
  if (d !== 0) {
    const ua =
      ((p4.x - p3.x) * (p1.y - p3.y) - (p4.y - p3.y) * (p1.x - p3.x)) / d;
    const ub =
      ((p2.x - p1.x) * (p1.y - p3.y) - (p2.y - p1.y) * (p1.x - p3.x)) / d;
    if (ua >= 0 && ua <= 1 && ub >= 0 && ub <= 1) {
      return true; // Segments currently intersect
    }
  }

  // Check minimum distance between segments to prevent collision before it occurs
  // The distance must account for the radii of both bobs
  const minDistance = getMinDistanceBetweenSegments(p1, p2, p3, p4);
  return minDistance < safetyThreshold;
}

/**
 * Calculates the minimum distance between two line segments.
 * This helps detect imminent collisions before they actually occur.
 */
export function getMinDistanceBetweenSegments(
  p1: any,
  p2: any,
  p3: any,
  p4: any
): number {
  // Vector from p1 to p2
  const d1x = p2.x - p1.x;
  const d1y = p2.y - p1.y;
  // Vector from p3 to p4
  const d2x = p4.x - p3.x;
  const d2y = p4.y - p3.y;
  // Vector from p1 to p3
  const r1x = p1.x - p3.x;
  const r1y = p1.y - p3.y;

  const a = d1x * d1x + d1y * d1y;
  const e = d2x * d2x + d2y * d2y;
  const f = d2x * r1x + d2y * r1y;

  let s = 0;
  let t = 0;

  if (a < 1e-6) {
    // First segment is degenerate (zero length)
    s = 0;
  } else {
    const c = d1x * r1x + d1y * r1y;
    if (e < 1e-6) {
      // Second segment is degenerate (zero length)
      t = 0;
      s = Math.max(0, Math.min(1, -c / a));
    } else {
      const b = d1x * d2x + d1y * d2y;
      const denom = a * e - b * b;

      if (denom !== 0) {
        s = Math.max(0, Math.min(1, (b * f - c * e) / denom));
      } else {
        s = 0;
      }

      t = (b * s + f) / e;
      if (t < 0) {
        t = 0;
        s = Math.max(0, Math.min(1, -c / a));
      } else if (t > 1) {
        t = 1;
        s = Math.max(0, Math.min(1, (b - c) / a));
      }
    }
  }

  // Closest points on the segments
  const closest1 = {
    x: p1.x + s * d1x,
    y: p1.y + s * d1y,
  };
  const closest2 = {
    x: p3.x + t * d2x,
    y: p3.y + t * d2y,
  };

  // Distance between closest points
  const dx = closest1.x - closest2.x;
  const dy = closest1.y - closest2.y;
  return Math.sqrt(dx * dx + dy * dy);
}
