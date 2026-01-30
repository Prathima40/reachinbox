import React, { useState } from "react";
import toast from "react-hot-toast";
import Papa from "papaparse";

interface ComposeEmailModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: any) => Promise<void>;
  isLoading: boolean;
}

export function ComposeEmailModal({
  isOpen,
  onClose,
  onSubmit,
  isLoading,
}: ComposeEmailModalProps) {
  const [emails, setEmails] = useState<string[]>([]);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [scheduledTime, setScheduledTime] = useState("");
  const [senderEmail, setSenderEmail] = useState("noreply@reachinbox.com");
  const [delayBetweenEmails, setDelayBetweenEmails] = useState(2000);
  const [hourlyLimit, setHourlyLimit] = useState(200);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    Papa.parse(file, {
      header: false,
      skipEmptyLines: true,
      complete: (results: any) => {
        const extractedEmails = results.data
          .flat()
          .filter((item: any) => {
            const str = String(item).trim();
            return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(str);
          })
          .map((item: any) => String(item).trim());

        setEmails(extractedEmails);
        toast.success(`${extractedEmails.length} email(s) imported`);
      },
      error: () => {
        toast.error("Failed to parse file");
      },
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!emails.length) {
      toast.error("Please import email addresses");
      return;
    }
    if (!subject.trim()) {
      toast.error("Subject is required");
      return;
    }
    if (!body.trim()) {
      toast.error("Email body is required");
      return;
    }
    if (!scheduledTime) {
      toast.error("Please select a scheduled time");
      return;
    }

    try {
      await onSubmit({
        emails,
        subject,
        body,
        scheduled_time: new Date(scheduledTime).toISOString(),
        sender_email: senderEmail,
        delay_between_emails: delayBetweenEmails,
        hourly_limit: hourlyLimit,
      });

      // Reset form
      setEmails([]);
      setSubject("");
      setBody("");
      setScheduledTime("");
      setSenderEmail("noreply@reachinbox.com");
      setDelayBetweenEmails(2000);
      setHourlyLimit(200);
      onClose();
    } catch (error) {
      console.error("Error:", error);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay fade-in">
      <div className="modal max-w-2xl">
        <h2 className="text-2xl font-bold mb-6">Compose New Email Campaign</h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* File Upload */}
          <div>
            <label className="block text-sm font-medium mb-2">
              Upload Email List (CSV/TXT)
            </label>
            <input
              type="file"
              onChange={handleFileUpload}
              accept=".csv,.txt"
              className="input"
            />
            <p className="text-sm text-gray-500 mt-1">
              📊 {emails.length} email(s) imported
            </p>
          </div>

          {/* Sender Email */}
          <div>
            <label className="block text-sm font-medium mb-2">
              Sender Email
            </label>
            <input
              type="email"
              value={senderEmail}
              onChange={(e) => setSenderEmail(e.target.value)}
              className="input"
              required
            />
          </div>

          {/* Subject */}
          <div>
            <label className="block text-sm font-medium mb-2">Subject</label>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="input"
              placeholder="Email subject"
              required
            />
          </div>

          {/* Body */}
          <div>
            <label className="block text-sm font-medium mb-2">Email Body</label>
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className="input min-h-32"
              placeholder="Email content (HTML supported)"
              required
            />
          </div>

          {/* Scheduled Time */}
          <div>
            <label className="block text-sm font-medium mb-2">
              Scheduled Time
            </label>
            <input
              type="datetime-local"
              value={scheduledTime}
              onChange={(e) => setScheduledTime(e.target.value)}
              className="input"
              required
            />
          </div>

          {/* Advanced Settings */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2">
                Delay Between Emails (ms)
              </label>
              <input
                type="number"
                value={delayBetweenEmails}
                onChange={(e) =>
                  setDelayBetweenEmails(parseInt(e.target.value))
                }
                className="input"
                min="1000"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">
                Hourly Limit
              </label>
              <input
                type="number"
                value={hourlyLimit}
                onChange={(e) => setHourlyLimit(parseInt(e.target.value))}
                className="input"
                min="1"
              />
            </div>
          </div>

          {/* Buttons */}
          <div className="flex gap-4 mt-6">
            <button
              type="submit"
              disabled={isLoading}
              className="btn-primary flex-1 flex items-center justify-center gap-2"
            >
              {isLoading && <span className="spinner w-4 h-4"></span>}
              Schedule Campaign
            </button>
            <button
              type="button"
              onClick={onClose}
              className="btn-secondary flex-1"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
