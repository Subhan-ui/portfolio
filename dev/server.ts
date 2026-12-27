/** Runs the site with its real back end on this computer. Needs `docker compose up -d` for MongoDB. */
import { spawn } from "node:child_process";
import { startQueue } from "./queue.ts";

const port = Number(process.env.PORT ?? 3000);
startQueue(port + 1, () => `http://127.0.0.1:${port}`);
const next = spawn("npx", ["next", process.argv[2] ?? "dev", "-p", String(port)], {
  stdio: "inherit",
  env: {
    ...process.env,
    MONGODB_URI: process.env.MONGODB_URI ?? "mongodb://127.0.0.1:27017/portfolio",
    QUEUE_URL: `http://127.0.0.1:${port + 1}`,
  },
});
next.on("exit", (code) => process.exit(code ?? 0));
