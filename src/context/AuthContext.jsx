import { useState, useEffect } from "react";
import api from "../api/axios";
import {AuthContext} from "./auth-context"

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkSession = async () => {
      try {
        const response = await api.get("/api/auth/me");
        setUser(response.data.user);
      } catch (error) {
        console.error(error);
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    checkSession();
  }, []);

  // re-reads the signed-in person from the server (e.g. after the password change)
  const refresh = async () => {
    try {
      const response = await api.get("/api/auth/me");
      setUser(response.data.user);
      return response.data.user;
    } catch (error) {
      console.error(error);
      setUser(null);
      return null;
    }
  };

  const loginAdmin = async (credentials) => {
    const response = await api.post("/api/admin/login", credentials);
    setUser(response.data.user);
    return response.data.user;
  };

  const loginPartner = async (credentials) => {
    const response = await api.post("/api/partner/login", credentials);
    setUser(response.data.user);
    return response.data.user;
  };

  const logout = async () => {
    try {
      await api.post("/api/auth/logout");
    } catch (error) {
      console.error(error);
    } finally {
      setUser(null);
    }
  };

  const value = {
    user,
    loading,
    loginAdmin,
    loginPartner,
    logout,
    refresh,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

