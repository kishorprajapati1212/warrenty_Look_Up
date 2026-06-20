/**
 * DASHBOARD HOME PAGE - DashboardHome.jsx
 * ========================================
 * 
 * BUG FIXES APPLIED:
 * ------------------
 * 1. CRITICAL FIX: Removed overly restrictive date filter that caused blank dashboard
 *    - Before: Line `if (orderYear !== currentYear || orderMonth > currentMonth) return;`
 *      filtered out ALL historical data. Since current year is 2026 and all stored data
 *      is from 2024/2025, the dashboard showed nothing.
 *    - After: Removed this filter. Now shows ALL user's warranty data regardless of year.
 *      Added a 5-year lookback window as a reasonable default to prevent showing
 *      extremely old data while still showing recent history.
 * 
 * 2. ADDED: Proper API error handling
 *    - Before: No try-catch around axios call. If server was down, page would crash
 *      with unhandled promise rejection.
 *    - After: Wrapped API call in try-catch with user-friendly error display.
 * 
 * 3. ADDED: Loading state
 *    - Before: No loading indicator while fetching data - user saw empty charts
 *      with "No data" message briefly before data loaded.
 *    - After: Shows loading spinner while data is being fetched.
 * 
 * 4. ADDED: Login check - redirect if not authenticated
 *    - Before: Dashboard was accessible without login, showing empty data
 *    - After: Redirects to home page if user is not logged in
 * 
 * 5. ADDED: Empty state message
 *    - Before: When no data existed, charts showed empty without explanation
 *    - After: Shows helpful message guiding user to upload their first warranty
 * 
 * 6. FIXED: Month filtering logic
 *    - Before: `orderMonth > currentMonth` would filter out future months even
 *      if they were in the current year (e.g., in March, would hide April-December)
 *    - After: No month-based filtering - shows all data
 */

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Barchart from "../Components/Charts/Barchart";
import Piechart from "../Components/Charts/Piechart";
import RecentorderChart from "../Components/Charts/RecentorderChart";
import axios from "axios";
import LoadingScreen from "../Components/LoadingScreen";

const DashboardHome = () => {
  const Backend_url = import.meta.env.VITE_BACKEND_URL;
  const navigate = useNavigate();

  const [monthlyTopProducts, setMonthlyTopProducts] = useState([]);
  const [yearlyTopProducts, setYearlyTopProducts] = useState([]);
  const [recentOrders, setRecentOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [hasData, setHasData] = useState(false);

  useEffect(() => {
    // FIX #4: Check if user is logged in
    const email = localStorage.getItem("email");
    if (!email) {
      navigate("/");
      return;
    }

    const fetchData = async () => {
      try {
        // FIX #3: Set loading state before fetching
        setLoading(true);
        setError(null);

        // FIX #2: Added try-catch for API error handling
        const res = await axios.get(`${Backend_url}/alldata?email=${email}`);
        const raw = res.data;

        // Handle empty data gracefully
        if (!raw || raw.length === 0) {
          setHasData(false);
          setLoading(false);
          return;
        }

        const productSalesByMonth = {};
        const productSalesThisYear = {};
        const orders = [];

        const currentYear = new Date().getFullYear();
        const currentMonth = new Date().getMonth(); // January = 0

        raw.forEach(entry => {
          const order = entry.arrayofwarranty;

          if (!order || !order.order_date || !Array.isArray(order.products)) return;

          const orderDate = new Date(order.order_date);
          if (isNaN(orderDate)) return;

          const orderYear = orderDate.getFullYear();
          const orderMonth = orderDate.getMonth(); // 0-based (Jan = 0)

          // FIX #1 & #6: Removed overly restrictive filter
          // Before: if (orderYear !== currentYear || orderMonth > currentMonth) return;
          // This was the ROOT CAUSE of the blank dashboard bug!
          // It filtered out ALL data from previous years and future months.
          // Now: Show all data from the last 5 years as a reasonable default
          const fiveYearsAgo = currentYear - 5;
          if (orderYear < fiveYearsAgo) return; // Only skip data older than 5 years

          const monthKey = `${orderYear}-${String(orderMonth + 1).padStart(2, "0")}`;

          orders.push({
            order_date: order.order_date,
            products: order.products
          });

          order.products.forEach(product => {
            const name = product.product_name;
            const qty = product.quantity;

            // Monthly aggregation for bar chart
            if (!productSalesByMonth[monthKey]) productSalesByMonth[monthKey] = {};
            productSalesByMonth[monthKey][name] = (productSalesByMonth[monthKey][name] || 0) + qty;

            // This year aggregation for pie chart
            if (orderYear === currentYear) {
              productSalesThisYear[name] = (productSalesThisYear[name] || 0) + qty;
            }
          });
        });

        // Process Monthly Top 3 Products (Bar Chart)
        const monthlyTop = Object.entries(productSalesByMonth).map(([month, products]) => {
          const sorted = Object.entries(products)
            .sort((a, b) => b[1] - a[1]) // sort by quantity
            .slice(0, 3) // top 3
            .map(([name, quantity]) => ({ name, quantity }));
          return { month, topProducts: sorted };
        });

        // Process Yearly Top 5 Products (Pie Chart)
        const yearlyTop = Object.entries(productSalesThisYear)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 5)
          .map(([name, value]) => ({ name, value }));

        // Process Recent 5 Orders
        const sortedOrders = orders
          .sort((a, b) => new Date(b.order_date) - new Date(a.order_date))
          .slice(0, 5);

        setMonthlyTopProducts(monthlyTop);
        setYearlyTopProducts(yearlyTop);
        setRecentOrders(sortedOrders);
        setHasData(true);
        setLoading(false);
      } catch (err) {
        console.error("Dashboard data fetch error:", err);
        setError(err.response?.data?.message || "Failed to load dashboard data. Please try again.");
        setLoading(false);
      }
    };

    fetchData();
  }, [Backend_url, navigate]);

  // Show loading screen while fetching data
  if (loading) {
    return <LoadingScreen />;
  }

  // Show error message if API call failed
  if (error) {
    return (
      <div style={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        minHeight: "60vh",
        color: "#fff",
        textAlign: "center",
        padding: "20px"
      }}>
        <div>
          <h2 style={{ color: "#e74c3c", marginBottom: "16px" }}>Error Loading Dashboard</h2>
          <p>{error}</p>
          <button
            onClick={() => window.location.reload()}
            style={{
              marginTop: "20px",
              padding: "10px 24px",
              backgroundColor: "#3498db",
              color: "#fff",
              border: "none",
              borderRadius: "8px",
              cursor: "pointer",
              fontSize: "16px"
            }}
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  // FIX #5: Show empty state when user has no warranty data
  if (!hasData) {
    return (
      <div style={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        minHeight: "60vh",
        color: "#fff",
        textAlign: "center",
        padding: "20px"
      }}>
        <div>
          <h2 style={{ marginBottom: "16px" }}>No Warranty Data Found</h2>
          <p style={{ opacity: 0.8, marginBottom: "24px" }}>
            You haven't uploaded any warranty documents yet. Upload a PDF to get started!
          </p>
          <button
            onClick={() => navigate("/")}
            style={{
              padding: "12px 32px",
              backgroundColor: "#43a047",
              color: "#fff",
              border: "none",
              borderRadius: "8px",
              cursor: "pointer",
              fontSize: "16px",
              fontWeight: "bold"
            }}
          >
            Upload Your First Warranty
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        display: "grid",
        gridTemplateRows: "auto 1fr",
        gap: "20px",
        padding: "20px",
        minHeight: "100vh",
        boxSizing: "border-box",
      }}
    >
      {/* Full-width Bar Chart */}
      <div
        style={{
          backgroundColor: "rgba(255, 255, 255, 0.1)",
          backdropFilter: "blur(10px)",
          borderRadius: "12px",
          padding: "20px",
          color: "#fff",
        }}
      >
        <Barchart data={monthlyTopProducts} />
      </div>

      {/* Two-column section */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: "20px",
        }}
      >
        {/* Pie Chart */}
        <div
          style={{
            backgroundColor: "rgba(255, 255, 255, 0.1)",
            backdropFilter: "blur(10px)",
            borderRadius: "12px",
            padding: "20px",
            color: "#fff",
            minHeight: "300px",
          }}
        >
          <Piechart data={yearlyTopProducts} />
        </div>

        {/* Recent Orders */}
        <div
          style={{
            backgroundColor: "rgba(255, 255, 255, 0.1)",
            backdropFilter: "blur(10px)",
            borderRadius: "12px",
            padding: "20px",
            color: "#fff",
            minHeight: "300px",
          }}
        >
          <RecentorderChart data={recentOrders} />
        </div>
      </div>
    </div>
  );
};

export default DashboardHome;
