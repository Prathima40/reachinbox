import { createClient } from "redis";
import * as dotenv from "dotenv";

dotenv.config();

let redisClient: any;

export async function initializeRedis(): Promise<any> {
  redisClient = createClient({
    socket: {
      host: process.env.REDIS_HOST || "localhost",
      port: parseInt(process.env.REDIS_PORT || "6379"),
    },
    password: process.env.REDIS_PASSWORD || undefined,
  });

  redisClient.on("error", (err: any) => console.error("Redis error:", err));
  redisClient.on("connect", () => console.log("✅ Connected to Redis"));

  await redisClient.connect();
  return redisClient;
}

export function getRedisClient(): any {
  if (!redisClient) {
    throw new Error("Redis client not initialized");
  }
  return redisClient;
}

export async function closeRedis() {
  if (redisClient) {
    await redisClient.quit();
  }
}
