import React from "react";

export function LoginPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-600 to-purple-700 flex items-center justify-center px-4">
      <div className="card max-w-md w-full shadow-2xl">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg flex items-center justify-center text-white font-bold text-3xl mx-auto mb-4">
            R
          </div>
          <h1 className="text-3xl font-bold text-gray-800 mb-2">ReachInbox</h1>
          <p className="text-gray-600">Email Scheduler Dashboard</p>
        </div>

        <div
          id="google-login-button"
          className="flex justify-center mb-6"
        ></div>

        <div className="space-y-4 text-sm text-gray-600">
          <p>✨ Schedule emails at scale</p>
          <p>⚡ Real-time tracking & analytics</p>
          <p>🚀 Production-ready scheduler</p>
        </div>
      </div>
    </div>
  );
}
