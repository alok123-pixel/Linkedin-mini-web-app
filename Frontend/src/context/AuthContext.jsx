
import {
  createContext,
  useCallback,
  useContext,
  useState,
  useEffect,
} from "react";

import api from "../services/api";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Check existing authentication session
  const checkAuth = async () => {
    try {
      const response = await api.get("/auth/me");
      setUser(response.data.user);
    } catch (error) {
      // If access token is expired, try refreshing it
      try {
        await api.post("/auth/refresh");

        const response = await api.get("/auth/me");
        setUser(response.data.user);
      } catch (refreshError) {
        setUser(null);
      }
    } finally {
      setLoading(false);
    }
  };

  // Run once when application loads
  useEffect(() => {
    checkAuth();
  }, []);

  // Login (Candidate / Company)
  const login = async (userData) => {
    const response = await api.post("/auth/login", userData);
    setUser(response.data.user);
    return response.data;
  };

  // Admin Login
  const adminLogin = async (userData) => {
    const response = await api.post("/auth/admin/login", userData);
    setUser(response.data.user);
    return response.data;
  };

  // Register
  const register = async (userData) => {
    const response = await api.post("/auth/register", userData);
    return response.data;
  };

  const updateUserProfileImage = useCallback((profileImage) => {
    setUser((previous) =>
      previous ? { ...previous, profileImage: profileImage || "" } : previous
    );
  }, []);

  // Logout
  const logout = async () => {
    try {
      await api.post("/auth/logout");
    } finally {
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        updateUserProfileImage,
        loading,
        login,
        adminLogin,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
