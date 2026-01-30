import axios, { AxiosInstance } from "axios";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api";

let token: string | null = null;

const api: AxiosInstance = axios.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Add token to requests
api.interceptors.request.use((config) => {
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const setAuthToken = (t: string) => {
  token = t;
};

export const getAuthToken = () => token;

export const apiClient = {
  // Auth
  login: (email: string, name: string, avatar_url: string, google_id: string) =>
    api.post("/auth", { email, name, avatar_url, google_id }),

  getMe: () => api.get("/auth/me"),

  // Emails
  scheduleEmails: (data: any) => api.post("/emails/schedule", data),

  getScheduledEmails: () => api.get("/emails/scheduled"),

  getSentEmails: () => api.get("/emails/sent"),
};

export default api;
