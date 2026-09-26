import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function ProtectedRoute({ children }) {
  const { isLoggedIn, user, token } = useAuth();
  const location = useLocation();

  const tokenInStorage = localStorage.getItem("token");
  const isValid =
    isLoggedIn &&
    Boolean(token && token !== "undefined" && token !== "null") &&
    Boolean(user && (user.id || user.user_id || user.userId || user.phoneNumber)) &&
    Boolean(tokenInStorage && tokenInStorage !== "undefined" && tokenInStorage !== "null");

  if (!isValid) {
    const redirectPath = encodeURIComponent(location.pathname + location.search);
    return (
      <Navigate
        to={`/auth/login?redirect=${redirectPath}`}
        state={{ from: location, ...(location.state || {}) }}
        replace
      />
    );
  }

  return children;
}
