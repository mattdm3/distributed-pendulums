export const logger = {
  info: (msg: string, ctx?: object) => {
    console.log(`[INFO] ${msg}`, ctx || "");
  },
  error: (msg: string, ctx?: object) => {
    console.error(`[ERROR] ${msg}`, ctx || "");
  },
  warn: (msg: string, ctx?: object) => {
    console.warn(`[WARN] ${msg}`, ctx || "");
  },
  debug: (msg: string, ctx?: object) => {
    console.debug(`[DEBUG] ${msg}`, ctx || "");
  },
};
