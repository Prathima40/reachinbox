import { Queue, Worker, QueueEvents, Processor } from "bullmq";
import { getRedisClient } from "../db/redis";
import pool from "../db/index";
import * as nodemailer from "nodemailer";
import { v4 as uuidv4 } from "uuid";

interface EmailJobData {
  id: string;
  recipientEmail: string;
  subject: string;
  body: string;
  senderEmail: string;
  senderPassword?: string;
  userId: string;
  scheduledEmailId: string;
  delayBetweenEmails: number;
  hourlyLimit: number;
}

export class EmailQueueManager {
  private queue: Queue;
  private worker!: Worker;
  private queueEvents: QueueEvents;
  private readonly QUEUE_NAME = "email-scheduler";

  constructor() {
    const connection = {
      host: process.env.REDIS_HOST || "localhost",
      port: parseInt(process.env.REDIS_PORT || "6379"),
      password: process.env.REDIS_PASSWORD,
      maxRetriesPerRequest: null,
      enableReadyCheck: false,
    };

    this.queue = new Queue(this.QUEUE_NAME, { connection });
    this.queueEvents = new QueueEvents(this.QUEUE_NAME, { connection });
  }

  async initialize() {
    // Process email jobs
    this.worker = new Worker(this.QUEUE_NAME, this.processEmailJob.bind(this), {
      connection: {
        host: process.env.REDIS_HOST || "localhost",
        port: parseInt(process.env.REDIS_PORT || "6379"),
        password: process.env.REDIS_PASSWORD,
        maxRetriesPerRequest: null,
        enableReadyCheck: false,
      },
      concurrency: parseInt(process.env.WORKER_CONCURRENCY || "5"),
      limiter: {
        max: 1,
        duration: parseInt(process.env.MIN_DELAY_BETWEEN_EMAILS || "2000"),
      },
    });

    this.worker.on("completed", (job: any) => {
      console.log(`✅ Job ${job.id} completed`);
    });

    this.worker.on("failed", (job: any, err: any) => {
      console.error(`❌ Job ${job?.id} failed:`, err.message);
    });

    this.queueEvents.on("completed", async (data: any) => {
      await this.updateEmailStatus(data.jobId, "sent");
    });

    this.queueEvents.on("failed", async (data: any) => {
      console.error(`Job ${data.jobId} failed at ${new Date()}`);
    });

    console.log("✅ Email queue initialized");
  }

  private async processEmailJob(job: any): Promise<void> {
    const data: EmailJobData = job.data;
    const maxHourlyEmails = parseInt(process.env.MAX_EMAILS_PER_HOUR || "200");

    // Check rate limiting
    const canSend = await this.checkRateLimit(
      data.senderEmail,
      maxHourlyEmails,
    );
    if (!canSend) {
      // Reschedule for next hour
      console.log(
        `Rate limit reached for ${data.senderEmail}, rescheduling...`,
      );
      const nextHourDelay = 3600000 - (Date.now() % 3600000);
      await job.moveToDelayed(Date.now() + nextHourDelay, job.token);
      return;
    }

    try {
      // Get Ethereal credentials from env or database
      const etherealUser = process.env.ETHEREAL_USER;
      const etherealPassword = process.env.ETHEREAL_PASSWORD;

      let transporter: nodemailer.Transporter;

      if (etherealUser && etherealPassword) {
        transporter = nodemailer.createTransport({
          host: "smtp.ethereal.email",
          port: 587,
          secure: false,
          auth: {
            user: etherealUser,
            pass: etherealPassword,
          },
        });
      } else {
        // Create test account if credentials not provided
        const testAccount = await nodemailer.createTestAccount();
        transporter = nodemailer.createTransport({
          host: "smtp.ethereal.email",
          port: 587,
          secure: false,
          auth: {
            user: testAccount.user,
            pass: testAccount.pass,
          },
        });
      }

      const info = await transporter.sendMail({
        from: data.senderEmail,
        to: data.recipientEmail,
        subject: data.subject,
        html: data.body,
      });

      console.log(`📧 Email sent: ${info.messageId}`);

      // Update rate limit counter
      await this.updateRateLimitCounter(data.senderEmail);

      // Update status in database
      await this.updateEmailStatus(data.scheduledEmailId, "sent");
    } catch (error) {
      console.error("❌ Failed to send email:", error);
      await this.updateEmailStatus(
        data.scheduledEmailId,
        "failed",
        (error as Error).message,
      );
      throw error;
    }
  }

  private async checkRateLimit(
    senderEmail: string,
    maxEmails: number,
  ): Promise<boolean> {
    const redisClient = getRedisClient();
    const now = new Date();
    const hourWindow = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      now.getHours(),
    );
    const hourWindowKey = `rate_limit:${senderEmail}:${hourWindow.getTime()}`;

    const count = await redisClient.get(hourWindowKey);
    const currentCount = count ? parseInt(count) : 0;

    return currentCount < maxEmails;
  }

  private async updateRateLimitCounter(senderEmail: string): Promise<void> {
    const redisClient = getRedisClient();
    const now = new Date();
    const hourWindow = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      now.getHours(),
    );
    const hourWindowKey = `rate_limit:${senderEmail}:${hourWindow.getTime()}`;

    await redisClient.incr(hourWindowKey);
    // Set expiration to 1 hour
    await redisClient.expire(hourWindowKey, 3600);
  }

  async scheduleEmail(data: {
    userId: string;
    recipientEmail: string;
    subject: string;
    body: string;
    senderEmail: string;
    scheduledTime: Date;
    delayBetweenEmails?: number;
    hourlyLimit?: number;
  }): Promise<string> {
    const scheduledEmailId = uuidv4();
    const delayBetweenEmails =
      data.delayBetweenEmails ||
      parseInt(process.env.MIN_DELAY_BETWEEN_EMAILS || "2000");
    const hourlyLimit =
      data.hourlyLimit || parseInt(process.env.MAX_EMAILS_PER_HOUR || "200");

    // Save to database
    await pool.query(
      `INSERT INTO scheduled_emails (id, user_id, recipient_email, subject, body, sender_email, scheduled_time, delay_between_emails, hourly_limit, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [
        scheduledEmailId,
        data.userId,
        data.recipientEmail,
        data.subject,
        data.body,
        data.senderEmail,
        data.scheduledTime,
        delayBetweenEmails,
        hourlyLimit,
        "scheduled",
      ],
    );

    // Calculate delay in milliseconds
    const delayMs = data.scheduledTime.getTime() - Date.now();
    const jobData: EmailJobData = {
      id: uuidv4(),
      recipientEmail: data.recipientEmail,
      subject: data.subject,
      body: data.body,
      senderEmail: data.senderEmail,
      userId: data.userId,
      scheduledEmailId,
      delayBetweenEmails,
      hourlyLimit,
    };

    const job = await this.queue.add("send-email", jobData, {
      delay: Math.max(0, delayMs),
      jobId: scheduledEmailId,
      attempts: 3,
      backoff: {
        type: "exponential",
        delay: 2000,
      },
      removeOnComplete: {
        age: 3600, // Remove after 1 hour
      },
    });

    // Update job ID in database
    await pool.query("UPDATE scheduled_emails SET job_id = $1 WHERE id = $2", [
      job.id,
      scheduledEmailId,
    ]);

    console.log(
      `📅 Email scheduled: ${scheduledEmailId} for ${data.scheduledTime}`,
    );
    return scheduledEmailId;
  }

  private async updateEmailStatus(
    emailId: string,
    status: "scheduled" | "sent" | "failed",
    errorMessage?: string,
  ): Promise<void> {
    const query =
      status === "sent"
        ? `UPDATE scheduled_emails SET status = $1, sent_at = CURRENT_TIMESTAMP WHERE id = $2`
        : `UPDATE scheduled_emails SET status = $1, error_message = $3 WHERE id = $2`;

    await pool.query(
      query,
      errorMessage ? [status, emailId, errorMessage] : [status, emailId],
    );
  }

  async getScheduledEmails(userId: string, limit: number = 50): Promise<any[]> {
    const result = await pool.query(
      `SELECT id, recipient_email, subject, scheduled_time, status 
       FROM scheduled_emails 
       WHERE user_id = $1 AND status = 'scheduled'
       ORDER BY scheduled_time DESC
       LIMIT $2`,
      [userId, limit],
    );
    return result.rows;
  }

  async getSentEmails(userId: string, limit: number = 50): Promise<any[]> {
    const result = await pool.query(
      `SELECT id, recipient_email, subject, sent_at, status 
       FROM scheduled_emails 
       WHERE user_id = $1 AND status IN ('sent', 'failed')
       ORDER BY sent_at DESC
       LIMIT $2`,
      [userId, limit],
    );
    return result.rows;
  }

  async close() {
    await this.worker.close();
    await this.queueEvents.close();
    await this.queue.close();
  }
}
