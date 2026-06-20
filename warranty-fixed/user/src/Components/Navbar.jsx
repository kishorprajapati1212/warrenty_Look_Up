/**
 * NAVBAR COMPONENT - Navbar.jsx
 * ==============================
 * 
 * BUG FIXES APPLIED:
 * ------------------
 * 1. CRITICAL FIX: Added navigation after login
 *    - Before: After successful Google login, the user stayed on the same page.
 *      They had to manually click "Dashboard" to see their data. Many users
 *      didn't realize this and thought the app was broken.
 *    - After: After successful login, automatically navigates to /dashboard
 *      so users immediately see their warranty data.
 * 
 * 2. ADDED: Login error handling with popup notification
 *    - Before: Login errors were only logged to console. Users had no feedback
 *      if login failed.
 *    - After: Shows error popup if login process fails.
 * 
 * 3. ADDED: Loading state during login
 *    - Before: Button showed no feedback while login was processing
 *    - After: Button shows "Logging in..." text during authentication
 * 
 * 4. IMPROVED: Logout now navigates to home page
 *    - Before: After logout, user stayed on dashboard (which showed nothing)
 *    - After: After logout, user is redirected to home page
 * 
 * 5. ADDED: User email display
 *    - Before: No visual indication of which account was logged in
 *    - After: Shows truncated email next to the logout button
 */

import { useEffect, useState } from "react";
import { useGoogleLogin } from "@react-oauth/google";
import axios from "axios";
import { useNavigate, useLocation } from "react-router-dom";
import MessagePopup from "./MessagePopup";

const Navbar = () => {
    const [isLogin, setIsLogin] = useState(false);
    const [email, setEmail] = useState(null);
    const [loginLoading, setLoginLoading] = useState(false);
    const [popup, setPopup] = useState(null);
    const Backend_url = import.meta.env.VITE_BACKEND_URL;
    const navigate = useNavigate();
    const location = useLocation();

    const fetchdata = async ({ email, tokenResponse }) => {
        try {
            const res2 = await axios.post(`${Backend_url}/saveAuth`, {
                email: email,
            }, {
                headers: {
                    Authorization: JSON.stringify(tokenResponse)
                }
            });
            console.log(`[Navbar] Auth saved:`, res2.data);
            return true;
        } catch (error) {
            console.error(`[Navbar] Failed to save auth:`, error);
            setPopup({ message: "Login failed. Please try again.", type: "error" });
            return false;
        }
    }

    const login = useGoogleLogin({
        scope: [
            "https://www.googleapis.com/auth/calendar",
            "https://www.googleapis.com/auth/userinfo.email"
        ].join(" "),
        onSuccess: async (tokenResponse) => {
            setLoginLoading(true);
            try {
                const res = await axios.get("https://www.googleapis.com/oauth2/v3/userinfo", {
                    headers: {
                        Authorization: `Bearer ${tokenResponse.access_token}`,
                    },
                });
                const userEmail = res.data.email;
                const success = await fetchdata({ email: userEmail, tokenResponse });

                if (success) {
                    localStorage.setItem("email", userEmail);
                    setIsLogin(true);
                    setEmail(userEmail);

                    // FIX #1: Navigate to dashboard after successful login
                    navigate("/dashboard");
                }
            } catch (error) {
                // FIX #2: Show error popup on login failure
                console.error("Login error:", error);
                setPopup({ message: "Login failed. Please try again.", type: "error" });
            } finally {
                setLoginLoading(false);
            }
        },
        onError: () => {
            console.log("Login Failed");
            setPopup({ message: "Google login failed. Please try again.", type: "error" });
            setLoginLoading(false);
        },
    });

    useEffect(() => {
        const storedEmail = localStorage.getItem("email");
        if (storedEmail) {
            setIsLogin(true);
            setEmail(storedEmail);
        }
    }, []);

    const handleClick = () => {
        if (isLogin) {
            localStorage.removeItem("email");
            setIsLogin(false);
            setEmail(null);
            // FIX #4: Navigate to home after logout
            navigate("/");
        } else {
            login();
        }
    };

    return (
        <>
            {popup && (
                <MessagePopup
                    message={popup.message}
                    type={popup.type}
                    onClose={() => setPopup(null)}
                />
            )}
            <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '12px 24px',
                margin: '20px',
                backgroundColor: 'rgba(255, 255, 255, 0.1)',
                backdropFilter: 'blur(20px)',
                WebkitBackdropFilter: 'blur(20px)',
                borderRadius: '16px',
                boxShadow: '0 8px 32px rgba(0, 0, 0, 0.8)',
                color: '#F2F2F2',
                border: '1px solid rgba(255, 255, 255, 0.15)',
            }}>

                <div style={{ fontWeight: 'bold', fontSize: '18px', cursor: "pointer" }} onClick={() => navigate('/')}>WO-FO</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    {/* FIX #5: Show user email when logged in */}
                    {isLogin && email && (
                        <span style={{
                            fontSize: '12px',
                            opacity: 0.7,
                            maxWidth: '150px',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap'
                        }}>
                            {email}
                        </span>
                    )}
                    {isLogin && (
                        <button
                            onClick={() => navigate("/dashboard")}
                            style={{
                                padding: '8px 16px', backgroundColor: '#F2F2F2', color: '#0D0D0D', border: 'none', borderRadius: '8px',
                                fontWeight: 'bold', cursor: 'pointer', transition: 'background 0.3s ease', margin: "0px 10px"
                            }}
                        >
                            Dashboard
                        </button>
                    )}
                    <button
                        onClick={handleClick}
                        disabled={loginLoading}
                        style={{
                            padding: '8px 16px',
                            backgroundColor: loginLoading ? '#888' : '#F2F2F2',
                            color: '#0D0D0D',
                            border: 'none',
                            borderRadius: '8px',
                            fontWeight: 'bold',
                            cursor: loginLoading ? 'not-allowed' : 'pointer',
                            transition: 'background 0.3s ease'
                        }}
                    >
                        {/* FIX #3: Show loading state during login */}
                        {loginLoading ? "Logging in..." : (isLogin ? "Logout" : "Login")}
                    </button>
                </div>
            </div>
        </>
    );
};

export default Navbar;
