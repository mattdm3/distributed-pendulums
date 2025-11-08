import { SharedCanvas } from "./components/shared-canvas";
import { ActionToast } from "./components/action-toast";
import { usePendulumStates } from "./hooks/use-pendulum-states";
import { useSimulationControl } from "./hooks/use-simulation-control";
import "./App.css";

// ========== STYLE CONSTANTS ==========
const INFO_BOX_STYLE: React.CSSProperties = {
  padding: "12px 16px",
  marginBottom: 16,
  backgroundColor: "#e7f3ff",
  border: "1px solid #4a90e2",
  borderRadius: 6,
  fontSize: 14,
  lineHeight: 1.6,
};

const INFO_TITLE_STYLE: React.CSSProperties = {
  fontWeight: 600,
  marginBottom: 8,
  color: "#1a5490",
};

const INFO_LIST_STYLE: React.CSSProperties = {
  margin: 0,
  paddingLeft: 20,
  color: "#2c3e50",
};

const COLLISION_WARNING_STYLE: React.CSSProperties = {
  padding: "12px 16px",
  marginBottom: 12,
  backgroundColor: "#fff3cd",
  border: "1px solid #ffc107",
  borderRadius: 4,
  color: "#856404",
  display: "flex",
  alignItems: "center",
  gap: 8,
};

const COLLISION_SUCCESS_STYLE: React.CSSProperties = {
  padding: "8px 16px",
  marginBottom: 12,
  backgroundColor: "#d4edda",
  border: "1px solid #28a745",
  borderRadius: 4,
  color: "#155724",
  fontSize: 14,
};

function App() {
  const { states, hasCollision, collisionCount } = usePendulumStates();
  const { control, lastAction } = useSimulationControl();

  return (
    <div style={{ fontFamily: "system-ui", padding: 16 }}>
      <ActionToast action={lastAction} />
      <h1>Distributed Pendulums</h1>
      <div style={INFO_BOX_STYLE}>
        <div style={INFO_TITLE_STYLE}>💡 How to interact:</div>
        <ul style={INFO_LIST_STYLE}>
          <li>
            <strong>Drag the pivot point</strong> (top circle) to move the
            pendulum's position
          </li>
          <li>
            <strong>Drag the bob</strong> (bottom circle) to change the angle
            and length
          </li>
          <li>
            <strong>Drag the resize handle</strong> (small white circle on the
            bob's edge) to make the bob bigger or smaller
          </li>
        </ul>
      </div>
      <div className="button-group">
        <button
          className="control-button button-start"
          onClick={() => control("start")}
        >
          Start
        </button>
        <button
          className="control-button button-pause"
          onClick={() => control("pause")}
        >
          Pause
        </button>
        <button
          className="control-button button-reset"
          onClick={() => control("reset")}
        >
          Reset
        </button>
      </div>
      <div style={{ minHeight: 60, marginBottom: 12 }}>
        {hasCollision && (
          <div style={COLLISION_WARNING_STYLE}>
            <span style={{ fontSize: 20 }}>⚠️</span>
            <div>
              <strong>Collision Detected!</strong>
              <div style={{ fontSize: 14, marginTop: 4 }}>
                Simulation will restart automatically in a few seconds...
              </div>
            </div>
          </div>
        )}
        {collisionCount > 0 && !hasCollision && (
          <div style={COLLISION_SUCCESS_STYLE}>
            ✓ Simulation restarted after collision #{collisionCount}
          </div>
        )}
      </div>
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          marginBottom: "80px",
        }}
      >
        <SharedCanvas states={states} control={control} />
      </div>
    </div>
  );
}

export default App;
