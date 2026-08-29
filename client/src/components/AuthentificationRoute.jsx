import React from "react";
import { useSelector } from "react-redux";
import { Navigate, Outlet } from "react-router-dom";

const AuthentificationRoute = () => {
  const { currentUser } = useSelector((state) => state.user);

  if (currentUser) {
    // User is logged in - redirect to appropriate dashboard
    switch (currentUser.role) {
      case "seller":
      case "delivery":
      case "admin":
        return <Navigate to="/dashboard" replace />;
      default:
        return <Navigate to="/" replace />;
    }
  }

  // Not logged in - allow access to auth pages
  return <Outlet />;
};

export default AuthentificationRoute;
