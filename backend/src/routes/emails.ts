import { Router, Response } from "express";
import { AuthRequest, authMiddleware } from "../middleware/auth";
import { emailQueueManager } from "../index.js";

const router = Router();

// Schedule new emails
router.post(
  "/schedule",
  authMiddleware,
  async (req: AuthRequest, res: Response) => {
    try {
      const {
        emails,
        subject,
        body,
        scheduled_time,
        sender_email,
        delay_between_emails,
        hourly_limit,
      } = req.body;

      if (!emails || !Array.isArray(emails) || emails.length === 0) {
        return res.status(400).json({ error: "Emails array is required" });
      }

      if (!subject || !body) {
        return res.status(400).json({ error: "Subject and body are required" });
      }

      if (!scheduled_time) {
        return res.status(400).json({ error: "scheduled_time is required" });
      }

      const scheduledDate = new Date(scheduled_time);
      if (isNaN(scheduledDate.getTime())) {
        return res.status(400).json({ error: "Invalid scheduled_time format" });
      }

      const scheduledEmails = [];

      for (const recipientEmail of emails) {
        try {
          const emailId = await emailQueueManager.scheduleEmail({
            userId: req.userId!,
            recipientEmail,
            subject,
            body,
            senderEmail: sender_email || "noreply@reachinbox.com",
            scheduledTime: scheduledDate,
            delayBetweenEmails: delay_between_emails || 2000,
            hourlyLimit: hourly_limit || 200,
          });

          scheduledEmails.push({
            id: emailId,
            recipient_email: recipientEmail,
            status: "scheduled",
          });
        } catch (error) {
          console.error(
            `Failed to schedule email for ${recipientEmail}:`,
            error,
          );
        }
      }

      res.status(201).json({
        message: "Emails scheduled successfully",
        scheduled_count: scheduledEmails.length,
        emails: scheduledEmails,
      });
    } catch (error) {
      console.error("Schedule error:", error);
      res.status(500).json({ error: "Failed to schedule emails" });
    }
  },
);

// Get scheduled emails for user
router.get(
  "/scheduled",
  authMiddleware,
  async (req: AuthRequest, res: Response) => {
    try {
      const emails = await emailQueueManager.getScheduledEmails(req.userId!);
      res.json(emails);
    } catch (error) {
      console.error("Error fetching scheduled emails:", error);
      res.status(500).json({ error: "Failed to fetch scheduled emails" });
    }
  },
);

// Get sent emails for user
router.get("/sent", authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const emails = await emailQueueManager.getSentEmails(req.userId!);
    res.json(emails);
  } catch (error) {
    console.error("Error fetching sent emails:", error);
    res.status(500).json({ error: "Failed to fetch sent emails" });
  }
});

export default router;
