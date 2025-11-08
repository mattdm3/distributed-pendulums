import { usePendulumCanvas } from "./use-pendulum-canvas";
import type { PendulumState as BasePendulumState } from "../../../../pendulum/src/types";
import type { SimulationAction } from "../hooks/use-simulation-control";

// ========== CONSTANTS ==========
const CANVAS_WIDTH = 800;
const CANVAS_HEIGHT = 400;

/**
 * UI-specific pendulum state that extends the base physics state with an ID
 * for UI interaction (dragging, identification, etc.)
 */
export type PendulumState = BasePendulumState & {
  id: number;
};

export function SharedCanvas({
  states,
  control,
}: {
  states: PendulumState[];
  control: (action: SimulationAction) => Promise<void>;
}) {
  const { canvasRef, handleMouseDown, handleMouseMove, handleMouseUp } =
    usePendulumCanvas(states, control);

  return (
    <canvas
      ref={canvasRef}
      width={CANVAS_WIDTH}
      height={CANVAS_HEIGHT}
      style={{ background: "#fafafa", borderRadius: 8, cursor: "grab" }}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
    />
  );
}
