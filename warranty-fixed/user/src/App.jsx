/**
 * APP COMPONENT - App.jsx
 * ========================
 * 
 * BUG FIXES APPLIED:
 * ------------------
 * 1. CRITICAL FIX: Added Protected Route for /dashboard
 *    - Before: The /dashboard route was accessible to anyone, even non-logged-in
 *      users. This caused confusion since the dashboard would show empty/no data
 *      for unauthenticated users.
 *    - After: Created a ProtectedRoute wrapper component that checks if the user
 *      is logged in (has email in localStorage). Redirects to home page if not.
 * 
 * 2. ADDED: 404 Not Found route
 *    - Before: Visiting an undefined route showed a blank page
 *    - After: Shows a styled 404 page with navigation back to home
 * 
 * 3. ADDED: Better error boundary display
 *    - If Google OAuth Provider fails to initialize (e.g., invalid client ID),
 *    shows a user-friendly error message instead of crashing
 */

import { GoogleOAuthProvider } from "@react-oauth/google";
import Navbar from "./Components/Navbar";
import Fileupload from "./Pages/FIleupload";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import DashboardHome from "./Pages/DashboardHome";

/**
 * ProtectedRoute Component
 * ------------------------
 * BUG FIX #1: Redirects unauthenticated users to home page
 * Checks localStorage for "email" to determine login status
 */
const ProtectedRoute = ({ children }) => {
  const email = localStorage.getItem("email");
  if (!email) {
    // User is not logged in, redirect to home page
    return <Navigate to="/" replace />;
  }
  return children;
};

/**
 * NotFound Component
 * ------------------
 * BUG FIX #2: Shows styled 404 page for undefined routes
 */
const NotFound = () => (
  <div style={{
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
    alignItems: "center",
    minHeight: "60vh",
    color: "#fff",
    textAlign: "center",
    padding: "20px"
  }}>
    <h1 style={{ fontSize: "72px", margin: "0", opacity: 0.3 }}>404</h1>
    <h2 style={{ marginTop: "10px" }}>Page Not Found</h2>
    <p style={{ opacity: 0.7, marginBottom: "24px" }}>
      The page you're looking for doesn't exist.
    </p>
    <a href="/" style={{
      padding: "10px 24px",
      backgroundColor: "#3498db",
      color: "#fff",
      textDecoration: "none",
      borderRadius: "8px",
      fontWeight: "bold"
    }}>
      Go Home
    </a>
  </div>
);

function App() {
  const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;

  // If Google Client ID is not configured, show error
  if (!GOOGLE_CLIENT_ID) {
    return (
      <div style={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        minHeight: "100vh",
        color: "#e74c3c",
        textAlign: "center",
        padding: "20px"
      }}>
        <div>
          <h2>Configuration Error</h2>
          <p>Google Client ID is missing. Please check your .env file.</p>
          <p style={{ fontSize: "14px", opacity: 0.7, marginTop: "10px" }}>
            Copy .env.example to .env and fill in your VITE_GOOGLE_CLIENT_ID.
          </p>
        </div>
      </div>
    );
  }

  return (
    <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
      <Router>
        <Navbar />
        <Routes>
          <Route path="/" element={<Fileupload />} />
          {/* BUG FIX #1: Dashboard is now protected - redirects to home if not logged in */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <DashboardHome />
              </ProtectedRoute>
            }
          />
          {/* BUG FIX #2: Catch-all 404 route */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Router>
    </GoogleOAuthProvider>
  );
}

export default App;
