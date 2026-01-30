import React from "react";
import toast from "react-hot-toast";

interface EmailListProps {
  emails: any[];
  loading: boolean;
  empty: string;
  isSent?: boolean;
}

export function EmailList({ emails, loading, empty, isSent }: EmailListProps) {
  if (loading) {
    return (
      <div className="flex justify-center py-8">
        <div className="spinner w-8 h-8 border-4 border-blue-200 border-t-blue-600"></div>
      </div>
    );
  }

  if (!emails || emails.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500 text-lg">{empty}</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="table w-full">
        <thead>
          <tr className="border-b-2 border-gray-200">
            <th className="text-left p-4">Email</th>
            <th className="text-left p-4">Subject</th>
            <th className="text-left p-4">
              {isSent ? "Sent Time" : "Scheduled Time"}
            </th>
            <th className="text-left p-4">Status</th>
          </tr>
        </thead>
        <tbody>
          {emails.map((email) => (
            <tr key={email.id} className="border-b hover:bg-gray-50 transition">
              <td className="p-4 text-sm">
                {email.recipient_email || email.email}
              </td>
              <td className="p-4 text-sm font-medium">{email.subject}</td>
              <td className="p-4 text-sm">
                {new Date(
                  email.scheduled_time || email.sent_at,
                ).toLocaleString()}
              </td>
              <td className="p-4">
                <span
                  className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${
                    email.status === "sent"
                      ? "bg-green-100 text-green-800"
                      : email.status === "failed"
                        ? "bg-red-100 text-red-800"
                        : "bg-blue-100 text-blue-800"
                  }`}
                >
                  {email.status.charAt(0).toUpperCase() + email.status.slice(1)}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
