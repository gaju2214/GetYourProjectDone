// context/AuthContext.jsx
import { createContext, useContext, useState, useEffect } from "react";
import api from '../api';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem("user");
      if (!saved || saved === "undefined" || saved === "null") return null;
      const parsed = JSON.parse(saved);
      return parsed && (parsed.id || parsed.user_id || parsed.userId || parsed.phoneNumber) ? parsed : null;
    } catch {
      return null;
    }
  });

  const [token, setToken] = useState(() => {
    const t = localStorage.getItem("token");
    if (!t || t === "undefined" || t === "null" || t.trim() === "") return null;
    return t;
  });

  // Clean corrupted localStorage on init
  useEffect(() => {
    const currentToken = localStorage.getItem("token");
    const currentUser = localStorage.getItem("user");
    if (currentToken === "undefined" || currentToken === "null" || !currentToken) {
      localStorage.removeItem("token");
      setToken(null);
    }
    if (currentUser === "undefined" || currentUser === "null" || !currentUser) {
      localStorage.removeItem("user");
      setUser(null);
    }
  }, []);

  const login = (userData, authToken) => {
    setUser(userData);
    setToken(authToken);
    if (userData) {
      localStorage.setItem("user", JSON.stringify(userData));
    }
    if (authToken) {
      localStorage.setItem("token", authToken);
    }
  };

  const logout = async () => {
    try {
      await api.post("/api/auth/logout", {}).catch(() => {});
    } catch (e) {}

    setUser(null);
    setToken(null);

    try {
      localStorage.removeItem("user");
      localStorage.removeItem("token");
      sessionStorage.clear();
    } catch (e) {}
  };

  const isValidAuth = Boolean(
    token &&
    token !== "undefined" &&
    token !== "null" &&
    user &&
    (user.id || user.user_id || user.userId || user.phoneNumber)
  );

  return (
    <AuthContext.Provider value={{ user, token, login, logout, isLoggedIn: isValidAuth }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
