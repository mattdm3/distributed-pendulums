import express, { Request, Response } from "express";
import { PendulumState } from "./types";
import { Pendulum } from "./physics";
import { initMQTT, MQTT_TOPICS } from "./mqtt";
import { renderPendulum } from "./debugVisualizer";
import { SimulationController } from "./simulation-controller";
import { CollisionDetector } from "./collision-detector";
import { NodeCoordinator } from "./node-coordinator";
import { logger } from "./logger";

// ---- Constants and setup ----
const DEBUG = false;
const TOTAL_NODES = 5;
const port = process.env.PORT ? parseInt(process.env.PORT) : 3001;
const nodeId = port - 3000;
const PHYSICS_INTERVAL = 15; // ms
const BASE_PORT = 3001;
const RESTART_DELAY = 5000;

const nodeCoordinator = new NodeCoordinator(BASE_PORT, TOTAL_NODES);

// ---- Pendulum configuration ----
const PIVOT_SPACING = 2;
const pivotX = (nodeId - 3) * PIVOT_SPACING;

// Initial config
let config: PendulumState = {
  length: 1,
  mass: 1,
  angle: 0.5,
  neighbours: nodeCoordinator.getImmediateNeighbours(nodeId),
  pivotX,
  radius: 0.1,
};

let pendulum = new Pendulum(config);

// ---- MQTT Setup ----
const { publish: mqttPublish } = initMQTT((topic, msg) => {
  const message = JSON.parse(msg);
  if (topic === MQTT_TOPICS.STOP) {
    simulationController.handleStop(message.id);
  }
  if (topic === MQTT_TOPICS.RESTART) {
    simulationController.handleRestart(message.id);
  }
}, nodeId);

const simulationController = new SimulationController(
  nodeId,
  TOTAL_NODES,
  RESTART_DELAY,
  pendulum,
  (id) => mqttPublish(MQTT_TOPICS.STOP, { id }),
  (id) => mqttPublish(MQTT_TOPICS.RESTART, { id })
);

const collisionDetector = new CollisionDetector(0.05);

// ---- Express API ----
export function startServer(port: number) {
  const app = express();
  app.use(express.json());

  app.post("/config", (req: Request, res: Response) => {
    const update = req.body;
    // Preserve neighbours unless explicitly provided
    // If neighbours are provided, use them; otherwise keep existing neighbours
    config = {
      ...config,
      ...update,
      neighbours:
        update.neighbours !== undefined ? update.neighbours : config.neighbours,
    };
    // Only auto-calculate radius from mass if radius wasn't explicitly provided
    if (update.radius === undefined) {
      config.radius = 0.1 * Math.cbrt(config.mass);
    }
    pendulum.updateConfig(config);
    logger.info(`🔄 Node ${nodeId} updated config:`, {
      config,
      source: "pendulum",
      nodeId,
    });
    logger.info(`   Neighbours: ${config.neighbours.join(", ")}`, {
      source: "pendulum",
      nodeId,
    });
    res.json({ status: "configured", config });
  });

  app.post("/control", (req: Request, res: Response) => {
    const { action } = req.body;
    switch (action) {
      case "start":
        logger.info(`🔄 Node ${nodeId} started`, {
          source: "pendulum",
          nodeId,
        });
        pendulum.start();
        break;
      case "pause":
        logger.info(`🔄 Node ${nodeId} paused`, {
          source: "pendulum",
          nodeId,
        });
        pendulum.pause();
        break;
      case "reset":
        logger.info(`🔄 Node ${nodeId} reset`, {
          source: "pendulum",
          nodeId,
        });
        pendulum.reset();
        pendulum.setCollision(false); // Clear collision state on reset
        break;
    }
    res.json({ status: action });
  });

  app.get("/state", (_req: Request, res: Response) => {
    res.json(pendulum.getState());
  });

  // ---- Physics + Collision Loop ----
  setInterval(async () => {
    if (simulationController.isSimulationStopped()) {
      return;
    }

    pendulum.tick();
    const self = pendulum.getState();

    if (DEBUG && Math.random() < 0.2) renderPendulum(pendulum);

    // Check collisions with all neighbours
    const collisionResults = await collisionDetector.checkAllNeighbours(
      self,
      config.neighbours
    );

    for (const { url, hasCollision } of collisionResults) {
      if (hasCollision) {
        logger.warn(`⚠️ Node ${nodeId} collision with ${url}`, {
          source: "pendulum",
          nodeId,
        });
        simulationController.triggerStop();
        return;
      }
    }
  }, PHYSICS_INTERVAL);

  app.listen(port, () => {
    logger.info(`🟢 Pendulum node ${nodeId} running on port ${port}`, {
      source: "pendulum",
      nodeId,
    });
    logger.info(
      `   Immediate neighbours: ${
        (config.neighbours?.length ?? 0) > 0
          ? config.neighbours!.join(", ")
          : "none"
      }`,
      {
        source: "pendulum",
        nodeId,
      }
    );
  });
}
