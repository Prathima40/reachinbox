export interface User {
  id: string;
  email: string;
  name: string;
  avatar_url: string;
}

export interface ScheduledEmail {
  id: string;
  recipient_email: string;
  subject: string;
  scheduled_time: string;
  status: "scheduled" | "sent" | "failed";
}

export interface SentEmail {
  id: string;
  recipient_email: string;
  subject: string;
  sent_at: string;
  status: "sent" | "failed";
}

export interface ScheduleEmailRequest {
  emails: string[];
  subject: string;
  body: string;
  scheduled_time: string;
  sender_email: string;
  delay_between_emails: number;
  hourly_limit: number;
}
