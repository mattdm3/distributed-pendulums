import { useCallback, useState } from "react";
import { API_BASE_URL } from "../constants";

export type SimulationAction = "start" | "pause" | "reset";

/**
 * Custom hook for controlling simulation actions (start, pause, reset)
 * @returns Control function that accepts a simulation action
 */
export function useSimulationControl() {
  const [lastAction, setLastAction] = useState<SimulationAction | null>(null);
  const control = useCallback(async (action: SimulationAction) => {
    setLastAction(action);
    try {
      await fetch(`${API_BASE_URL}/api/control`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
    } catch (error) {
      console.error(`Failed to ${action} simulation:`, error);
    }
  }, []);

  return { control, lastAction };
}
