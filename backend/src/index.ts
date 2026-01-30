import express, { Express } from "express";
import cors from "cors";
import * as dotenv from "dotenv";
import { initializeDatabase } from "./db/index";
import { initializeRedis } from "./db/redis";
import { EmailQueueManager } from "./queue/manager";
import authRoutes from "./routes/auth";
import emailRoutes from "./routes/emails";
import { errorHandler } from "./middleware/auth";

dotenv.config();

export let emailQueueManager: EmailQueueManager;

const app: Express = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:3000",
    credentials: true,
  }),
);
app.use(express.json());
app.use(express.urlencoded({ limit: "10mb", extended: true }));

// Health check
app.get("/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date() });
});

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/emails", emailRoutes);

// Error handler
app.use(errorHandler);

// Initialize and start server
async function startServer() {
  try {
    console.log("🚀 Starting email scheduler service...");

    // Initialize database
    console.log("📦 Initializing database...");
    await initializeDatabase();

    // Initialize Redis
    console.log("🔴 Connecting to Redis...");
    await initializeRedis();

    // Initialize email queue
    console.log("📧 Initializing email queue...");
    emailQueueManager = new EmailQueueManager();
    await emailQueueManager.initialize();

    // Start Express server
    app.listen(PORT, () => {
      console.log(`✅ Server running on http://localhost:${PORT}`);
      console.log(`📧 Email scheduler ready for job processing`);
    });
  } catch (error) {
    console.error("❌ Failed to start server:", error);
    process.exit(1);
  }
}

// Graceful shutdown
process.on("SIGTERM", async () => {
  console.log("SIGTERM received, shutting down gracefully...");
  if (emailQueueManager) {
    await emailQueueManager.close();
  }
  process.exit(0);
});

startServer();
