import React, { useEffect } from "react";
import { useRouter } from "next/router";
import { GoogleLogin, GoogleOAuthProvider } from "@react-oauth/google";
import { useAuth } from "../lib/auth";
import toast, { Toaster } from "react-hot-toast";
import jwt_decode from "jwt-decode";

function LoginContent() {
  const router = useRouter();
  const { login } = useAuth();

  const handleLoginSuccess = async (credentialResponse: any) => {
    try {
      const decoded: any = jwt_decode(credentialResponse.credential);
      const { email, name, picture, sub } = decoded;

      await login(email, name, picture, sub);
      toast.success("Login successful!");
      router.push("/dashboard");
    } catch (error) {
      console.error("Login error:", error);
      toast.error("Login failed");
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-600 to-purple-700 flex items-center justify-center px-4">
      <Toaster position="top-right" />
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-8">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg flex items-center justify-center text-white font-bold text-3xl mx-auto mb-4">
            R
          </div>
          <h1 className="text-3xl font-bold text-gray-800 mb-2">ReachInbox</h1>
          <p className="text-gray-600">Email Scheduler Dashboard</p>
        </div>

        <GoogleLogin
          onSuccess={handleLoginSuccess}
          onError={() => toast.error("Login failed")}
        />

        <div className="mt-8 space-y-3 text-sm text-gray-600">
          <div className="flex items-start gap-3">
            <span className="text-xl">✨</span>
            <p>Schedule emails at scale with BullMQ</p>
          </div>
          <div className="flex items-start gap-3">
            <span className="text-xl">⚡</span>
            <p>Real-time tracking & analytics</p>
          </div>
          <div className="flex items-start gap-3">
            <span className="text-xl">🚀</span>
            <p>Production-ready scheduler with persistence</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Login() {
  const googleClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

  if (!googleClientId) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-red-50">
        <div className="text-center p-8 bg-white rounded-lg shadow">
          <h2 className="text-xl font-bold text-red-600 mb-2">
            Configuration Error
          </h2>
          <p className="text-gray-600">
            NEXT_PUBLIC_GOOGLE_CLIENT_ID is not configured
          </p>
          <p className="text-sm text-gray-500 mt-4">
            Add it to .env.local or set it in your deployment environment
          </p>
        </div>
      </div>
    );
  }

  return (
    <GoogleOAuthProvider clientId={googleClientId}>
      <LoginContent />
    </GoogleOAuthProvider>
  );
}
