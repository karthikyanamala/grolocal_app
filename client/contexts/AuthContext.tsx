import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { apiRequest, getApiUrl } from "@/lib/query-client";

interface User {
  id: string;
  phone: string;
  name: string | null;
  isAdmin: boolean | null;
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  sendOtp: (phone: string) => Promise<boolean>;
  verifyOtp: (phone: string, otp: string) => Promise<boolean>;
  updateProfile: (name: string) => Promise<boolean>;
  toggleAdmin: () => Promise<boolean>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const USER_STORAGE_KEY = "@grolocal_user";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const stored = await AsyncStorage.getItem(USER_STORAGE_KEY);
      if (stored) {
        setUser(JSON.parse(stored));
      }
    } catch (error) {
      console.error("Failed to load user:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const sendOtp = async (phone: string): Promise<boolean> => {
    try {
      const response = await apiRequest("POST", "/api/auth/send-otp", { phone });
      const data = await response.json();
      return data.success;
    } catch (error) {
      console.error("Send OTP error:", error);
      return false;
    }
  };

  const verifyOtp = async (phone: string, otp: string): Promise<boolean> => {
    try {
      const response = await apiRequest("POST", "/api/auth/verify-otp", { phone, otp });
      const data = await response.json();
      if (data.success && data.user) {
        setUser(data.user);
        await AsyncStorage.setItem(USER_STORAGE_KEY, JSON.stringify(data.user));
        return true;
      }
      return false;
    } catch (error) {
      console.error("Verify OTP error:", error);
      return false;
    }
  };

  const updateProfile = async (name: string): Promise<boolean> => {
    if (!user) return false;
    try {
      const response = await apiRequest("PUT", `/api/user/${user.id}`, { name });
      const updatedUser = await response.json();
      setUser(updatedUser);
      await AsyncStorage.setItem(USER_STORAGE_KEY, JSON.stringify(updatedUser));
      return true;
    } catch (error) {
      console.error("Update profile error:", error);
      return false;
    }
  };

  const toggleAdmin = async (): Promise<boolean> => {
    if (!user) return false;
    try {
      const response = await apiRequest("PUT", `/api/user/${user.id}`, { isAdmin: !user.isAdmin });
      const updatedUser = await response.json();
      setUser(updatedUser);
      await AsyncStorage.setItem(USER_STORAGE_KEY, JSON.stringify(updatedUser));
      return true;
    } catch (error) {
      console.error("Toggle admin error:", error);
      return false;
    }
  };

  const logout = async () => {
    await AsyncStorage.removeItem(USER_STORAGE_KEY);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: !!user,
        sendOtp,
        verifyOtp,
        updateProfile,
        toggleAdmin,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
