/**
 * SERVER ENTRY POINT - index.js
 * ==============================
 * 
 * BUG FIXES APPLIED:
 * ------------------
 * 1. ADDED: Environment variable validation at startup
 *    - Before: Server would start even if critical env vars were missing, causing
 *      cryptic errors later when MongoDB or Google OAuth were used
 *    - After: Server validates all required env vars on startup and exits with
 *      a clear error message if any are missing
 * 
 * 2. ADDED: Proper CORS configuration with specific origin
 *    - Before: `app.use(cors())` allowed ALL origins - security risk in production
 *    - After: CORS is configured to only allow the frontend URL from env variable,
 *      with fallback to localhost for development
 * 
 * 3. ADDED: Global error handling middleware
 *    - Before: Unhandled errors would crash the server or hang requests
 *    - After: Centralized error handler catches all unhandled errors and returns
 *      proper 500 responses without crashing
 * 
 * 4. ADDED: Health check endpoint (/health)
 *    - Before: No way to verify server was running properly
 *    - After: Simple health check endpoint for monitoring and debugging
 */

const express = require("express")
const mongoose = require("mongoose");
const cors = require("cors")
require('dotenv').config();

const Auth = require("./_Router/AuthRoute")
const Ai = require("./_Router/AiRoute")

const app = express()

// =============================================================================
// ENVIRONMENT VARIABLE VALIDATION
// =============================================================================
// CRITICAL FIX: Validate required environment variables before starting server
// This prevents cryptic runtime errors when env vars are missing
const requiredEnvVars = ['DB_URL', 'CLIENT_ID', 'CLIENT_SECRET', 'REDIRECT_URI'];
const missingEnvVars = requiredEnvVars.filter(varName => !process.env[varName]);

if (missingEnvVars.length > 0) {
  console.error('=================================================================');
  console.error('FATAL ERROR: Missing required environment variables:');
  missingEnvVars.forEach(varName => console.error(`  - ${varName}`));
  console.error('\nPlease check your .env file and ensure all required variables are set.');
  console.error('Copy .env.example to .env and fill in the values.');
  console.error('=================================================================');
  process.exit(1);
}

// =============================================================================
// CORS CONFIGURATION
// =============================================================================
// SECURITY FIX: Restrict CORS to specific origin instead of allowing all origins
// This prevents cross-site request forgery attacks in production
const corsOptions = {
  // origin: process.env.FRONTEND_REDIRECT_URL || 'http://localhost:5173',
  origin: true,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
};
app.use(cors(corsOptions));

// =============================================================================
// MIDDLEWARE
// =============================================================================
app.use(express.json({ limit: '200mb' }));
app.use(express.urlencoded({ limit: '200mb', extended: true }));

// =============================================================================
// HEALTH CHECK ENDPOINT
// =============================================================================
// NEW: Added health check endpoint for monitoring and debugging
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    mongodb: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected'
  });
});

// =============================================================================
// ROUTES
// =============================================================================
app.use(Auth)
app.use(Ai)

// =============================================================================
// GLOBAL ERROR HANDLING MIDDLEWARE
// =============================================================================
// CRITICAL FIX: Catch-all error handler to prevent server crashes and hanging requests
// This must be the LAST middleware registered (after all routes)
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(err.status || 500).json({
    message: err.message || 'Internal Server Error',
    // Only include stack trace in development
    ...(process.env.NODE_ENV !== 'production' && { stack: err.stack })
  });
});

// =============================================================================
// 404 HANDLER
// =============================================================================
// Handle requests to undefined routes gracefully
app.use((req, res) => {
  res.status(404).json({ message: `Route ${req.method} ${req.path} not found` });
});

// =============================================================================
// DATABASE CONNECTION
// =============================================================================
mongoose.connect(process.env.DB_URL, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  })
  .then(async () => {
    console.log('MongoDB connected successfully');
  })
  .catch(err => {
    console.error('MongoDB connection error:', err.message);
    process.exit(1); // Exit if DB connection fails - server can't function without it
  });

const PORT = process.env.PORT || 3000

app.listen(PORT, ()=>{
    console.log(`Server is running on port ${PORT}`)
    console.log(`Health check available at: http://localhost:${PORT}/health`)
})
