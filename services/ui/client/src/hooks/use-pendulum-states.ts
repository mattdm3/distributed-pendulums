import { useEffect, useState } from "react";
import type { PendulumState } from "../components/shared-canvas";
import { API_BASE_URL } from "../constants";

const FPS_MS = 50;

/**
 * Custom hook for fetching pendulum states and tracking collision detection
 * @returns Object containing pendulum states, collision status, and collision count
 */
export function usePendulumStates() {
  const [states, setStates] = useState<PendulumState[]>([]);
  const [hasCollision, setHasCollision] = useState(false);
  const [collisionCount, setCollisionCount] = useState(0);

  useEffect(() => {
    const timer = setInterval(async () => {
      try {
        const r = await fetch(`${API_BASE_URL}/api/pendulums`);
        const result = await r.json();
        setStates(result);

        // Check if any pendulum has a collision
        const collisionDetected = result.some(
          (s: PendulumState) => s.hasCollision === true
        );

        if (collisionDetected && !hasCollision) {
          // New collision detected
          setCollisionCount((prev) => prev + 1);
          setHasCollision(true);
        } else if (!collisionDetected && hasCollision) {
          // Collision cleared (restart happened)
          setHasCollision(false);
        }
      } catch (error) {
        console.error("Failed to fetch pendulum states:", error);
      }
    }, FPS_MS);
    return () => clearInterval(timer);
  }, [hasCollision]);

  return {
    states,
    hasCollision,
    collisionCount,
  };
}

