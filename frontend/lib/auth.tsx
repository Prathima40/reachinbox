import React, { createContext, useContext, useState, useEffect } from "react";
import { User } from "../types";
import { apiClient, setAuthToken, getAuthToken } from "./api";

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (
    email: string,
    name: string,
    avatar_url: string,
    google_id: string,
  ) => Promise<void>;
  logout: () => void;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) {
      setAuthToken(token);
      fetchUser();
    } else {
      setLoading(false);
    }
  }, []);

  const fetchUser = async () => {
    try {
      const response = await apiClient.getMe();
      setUser(response.data);
    } catch (error) {
      localStorage.removeItem("token");
      console.error("Failed to fetch user:", error);
    } finally {
      setLoading(false);
    }
  };

  const login = async (
    email: string,
    name: string,
    avatar_url: string,
    google_id: string,
  ) => {
    try {
      const response = await apiClient.login(
        email,
        name,
        avatar_url,
        google_id,
      );
      const { user: userData, token } = response.data;
      setUser(userData);
      localStorage.setItem("token", token);
      setAuthToken(token);
    } catch (error) {
      console.error("Login failed:", error);
      throw error;
    }
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem("token");
    setAuthToken("");
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        logout,
        isAuthenticated: !!user,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
}
