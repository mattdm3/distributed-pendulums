import { useEffect, useState, useRef, useCallback } from "react";
import type { PendulumState } from "./shared-canvas";
import { API_BASE_URL } from "../constants";
import type { SimulationAction } from "../hooks/use-simulation-control";

// ========== CONSTANTS ==========
const SCALE = 80;
const OFFSET_X = 400;
const OFFSET_Y = 50;
const MIN_RADIUS = 0.05; // minimum radius in physics units (meters)
const MAX_RADIUS = 0.3; // maximum radius in physics units (meters)
const DRAG_COOLDOWN_MS = 300;
const PIVOT_HANDLE_RADIUS = 6;
const RESIZE_HANDLE_RADIUS = 6;
const PIVOT_CLICK_RADIUS = 15;
const RESIZE_HANDLE_CLICK_RADIUS = 8;
const COLLISION_INDICATOR_OFFSET = 8;
const DEFAULT_RADIUS = 0.1;
const DEFAULT_LENGTH = 1;

const PENDULUM_COLORS = ["#4a90e2", "#f5a623", "#7ed321", "#d0021b", "#9013fe"];
const COLLISION_COLOR = "#d0021b";
const COLLISION_INDICATOR_COLOR = "#ff0000";

type DragPart = "pivot" | "bob" | "radius";
type DraggingState =
  | { id: number; part: "pivot" | "bob" }
  | { id: number; part: "radius"; startX: number; startRadius: number }
  | null;

/**
 * Calculate bob position from pivot, angle, and length
 */
function calculateBobPosition(
  pivotX: number,
  pivotY: number,
  angle: number,
  length: number
): { x: number; y: number } {
  return {
    x: pivotX + Math.sin(angle) * length * SCALE,
    y: pivotY + Math.cos(angle) * length * SCALE,
  };
}

/**
 * Convert physics pivot X to canvas X coordinate
 */
function pivotXToCanvas(pivotX: number): number {
  return OFFSET_X + pivotX * SCALE;
}

/**
 * Custom hook for managing pendulum canvas interactions and rendering
 */
export function usePendulumCanvas(
  states: PendulumState[],
  control: (action: SimulationAction) => void
) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [draggingState, setDraggingState] = useState<DraggingState>(null);
  const [localStates, setLocalStates] = useState<PendulumState[]>([]);
  const [lastDragTime, setLastDragTime] = useState(0);

  // Sync from server ONLY when not dragging and after a small cooldown
  useEffect(() => {
    const now = Date.now();
    if (draggingState !== null || now - lastDragTime < DRAG_COOLDOWN_MS) return;
    setLocalStates(states);
  }, [states, draggingState, lastDragTime]);

  // ---------- DRAW ----------
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Use requestAnimationFrame for smooth rendering
    const animationFrameId = requestAnimationFrame(() => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.strokeStyle = "#333";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, OFFSET_Y);
      ctx.lineTo(canvas.width, OFFSET_Y);
      ctx.stroke();

      localStates.forEach((s, i) => {
        const pivotCanvasX = pivotXToCanvas(s.pivotX ?? 0);
        const pivotCanvasY = OFFSET_Y;

        const length = s.length ?? DEFAULT_LENGTH;
        const angle = s.angle ?? 0;
        const { x: bobX, y: bobY } = calculateBobPosition(
          pivotCanvasX,
          pivotCanvasY,
          angle,
          length
        );

        const baseColor = PENDULUM_COLORS[i % PENDULUM_COLORS.length];
        const color = s.hasCollision ? COLLISION_COLOR : baseColor;
        const radius = s.radius ?? DEFAULT_RADIUS;
        const radiusPixels = radius * SCALE;

        // If collision, draw with thicker line and add warning indicator
        ctx.strokeStyle = color;
        ctx.lineWidth = s.hasCollision ? 4 : 2;
        ctx.beginPath();
        ctx.moveTo(pivotCanvasX, pivotCanvasY);
        ctx.lineTo(bobX, bobY);
        ctx.stroke();

        // pivot handle
        const isDraggingPivot =
          draggingState?.id === s.id && draggingState?.part === "pivot";
        ctx.fillStyle = isDraggingPivot ? "#000" : color;
        ctx.beginPath();
        ctx.arc(
          pivotCanvasX,
          pivotCanvasY,
          PIVOT_HANDLE_RADIUS,
          0,
          2 * Math.PI
        );
        ctx.fill();

        // bob
        const isDraggingBob =
          draggingState?.id === s.id && draggingState?.part === "bob";
        const isDraggingRadius =
          draggingState?.id === s.id && draggingState?.part === "radius";
        ctx.fillStyle = isDraggingBob || isDraggingRadius ? "#000" : color;
        ctx.beginPath();
        ctx.arc(bobX, bobY, radiusPixels, 0, 2 * Math.PI);
        ctx.fill();

        // Collision warning indicator - pulsing red circle around bob
        if (s.hasCollision) {
          ctx.strokeStyle = COLLISION_INDICATOR_COLOR;
          ctx.lineWidth = 2;
          ctx.setLineDash([5, 5]);
          ctx.beginPath();
          ctx.arc(
            bobX,
            bobY,
            radiusPixels + COLLISION_INDICATOR_OFFSET,
            0,
            2 * Math.PI
          );
          ctx.stroke();
          ctx.setLineDash([]);
        }

        // resize handle (small circle on the edge of the bob at 3 o'clock position)
        const handleX = bobX + Math.cos(angle) * radiusPixels;
        const handleY = bobY - Math.sin(angle) * radiusPixels;
        const isDraggingRadiusHandle = isDraggingRadius;
        ctx.fillStyle = isDraggingRadiusHandle ? "#000" : "#fff";
        ctx.strokeStyle = isDraggingRadiusHandle ? "#000" : color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(handleX, handleY, RESIZE_HANDLE_RADIUS, 0, 2 * Math.PI);
        ctx.fill();
        ctx.stroke();
      });
    });

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [localStates, draggingState]);

  // ---------- INTERACTION ----------
  const getPendulumAt = useCallback(
    (x: number, y: number): { id: number; part: DragPart } | null => {
      for (const s of localStates) {
        const pivotCanvasX = pivotXToCanvas(s.pivotX ?? 0);
        const pivotCanvasY = OFFSET_Y;

        const length = s.length ?? DEFAULT_LENGTH;
        const angle = s.angle ?? 0;
        const { x: bobCanvasX, y: bobCanvasY } = calculateBobPosition(
          pivotCanvasX,
          pivotCanvasY,
          angle,
          length
        );
        const radius = s.radius ?? DEFAULT_RADIUS;
        const radiusPixels = radius * SCALE;

        // Check if clicked on resize handle (priority - handle is smallest)
        const handleX = bobCanvasX + Math.cos(angle) * radiusPixels;
        const handleY = bobCanvasY - Math.sin(angle) * radiusPixels;
        const handleDist = Math.hypot(x - handleX, y - handleY);
        if (handleDist < RESIZE_HANDLE_CLICK_RADIUS) {
          return { id: s.id, part: "radius" };
        }

        // Check if clicked on bob (but not on handle)
        const bobDist = Math.hypot(x - bobCanvasX, y - bobCanvasY);
        if (
          bobDist < radiusPixels &&
          handleDist >= RESIZE_HANDLE_CLICK_RADIUS
        ) {
          return { id: s.id, part: "bob" };
        }

        // Check if clicked on pivot
        const pivotDist = Math.hypot(x - pivotCanvasX, y - pivotCanvasY);
        if (pivotDist < PIVOT_CLICK_RADIUS) {
          return { id: s.id, part: "pivot" };
        }
      }
      return null;
    },
    [localStates]
  );

  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      const rect = (e.target as HTMLCanvasElement).getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const target = getPendulumAt(x, y);
      if (target !== null) {
        control("pause");
        if (target.part === "radius") {
          const s = localStates.find((s) => s.id === target.id);
          if (s) {
            setDraggingState({
              id: target.id,
              part: "radius",
              startX: x,
              startRadius: s.radius ?? 0.1,
            });
          }
        } else if (target.part === "pivot" || target.part === "bob") {
          setDraggingState({ id: target.id, part: target.part });
        }
      }
    },
    [getPendulumAt, localStates, control]
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (draggingState === null) return;

      const rect = (e.target as HTMLCanvasElement).getBoundingClientRect();
      const canvasX = e.clientX - rect.left;
      const canvasY = e.clientY - rect.top;

      setLocalStates((prev) => {
        return prev.map((s) => {
          if (s.id !== draggingState.id) return s;

          if (draggingState.part === "pivot") {
            // Dragging pivot: update pivotX with neighbor constraints
            let newPivotX = (canvasX - OFFSET_X) / SCALE;

            // Find neighbors based on node ID
            const leftNeighbor = prev.find((state) => state.id === s.id - 1);
            const rightNeighbor = prev.find((state) => state.id === s.id + 1);

            // Constrain pivotX to not go past neighbors
            if (leftNeighbor) {
              const leftPivotX = leftNeighbor.pivotX ?? 0;
              newPivotX = Math.max(newPivotX, leftPivotX);
            }
            if (rightNeighbor) {
              const rightPivotX = rightNeighbor.pivotX ?? 0;
              newPivotX = Math.min(newPivotX, rightPivotX);
            }

            return { ...s, pivotX: newPivotX };
          } else if (draggingState.part === "radius") {
            // Dragging radius handle: use horizontal movement to change radius
            // Drag right (positive deltaX) = bigger radius
            // Drag left (negative deltaX) = smaller radius
            const deltaX = canvasX - draggingState.startX;
            const deltaRadius = deltaX / SCALE; // Convert pixels to physics units
            const newRadius = Math.max(
              MIN_RADIUS,
              Math.min(MAX_RADIUS, draggingState.startRadius + deltaRadius)
            );

            return { ...s, radius: newRadius };
          } else {
            // Dragging bob: calculate new length and angle
            const pivotCanvasX = pivotXToCanvas(s.pivotX ?? 0);
            const pivotCanvasY = OFFSET_Y;

            // Convert canvas coordinates to physics coordinates
            const dx = canvasX - pivotCanvasX;
            const dy = canvasY - pivotCanvasY;

            // Calculate new length (in physics units)
            const newLength = Math.hypot(dx, dy) / SCALE;

            // Calculate new angle
            // Canvas uses: bobY = pivotY + cos(angle) * length * SCALE
            // So: cos(angle) = dy / (length * SCALE) and sin(angle) = dx / (length * SCALE)
            // Therefore: angle = atan2(dx, dy)
            const newAngle = Math.atan2(dx, dy);

            return { ...s, length: newLength, angle: newAngle };
          }
        });
      });
    },
    [draggingState]
  );

  const handleMouseUp = useCallback(async () => {
    if (draggingState === null) return;
    const s = localStates.find((s) => s.id === draggingState.id);
    if (!s) return;

    // Prepare config update - always include all properties for consistency
    const configUpdate: Partial<PendulumState> = {
      pivotX: s.pivotX,
      angle: s.angle,
      length: s.length,
      radius: s.radius,
    };

    // Persist to backend
    await fetch(`${API_BASE_URL}/api/pendulums/${s.id}/config`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(configUpdate),
    });

    // mark last drag time
    setLastDragTime(Date.now());
    setDraggingState(null);
  }, [draggingState, localStates]);

  return {
    canvasRef,
    handleMouseDown,
    handleMouseMove,
    handleMouseUp,
  };
}
