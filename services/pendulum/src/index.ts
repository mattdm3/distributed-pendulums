import { initMQTT } from "./mqtt";
import { Pendulum } from "./physics";
import { startServer } from "./server";

const port = process.env.PORT ? parseInt(process.env.PORT) : 3001;

startServer(port);
