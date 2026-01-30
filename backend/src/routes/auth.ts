import { Router } from "express";
import { AuthRequest, authMiddleware } from "../middleware/auth";
import pool from "../db/index";
import { v4 as uuidv4 } from "uuid";

const router = Router();

// Get or create user
router.post("/auth", async (req, res) => {
  try {
    const { email, name, avatar_url, google_id } = req.body;

    if (!email) {
      return res.status(400).json({ error: "Email is required" });
    }

    // Check if user exists
    let user = await pool.query("SELECT * FROM users WHERE email = $1", [
      email,
    ]);

    if (user.rows.length === 0) {
      // Create new user
      const userId = uuidv4();
      await pool.query(
        "INSERT INTO users (id, email, name, avatar_url, google_id) VALUES ($1, $2, $3, $4, $5)",
        [userId, email, name || "", avatar_url || "", google_id || ""],
      );
      user = await pool.query("SELECT * FROM users WHERE id = $1", [userId]);
    } else {
      // Update user info if needed
      if (name || avatar_url) {
        await pool.query(
          "UPDATE users SET name = $1, avatar_url = $2 WHERE id = $3",
          [
            name || user.rows[0].name,
            avatar_url || user.rows[0].avatar_url,
            user.rows[0].id,
          ],
        );
      }
    }

    const userData = user.rows[0];
    // Create a simple token: base64(userId:email)
    const token = Buffer.from(`${userData.id}:${userData.email}`).toString(
      "base64",
    );

    res.json({
      user: {
        id: userData.id,
        email: userData.email,
        name: userData.name,
        avatar_url: userData.avatar_url,
      },
      token,
    });
  } catch (error) {
    console.error("Auth error:", error);
    res.status(500).json({ error: "Authentication failed" });
  }
});

// Verify token
router.get("/me", authMiddleware, async (req: AuthRequest, res) => {
  try {
    const user = await pool.query(
      "SELECT id, email, name, avatar_url FROM users WHERE id = $1",
      [req.userId],
    );

    if (user.rows.length === 0) {
      return res.status(404).json({ error: "User not found" });
    }

    res.json(user.rows[0]);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch user" });
  }
});

export default router;
