export const serverConfig = {
  port: process.env.PORT ? parseInt(process.env.PORT) : 3001,
  mqttUrl: process.env.MQTT_URL || "mqtt://localhost:1883",
};
