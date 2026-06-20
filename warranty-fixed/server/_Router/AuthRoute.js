/**
 * AUTHENTICATION & WARRANTY ROUTES - AuthRoute.js
 * ================================================
 * 
 * BUG FIXES APPLIED:
 * ------------------
 * 1. FIXED: /saveAuth now validates required inputs
 *    - Before: No validation on email or token - could crash if email was missing
 *    - After: Returns 400 Bad Request with descriptive message if email or token is missing
 * 
 * 2. FIXED: /calender now validates request data before processing
 *    - Before: Would crash with "Cannot read properties of undefined" if data.products
 *      was missing or not an array
 *    - After: Validates email, data, and data.products before processing. Returns
 *      clear error messages for invalid input.
 * 
 * 3. FIXED: /calender now validates calendar event dates
 *    - Before: Could create calendar events with invalid dates
 *    - After: Validates that warning_date is a valid date string before creating event
 * 
 * 4. FIXED: /calender now handles calendar API errors per-event
 *    - Before: If one event failed, the entire request failed and no warranties were saved
 *    - After: Continues processing remaining events if one fails, reports partial success
 * 
 * 5. FIXED: /alldata now validates email query parameter
 *    - Before: Would query with undefined email and return empty array silently
 *    - After: Returns 400 Bad Request if email parameter is missing
 * 
 * 6. FIXED: All routes now use proper JSON error responses
 *    - Before: Some routes returned plain strings (e.g., res.status(500).json("Internal fail"))
 *    - After: All routes return consistent JSON objects with message and optional error fields
 * 
 * 7. ADDED: Better error logging with context
 *    - Before: Generic console.log/error statements
 *    - After: Descriptive error messages with route context for easier debugging
 */

const express = require("express");
const { google } = require("googleapis");

const router = express.Router();
require("dotenv").config();

const authModel = require("../_Model/AuthModel");
const warrantyModel = require("../_Model/Warranty_data");

const auth = new google.auth.OAuth2(
    process.env.CLIENT_ID,
    process.env.CLIENT_SECRET,
    process.env.REDIRECT_URI
)

// =============================================================================
// POST /saveAuth - Save/update user authentication token
// =============================================================================
router.post("/saveAuth", async (req, res) => {
    try {
        const token = req.headers.authorization;
        const { email } = req.body;

        // BUG FIX #1: Validate required inputs
        if (!email) {
            return res.status(400).json({ 
                message: "Bad Request: email is required in request body" 
            });
        }

        if (!token) {
            return res.status(400).json({ 
                message: "Bad Request: Authorization header with token is required" 
            });
        }

        let tokenData;
        try {
            tokenData = JSON.parse(token);
        } catch (parseError) {
            return res.status(400).json({ 
                message: "Bad Request: Authorization header must be valid JSON" 
            });
        }

        const authSave = await authModel.findOneAndUpdate(
            { email: email },
            { arrayofemail: tokenData },
            { upsert: true, new: true }
        );

        console.log(`[saveAuth] Token saved for user: ${email}`);

        res.status(200).json({ message: "Success: Login saved successfully" });
    } catch (error) {
        console.error(`[saveAuth] Error:`, error.message);
        res.status(500).json({ message: "Internal server error", error: error.message });
    }
});

// =============================================================================
// POST /calender - Add warranty reminder events to Google Calendar
// =============================================================================
router.post("/calender", async (req, res) => {
    try {
        const { email, data } = req.body;

        // BUG FIX #2: Validate request data before processing
        if (!email) {
            return res.status(400).json({ message: "Bad Request: email is required" });
        }

        if (!data) {
            return res.status(400).json({ message: "Bad Request: data object is required" });
        }

        if (!Array.isArray(data.products)) {
            return res.status(400).json({ 
                message: "Bad Request: data.products must be an array" 
            });
        }

        if (data.products.length === 0) {
            return res.status(400).json({ 
                message: "Bad Request: data.products array cannot be empty" 
            });
        }

        // Verify user has authenticated with Google
        const User_token = await authModel.findOne({ email });

        if (!User_token || !User_token.arrayofemail) {
            return res.status(400).json({ 
                message: "User not authenticated. Please login with Google first." 
            });
        }

        const auth = new google.auth.OAuth2();
        auth.setCredentials(User_token.arrayofemail);

        const calendar = google.calendar({ version: "v3", auth });

        const insertedEvents = [];
        const failedEvents = [];

        for (const product of data.products) {
            // Validate product has warranties array
            if (!Array.isArray(product.warranties)) {
                console.warn(`[calender] Product "${product.product_name}" has no warranties array, skipping`);
                continue;
            }

            for (const warranty of product.warranties) {
                // BUG FIX #3: Validate calendar event dates before creating
                if (!warranty.warning_date || isNaN(new Date(warranty.warning_date).getTime())) {
                    console.warn(`[calender] Invalid warning_date for ${product.product_name}, skipping event`);
                    failedEvents.push({
                        product: product.product_name,
                        reason: "Invalid warning_date"
                    });
                    continue;
                }

                const event = {
                    summary: `Warranty ends in 7 days: ${product.product_name}`,
                    description: `Warranty type: ${warranty.type}, Ends on: ${warranty.warranty_end || 'N/A'}`,
                    start: {
                        date: warranty.warning_date,
                        timeZone: "Asia/Kolkata"
                    },
                    end: {
                        date: warranty.warning_date,
                        timeZone: "Asia/Kolkata"
                    }
                };

                try {
                    const response = await calendar.events.insert({
                        calendarId: "primary",
                        resource: event
                    });
                    insertedEvents.push(response.data.id);
                } catch (calendarError) {
                    // BUG FIX #4: Handle per-event errors gracefully
                    console.error(`[calender] Failed to insert event for ${product.product_name}:`, calendarError.message);
                    failedEvents.push({
                        product: product.product_name,
                        reason: calendarError.message
                    });
                }
            }
        }

        // Save warranty data to database regardless of calendar event success
        await warrantyModel.create({
            email: email,
            arrayofwarranty: data
        });

        const responsePayload = {
            message: `Events processed: ${insertedEvents.length} succeeded, ${failedEvents.length} failed. Warranty data saved successfully.`,
            eventsAdded: insertedEvents.length
        };

        if (failedEvents.length > 0) {
            responsePayload.failedEvents = failedEvents;
        }

        res.status(200).json(responsePayload);

    } catch (error) {
        console.error("[calender] Error:", error.message);
        res.status(500).json({ message: "Internal server error", error: error.message });
    }
});

// =============================================================================
// GET /alldata - Fetch all warranty data for a user
// =============================================================================
router.get("/alldata", async (req, res) => {
    try {
        const { email } = req.query;

        // BUG FIX #5: Validate email query parameter
        if (!email) {
            return res.status(400).json({ 
                message: "Bad Request: email query parameter is required" 
            });
        }

        const data = await warrantyModel.find({ email });

        res.status(200).json(data);
    } catch (error) {
        console.error(`[alldata] Error:`, error.message);
        res.status(500).json({ message: "Internal server error", error: error.message });
    }
});

module.exports = router;
