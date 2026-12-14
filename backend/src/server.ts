import express from "express";
import cors from "cors";
import { PORT } from "./config/environment";
import { UPLOAD_DIR } from "./config/environment";
import { ensureStorageDirectories, getLanIpv4 } from "./utils/storage.util";
import { uploadRouter } from "./routes/upload.routes";
import { errorMiddleware } from "./middleware/error.middleware";

ensureStorageDirectories();

const app = express();
app.use(cors());
app.use(express.json());
app.use("/api", uploadRouter);
app.get("/api/health", (_req, res) => res.json({ ok: true }));
app.use(errorMiddleware);

const server = app.listen(PORT, "0.0.0.0", () => {
  const lanAddress = getLanIpv4();
  console.log("\nSimple Media Upload Started!");
  console.log(`Desktop: http://localhost:3000`);
  console.log(`Backend: http://localhost:${PORT}`);
  if (lanAddress) console.log(`Mobile: http://${lanAddress}:3000`);
  console.log(`Files will be saved to: ${UPLOAD_DIR}\n`);
});
server.requestTimeout = 0;
server.setTimeout(5 * 60 * 1000);
