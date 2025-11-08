/**
 * Unified pendulum type containing both configuration and computed values.
 * All pendulum-related data in one place for easier readability.
 */
export interface PendulumState {
  // Core physics configuration (required)
  angle: number;
  pivotX: number;
  length: number;
  radius: number;
  // Computed values (optional, set by physics simulation)
  x?: number;
  y?: number;
  // Server-level metadata (optional, not used in physics)
  mass: number;
  neighbours: string[];
  // Collision detection (optional, set by collision detection system)
  hasCollision?: boolean;
}

/**
 * @deprecated Use PendulumState instead. Kept for backwards compatibility.
 */
export type PendulumConfig = PendulumState;
