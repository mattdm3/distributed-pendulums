import { useEffect, useState } from "react";
import type { SimulationAction } from "../hooks/use-simulation-control";

type ActionToastProps = {
  action: SimulationAction | null;
};

const ACTION_CONFIG: Record<
  SimulationAction,
  { icon: string; message: string; color: string; bgColor: string }
> = {
  start: {
    icon: "▶️",
    message: "Simulation started",
    color: "#065f46",
    bgColor: "#d1fae5",
  },
  pause: {
    icon: "⏸️",
    message: "Simulation paused",
    color: "#92400e",
    bgColor: "#fef3c7",
  },
  reset: {
    icon: "🔄",
    message: "Simulation reset",
    color: "#991b1b",
    bgColor: "#fee2e2",
  },
};

/**
 * Toast notification component that displays the last action and auto-dismisses
 */
export function ActionToast({ action }: ActionToastProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [isExiting, setIsExiting] = useState(false);

  useEffect(() => {
    if (!action) {
      setIsVisible(false);
      setIsExiting(false);
      return;
    }

    // Show toast
    setIsVisible(true);
    setIsExiting(false);

    // Auto-dismiss after 3 seconds
    const timer = setTimeout(() => {
      setIsExiting(true);
      // Remove from DOM after fade-out animation
      setTimeout(() => {
        setIsVisible(false);
      }, 300);
    }, 3000);

    return () => {
      clearTimeout(timer);
    };
  }, [action]);

  if (!action || !isVisible) {
    return null;
  }

  const config = ACTION_CONFIG[action];

  return (
    <div
      style={{
        position: "fixed",
        top: 20,
        right: 20,
        padding: "12px 20px",
        backgroundColor: config.bgColor,
        border: `2px solid ${config.color}`,
        borderRadius: 8,
        color: config.color,
        fontSize: 14,
        fontWeight: 500,
        display: "flex",
        alignItems: "center",
        gap: 10,
        boxShadow: "0 4px 12px rgba(0, 0, 0, 0.15)",
        zIndex: 1000,
        opacity: isExiting ? 0 : 1,
        transform: isExiting ? "translateX(100%)" : "translateX(0)",
        transition: "all 0.3s ease-in-out",
        pointerEvents: "none",
      }}
    >
      <span style={{ fontSize: 18 }}>{config.icon}</span>
      <span>{config.message}</span>
    </div>
  );
}

