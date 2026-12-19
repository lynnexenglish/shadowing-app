import * as dotenv from "dotenv";
if (process.env.NODE_ENV !== "production") {
  dotenv.config();
}
import app from "./server.js";
import logger from "./helpers/logger.js";
import { VIDEO_UPLOAD_TIMEOUT_MS } from "./helpers/uploadLimits.js";
const PORT = process.env.PORT || 3001;

// Start
const server = app.listen(PORT, () => {
  logger.info(`ESL Shadowing API server running on port ${PORT}`);
});

// Node stops receiving a request after 5 minutes by default, which cuts off
// large video uploads on slow connections.
server.requestTimeout = VIDEO_UPLOAD_TIMEOUT_MS;
