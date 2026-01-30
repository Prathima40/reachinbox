import express, { Request, Response, NextFunction } from "express";
import pool from "../db/index";

export interface AuthRequest extends Request {
  userId?: string;
  userEmail?: string;
}

// Simple JWT verification middleware
export async function authMiddleware(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res
        .status(401)
        .json({ error: "Missing or invalid authorization header" });
    }

    const token = authHeader.substring(7);
    // For this assignment, we'll use a simple token format: base64(userId:email)
    const decoded = Buffer.from(token, "base64").toString("utf-8");
    const [userId, userEmail] = decoded.split(":");

    // Verify user exists in database
    const user = await pool.query("SELECT id, email FROM users WHERE id = $1", [
      userId,
    ]);
    if (user.rows.length === 0) {
      return res.status(401).json({ error: "User not found" });
    }

    req.userId = userId;
    req.userEmail = userEmail;
    next();
  } catch (error) {
    res.status(401).json({ error: "Invalid token" });
  }
}

export function errorHandler(
  err: any,
  req: Request,
  res: Response,
  next: NextFunction,
) {
  console.error("Error:", err);
  res.status(err.status || 500).json({
    error: err.message || "Internal server error",
  });
}
