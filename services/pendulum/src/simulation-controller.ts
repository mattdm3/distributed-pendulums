import { logger } from "./logger";
import { Pendulum } from "./physics";
import { SimulationState } from "./simulation-state";

/**
 * Manages simulation state transitions (stop/restart coordination)
 * Handles the distributed stop/restart protocol via MQTT
 */
export class SimulationController {
  private readonly state: SimulationState;
  private readonly totalNodes: number;
  private readonly restartDelay: number;
  private readonly nodeId: number;
  private readonly pendulum: Pendulum;
  private readonly publishStop: (nodeId: number) => void;
  private readonly publishRestart: (nodeId: number) => void;

  constructor(
    nodeId: number,
    totalNodes: number,
    restartDelay: number,
    pendulum: Pendulum,
    publishStop: (nodeId: number) => void,
    publishRestart: (nodeId: number) => void
  ) {
    this.nodeId = nodeId;
    this.totalNodes = totalNodes;
    this.restartDelay = restartDelay;
    this.pendulum = pendulum;
    this.publishStop = publishStop;
    this.publishRestart = publishRestart;
    this.state = new SimulationState();
  }

  /**
   * Handle STOP message from another node
   */
  public handleStop(senderId: number): void {
    if (!this.state.stop()) {
      return; // Already stopped
    }

    logger.info(`🛑 Node ${this.nodeId} -> Node ${senderId} requested stop`, {
      source: "simulation-controller",
      nodeId: this.nodeId,
    });
    this.pendulum.pause();

    setTimeout(() => {
      logger.info(`🔁 Node ${this.nodeId} sending RESTART`, {
        source: "simulation-controller",
        nodeId: this.nodeId,
      });
      this.publishRestart(this.nodeId);
    }, this.restartDelay);
  }

  /**
   * Handle RESTART message from another node
   */
  public handleRestart(senderId: number): void {
    const allSignalsReceived = this.state.addRestartSignal(
      senderId,
      this.totalNodes
    );

    logger.info(
      `Node ${
        this.nodeId
      } received RESTART from ${senderId} (${this.state.getRestartSignalCount()}/${
        this.totalNodes
      })`,
      {
        source: "simulation-controller",
        nodeId: this.nodeId,
      }
    );

    if (allSignalsReceived) {
      logger.info(
        `✅ Node ${this.nodeId} restarting simulation - jumping back to original position`,
        {
          source: "simulation-controller",
          nodeId: this.nodeId,
        }
      );
      this.restart();
    }
  }

  /**
   * Check if simulation is currently stopped
   */
  public isSimulationStopped(): boolean {
    return this.state.isSimulationStopped();
  }

  /**
   * Try to acquire stop lock (prevents multiple nodes from broadcasting STOP simultaneously)
   */
  public tryAcquireStopLock(): boolean {
    return this.state.acquireStopLock();
  }

  /**
   * Trigger a stop (called when collision detected)
   */
  public triggerStop(): void {
    if (!this.state.isSimulationStopped() && this.tryAcquireStopLock()) {
      this.pendulum.setCollision(true);
      this.publishStop(this.nodeId);
    }
  }

  /**
   * Reset simulation to original state and restart
   */
  private restart(): void {
    this.state.reset();
    this.pendulum.reset();
    this.pendulum.setCollision(false);
    this.pendulum.start();
  }
}
