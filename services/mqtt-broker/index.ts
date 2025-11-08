import { createServer } from "net";
import Aedes from "aedes";

const logger = {
  info: (msg: string, ctx?: object) => {
    console.log(`[INFO] ${msg}`, ctx || "");
  },
  error: (msg: string, ctx?: object) => {
    console.error(`[ERROR] ${msg}`, ctx || "");
  },
  debug: (msg: string, ctx?: object) => {
    console.debug(`[DEBUG] ${msg}`, ctx || "");
  },
};

const PORT = 1883;
const broker = new Aedes();
const server = createServer(broker.handle);

server.listen(PORT, () => {
  logger.info(`🟢 MQTT broker running on port ${PORT}`, {
    source: "mqtt-broker",
  });
});

broker.on("client", (client) => {
  logger.info(`🔵 Client connected: ${client.id}`, { source: "mqtt-broker" });
});

broker.on("publish", (packet, client) => {
  if (client)
    logger.info(
      `📤 Message published: ${packet.payload.toString()} by ${client?.id}`,
      { source: "mqtt-broker" }
    );
});
