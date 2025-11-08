import mqtt, { MqttClient } from "mqtt";
import { serverConfig } from "./server-config";
import { logger } from "./logger";

export interface MQTTConnection {
  client: MqttClient;
  publish: (topic: string, msg: object) => void;
}

export const MQTT_TOPICS = {
  STOP: "pendulum/stop",
  RESTART: "pendulum/restart",
} as const;

export function initMQTT(
  onMsg: (topic: string, msg: string) => void,
  nodeId: number
): MQTTConnection {
  const clientId = `pendulum-${nodeId}-${Math.floor(Math.random() * 1000)}`;

  const client = mqtt.connect(serverConfig.mqttUrl, {
    clientId,
    clean: false, // persistent session
    reconnectPeriod: 2000, //auto reconnect every 2 seconds
    connectTimeout: 5000,
    will: {
      topic: `pendulum/status/${nodeId}`,
      payload: JSON.stringify({ id: nodeId, status: "disconnected" }),
      qos: 1,
      retain: false,
    },
  });

  client.on("connect", () => {
    logger.info(`✅ Node ${nodeId} connected to MQTT broker`, {
      source: "pendulum",
      clientId: clientId,
    });
    client.subscribe(MQTT_TOPICS.STOP, { qos: 1 });
    client.subscribe(MQTT_TOPICS.RESTART, { qos: 1 });
  });

  client.on("message", (topic, payload) => {
    logger.info(`📥 Message received: ${topic} - ${payload.toString()}`, {
      source: "pendulum",
      clientId: clientId,
    });
    onMsg(topic, payload.toString());
  });

  client.on("reconnect", () => {
    logger.info(`🔄 Node ${nodeId} reconnecting to MQTT broker...`, {
      source: "pendulum",
      clientId: clientId,
    });
  });
  client.on("offline", () =>
    logger.info(`⚠️  Node ${nodeId} offline`, {
      source: "pendulum",
      clientId: clientId,
    })
  );
  client.on("error", (err) =>
    logger.error(`❌ MQTT error: ${err.message}`, {
      source: "pendulum",
      clientId: clientId,
    })
  );

  function publish(topic: string, msg: object) {
    client.publish(topic, JSON.stringify(msg), { qos: 1 });
    logger.info(`📤 Message published: ${topic} - ${JSON.stringify(msg)}`, {
      source: "pendulum",
      clientId: clientId,
    });
  }

  return { client, publish };
}
