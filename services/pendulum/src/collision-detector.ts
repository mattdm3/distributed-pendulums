import axios from "axios";
import { PendulumState } from "./types";
import { segmentsIntersect } from "./collision-helper";
import { logger } from "./logger";

/**
 * Detects collisions between this pendulum and its neighbours
 */
export class CollisionDetector {
  private readonly safetyMargin: number;

  constructor(safetyMargin: number = 0.05) {
    this.safetyMargin = safetyMargin;
  }

  /**
   * Check if this pendulum collides with a neighbour
   */
  public async checkCollisionWithNeighbour(
    selfState: PendulumState,
    neighbourUrl: string
  ): Promise<boolean> {
    try {
      const res = await axios.get(`${neighbourUrl}/state`, { timeout: 1000 });
      const neighbour: PendulumState = res.data;

      return this.detectCollision(selfState, neighbour);
    } catch (error) {
      //we won't log the error here because it's expected that some neighbours may not be ready yet
      return false;
    }
  }

  /**
   * Detect collision between two pendulum states
   */
  private detectCollision(
    self: PendulumState,
    neighbour: PendulumState
  ): boolean {
    // Ensure required fields exist
    if (!self.x || !self.y || !neighbour.x || !neighbour.y) {
      return false;
    }

    const r1 = self.radius ?? 0.05;
    const r2 = neighbour.radius ?? 0.05;

    // Check rod collision accounting for bob radii
    const rodCollision = segmentsIntersect(
      { x: self.pivotX, y: 0 },
      { x: self.x, y: self.y },
      { x: neighbour.pivotX, y: 0 },
      { x: neighbour.x, y: neighbour.y },
      r1,
      r2
    );

    // Check bob-to-bob collision
    const dx = self.x - neighbour.x;
    const dy = self.y - neighbour.y;
    const bobDistance = Math.sqrt(dx * dx + dy * dy);
    const bobsCollide = bobDistance < r1 + r2 + this.safetyMargin;

    return rodCollision || bobsCollide;
  }

  /**
   * Check collisions with all neighbours in parallel
   */
  public async checkAllNeighbours(
    selfState: PendulumState,
    neighbourUrls: string[]
  ): Promise<{ url: string; hasCollision: boolean }[]> {
    const checks = neighbourUrls.map(async (url) => {
      const hasCollision = await this.checkCollisionWithNeighbour(
        selfState,
        url
      );
      return { url, hasCollision };
    });

    return Promise.all(checks);
  }
}
