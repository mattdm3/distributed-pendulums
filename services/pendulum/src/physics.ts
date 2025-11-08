import { PendulumState } from "./types";

// ========== CONSTANTS ==========
const GRAVITATIONAL_ACCELERATION = 9.81; // meters per second squared
const TIME_STEP = 0.016; // time step for physics calculations (60Hz)
const PIVOT_Y = 0; // pivotY is always 0 in physics coordinates

/**
 * Simple Pendulum Model:
 * θ̈ = -(g / L) * sin(θ)
 *
 * Mass cancels out in this model. A 10 kg and a 1 kg bob on identical strings swing at exactly the same frequency.
 *
 * Parameters:
 *  - length: affects frequency
 *  - angle: initial angular offset (radians)
 *  - mass: displayed only, not used in acceleration
 */
export class Pendulum {
  private state: PendulumState;
  private omega: number; // angular velocity
  private running: boolean;
  private readonly originalState: PendulumState;

  constructor(config: PendulumState) {
    const { length, angle, pivotX = 0, radius = 0.1 } = config;

    // Initialize unified state
    this.state = {
      angle,
      pivotX,
      length,
      radius,
      x: pivotX + length * Math.sin(angle),
      y: PIVOT_Y - length * Math.cos(angle), // pivotY is always 0
      mass: 1,
      neighbours: [],
    };

    // Store original state for reset (only set once at startup)
    this.originalState = { ...this.state };
    this.omega = 0;
    this.running = false;
  }

  public updateConfig(config: Partial<PendulumState>) {
    // Update state directly from config
    if (config.pivotX !== undefined) {
      this.state.pivotX = config.pivotX;
    }
    if (config.angle !== undefined) {
      this.state.angle = config.angle;
      this.omega = 0; // Reset angular velocity when manually setting angle
    }
    if (config.length !== undefined) {
      this.state.length = config.length;
    }
    if (config.radius !== undefined) {
      this.state.radius = config.radius;
    }

    // Recompute bob position based on current state (pivotY is always 0)
    this.state.x =
      this.state.pivotX + this.state.length * Math.sin(this.state.angle);
    this.state.y = PIVOT_Y - this.state.length * Math.cos(this.state.angle);
  }

  public start() {
    this.running = true;
  }

  public pause() {
    this.running = false;
  }

  public reset() {
    this.omega = 0;
    // Restore original state (pivot, angle, length, radius, x, y) - the initial startup values
    this.state = { ...this.originalState };
  }

  public getState() {
    return this.state;
  }

  public setCollision(hasCollision: boolean) {
    this.state.hasCollision = hasCollision;
  }

  public tick() {
    if (!this.running) return;

    const { length, pivotX } = this.state;
    const alpha =
      (-GRAVITATIONAL_ACCELERATION / length) * Math.sin(this.state.angle);

    this.omega += alpha * TIME_STEP;
    this.state.angle += this.omega * TIME_STEP;

    // Update global coordinates using pivot offset (pivotY is always 0)
    this.state.x = pivotX + length * Math.sin(this.state.angle);
    this.state.y = PIVOT_Y - length * Math.cos(this.state.angle);
  }
}
