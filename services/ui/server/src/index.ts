import express from "express";
import cors from "cors";
import fetch from "node-fetch";

const logger = {
  info: (msg: string, ctx?: object) => {
    console.log(`[INFO] ${msg}`, ctx || "");
  },
  error: (msg: string, ctx?: object) => {
    console.error(`[ERROR] ${msg}`, ctx || "");
  },
};

// ========== CONSTANTS ==========
const NODE_PORTS = [3001, 3002, 3003, 3004, 3005];
const DEFAULT_UI_PORT = 4000;
const BASE_URL = "http://localhost";

const app = express();
app.use(cors());
app.use(express.json());

/**
 * Get the URL for a node by its ID (1-indexed)
 */
function getNodeUrl(id: number): string {
  return `${BASE_URL}:${NODE_PORTS[id - 1]}`;
}

app.get("/api/pendulums", async (_req, res) => {
  const states = await Promise.all(
    NODE_PORTS.map(async (_p, i) => {
      const nodeId = i + 1;
      try {
        const r = await fetch(`${getNodeUrl(nodeId)}/state`);
        const state = await r.json();
        return { id: nodeId, ...(state as object) };
      } catch (error) {
        logger.error(`Failed to fetch state from node ${nodeId}:`, {
          source: "ui-server",
          nodeId,
          error,
        });
        return { id: nodeId, error: true };
      }
    })
  );
  res.json(states);
});

app.post("/api/pendulums/:id/config", async (req, res) => {
  const id = Number(req.params.id);
  try {
    const r = await fetch(`${getNodeUrl(id)}/config`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(req.body),
    });
    res.status(r.status).json(await r.json());
  } catch (error) {
    logger.error(`Failed to update config for node ${id}:`, {
      source: "ui-server",
      id,
      error,
    });
    res.status(500).json({ error: "Failed to update config" });
  }
});

app.post("/api/control", async (req, res) => {
  const results = await Promise.all(
    NODE_PORTS.map(async (_p, i) => {
      const nodeId = i + 1;
      try {
        const r = await fetch(`${getNodeUrl(nodeId)}/control`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(req.body),
        });
        return await r.json();
      } catch (error) {
        logger.error(`Failed to control node ${nodeId}:`, {
          source: "ui-server",
          nodeId,
          error,
        });
        return { error: true };
      }
    })
  );
  res.json(results);
});

const PORT = process.env.UI_PORT
  ? Number(process.env.UI_PORT)
  : DEFAULT_UI_PORT;

app.listen(PORT, () => {
  logger.info(`UI server is running on http://localhost:${PORT}`, {
    source: "ui-server",
  });
});
