/**
 * AI TEST ROUTE - AiRoute.js
 * ===========================
 * 
 * BUG FIXES APPLIED:
 * ------------------
 * 1. CRITICAL FIX: /aitest now sends a proper HTTP response
 *    - Before: The route only logged "hello" to console but never sent a response
 *      back to the client. This caused the HTTP request to hang indefinitely,
 *      eventually timing out. This is a critical bug as it wastes server resources
 *      and prevents the client from knowing the request was received.
 *    - After: Route now sends a proper JSON response back to the client.
 * 
 * 2. ADDED: Proper request body handling
 *    - Before: Request body was commented out and not used
 *    - After: Route accepts and echoes back the textContent for testing purposes
 * 
 * 3. ADDED: Input validation
 *    - Before: No validation on request body
 *    - After: Returns 400 if textContent is missing
 * 
 * 4. ADDED: Consistent error handling
 *    - Before: Only logged errors, didn't send error response
 *    - After: Catches errors and sends proper 500 response with error details
 */

const express = require("express");

const router = express.Router();

// =============================================================================
// POST /aitest - Test endpoint for AI integration
// =============================================================================
router.post("/aitest", async (req, res) => {
    try {
        // Log request received (for debugging purposes)
        console.log("[aitest] Request received");
        
        // Extract textContent from request body
        const { textContent } = req.body;
        
        // NEW: Validate that textContent was provided
        if (!textContent) {
            return res.status(400).json({ 
                message: "Bad Request: textContent is required in request body" 
            });
        }
        
        // CRITICAL FIX: Send a proper response back to the client
        // Before: This line was missing, causing the request to hang!
        res.status(200).json({ 
            message: "AI test endpoint working",
            received: textContent,
            timestamp: new Date().toISOString()
        });
        
    } catch (error) {
        console.error("[aitest] Error:", error);
        // NEW: Send error response instead of just logging
        res.status(500).json({ 
            message: "Internal server error", 
            error: error.message 
        });
    }
});

module.exports = router;
