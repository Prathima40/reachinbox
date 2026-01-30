import React, { useState, useEffect } from "react";
import { useAuth } from "../lib/auth";
import { apiClient } from "../lib/api";
import toast, { Toaster } from "react-hot-toast";
import { Header } from "../components/Header";
import { EmailList } from "../components/EmailList";
import { ComposeEmailModal } from "../components/ComposeEmailModal";
import { LoginPage } from "../components/LoginPage";

export default function Dashboard() {
  const { user, loading: authLoading, logout, isAuthenticated } = useAuth();
  const [tab, setTab] = useState<"scheduled" | "sent">("scheduled");
  const [scheduledEmails, setScheduledEmails] = useState<any[]>([]);
  const [sentEmails, setSentEmails] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [isComposeOpen, setIsComposeOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      fetchEmails();
      // Refresh every 5 seconds
      const interval = setInterval(fetchEmails, 5000);
      return () => clearInterval(interval);
    }
  }, [isAuthenticated]);

  const fetchEmails = async () => {
    if (!isAuthenticated) return;
    try {
      setLoading(true);
      const [scheduledRes, sentRes] = await Promise.all([
        apiClient.getScheduledEmails(),
        apiClient.getSentEmails(),
      ]);
      setScheduledEmails(scheduledRes.data || []);
      setSentEmails(sentRes.data || []);
    } catch (error) {
      console.error("Failed to fetch emails:", error);
      toast.error("Failed to load emails");
    } finally {
      setLoading(false);
    }
  };

  const handleScheduleEmails = async (data: any) => {
    try {
      setIsSubmitting(true);
      const response = await apiClient.scheduleEmails(data);
      toast.success(
        `${response.data.scheduled_count} email(s) scheduled successfully!`,
      );
      await fetchEmails();
    } catch (error: any) {
      toast.error(error.response?.data?.error || "Failed to schedule emails");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLogout = () => {
    logout();
    toast.success("Logged out successfully");
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-600 to-purple-700 flex items-center justify-center">
        <div className="text-white text-center">
          <div className="w-12 h-12 border-4 border-white border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p>Loading...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <LoginPage />;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Toaster position="top-right" />
      <Header user={user} onLogout={handleLogout} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Action Button */}
        <div className="mb-8 flex justify-between items-center">
          <h2 className="text-3xl font-bold text-gray-800">Dashboard</h2>
          <button
            onClick={() => setIsComposeOpen(true)}
            className="btn-primary flex items-center gap-2"
          >
            ✉️ Compose New Email
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-4 mb-6 border-b border-gray-200">
          <button
            onClick={() => setTab("scheduled")}
            className={`px-4 py-3 font-semibold transition-colors ${
              tab === "scheduled"
                ? "border-b-2 border-blue-600 text-blue-600"
                : "text-gray-600 hover:text-gray-800"
            }`}
          >
            📅 Scheduled Emails ({scheduledEmails.length})
          </button>
          <button
            onClick={() => setTab("sent")}
            className={`px-4 py-3 font-semibold transition-colors ${
              tab === "sent"
                ? "border-b-2 border-blue-600 text-blue-600"
                : "text-gray-600 hover:text-gray-800"
            }`}
          >
            ✅ Sent Emails ({sentEmails.length})
          </button>
        </div>

        {/* Email Lists */}
        <div className="card">
          {tab === "scheduled" ? (
            <EmailList
              emails={scheduledEmails}
              loading={loading}
              empty="No scheduled emails yet. Click 'Compose New Email' to get started!"
            />
          ) : (
            <EmailList
              emails={sentEmails}
              loading={loading}
              empty="No sent emails yet"
              isSent
            />
          )}
        </div>
      </main>

      {/* Compose Modal */}
      <ComposeEmailModal
        isOpen={isComposeOpen}
        onClose={() => setIsComposeOpen(false)}
        onSubmit={handleScheduleEmails}
        isLoading={isSubmitting}
      />
    </div>
  );
}
