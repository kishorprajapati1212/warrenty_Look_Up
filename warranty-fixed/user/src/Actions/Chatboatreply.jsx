/**
 * CHATBOT REPLY - Chatboatreply.jsx
 * ==================================
 * 
 * BUG FIXES APPLIED:
 * ------------------
 * 1. CRITICAL FIX: Added comprehensive error handling for API failures
 *    - Before: If the Gemini API returned an error, non-JSON response, or
 *      if JSON.parse() failed, the entire app would crash with an unhandled
 *      exception. There was no try-catch around the API call or JSON parsing.
 *    - After: Wrapped everything in try-catch. Returns user-friendly errors
 *      for different failure scenarios:
      - API call fails (network error, invalid key)
 *      - API returns unexpected response format
 *      - JSON parsing fails (malformed response)
 *      - Required fields are missing from response
 * 
 * 2. ADDED: Response validation
 *    - Before: No validation of the parsed JSON structure
 *    - After: Validates that response has required fields (order_date, products array)
 *      before returning it to the caller
 * 
 * 3. ADDED: API key validation
 *    - Before: Would make API call even if API key was missing
 *    - After: Returns clear error if API key or URL is missing
 * 
 * 4. ADDED: Timeout handling
 *    - Before: API calls could hang indefinitely
 *    - After: Added 30-second timeout to prevent hanging requests
 * 
 * 5. IMPROVED: Error messages
 *    - Before: Generic errors or silent failures
 *    - After: Specific error messages help identify the root cause quickly
 */

import axios from "axios";

/**
 * Sends PDF text content to Gemini API for structured data extraction
 * @param {string} Gemini_api - The Gemini API base URL
 * @param {string} Gemini_key - The Gemini API key
 * @param {string} textContent - Extracted text from PDF
 * @returns {Promise<Object>} - Structured warranty data object
 * @throws {Error} - With descriptive message if extraction fails
 */
const chatboat = async ({ Gemini_api, Gemini_key, textContent }) => {
    // BUG FIX #3: Validate API configuration
    if (!Gemini_api) {
        throw new Error("Gemini API URL is not configured. Check your .env file.");
    }
    if (!Gemini_key) {
        throw new Error("Gemini API Key is not configured. Check your .env file.");
    }
    if (!textContent || textContent.trim().length === 0) {
        throw new Error("No text content provided from PDF.");
    }

    const prompt = `
You are an AI that extracts structured data from plain text.

From the following PDF text:
1. Extract the **single order date** in "YYYY-MM-DD" format.
2. Extract a list of products. For each product, provide:
   - "product_name"
   - "product_type" (e.g., "smartphone", "smartwatch", "laptop", etc.)
   - "warranty_type" (e.g., "manufacturer", "repairing", "extended")
   - "warranty_duration" as an object:
     {
       "value": (number),
       "unit": "months" or "years"
     }
   - "quantity" (number of units purchased)

If a product has **no warranty details mentioned**, assume:
- "warranty_type": "manufacturer"
- "warranty_duration": { "value": 12, "unit": "months" }

Exclude products that are clearly small accessories or items unlikely to have a warranty (e.g., plastic covers, cables, add-ons).

Return the result in the following **valid JSON format only** (no explanation or markdown):

{
  "order_date": "YYYY-MM-DD",
  "products": [
    {
      "product_name": "Product A",
      "product_type": "smartphone",
      "warranty_type": "manufacturer",
      "warranty_duration": {
        "value": 12,
        "unit": "months"
      },
      "quantity": 1
    }
  ]
}

Here is the extracted PDF text:
${textContent}
`;

    try {
        // BUG FIX #4: Added timeout to prevent hanging requests
        const response = await axios.post(
            `${Gemini_api}?key=${Gemini_key}`,
            { contents: [{ parts: [{ text: prompt }] }] },
            { 
                headers: { "Content-Type": "application/json" },
                timeout: 30000 // 30 second timeout
            }
        );

        // BUG FIX #1: Handle unexpected API response structure
        const candidate = response.data?.candidates?.[0];
        if (!candidate) {
            throw new Error("AI response did not contain any candidates. The API may be experiencing issues.");
        }

        const reply = candidate.content?.parts?.[0]?.text?.trim();
        if (!reply) {
            throw new Error("AI returned an empty response. Please try again with a different PDF.");
        }

        // Clean markdown code blocks if present
        const cleaned = reply.replace(/```json|```/g, "").trim();

        // BUG FIX #1: Handle JSON parse failures gracefully
        let replyjson;
        try {
            replyjson = JSON.parse(cleaned);
        } catch (parseError) {
            console.error("[Chatboatreply] JSON parse error:", parseError);
            console.error("[Chatboatreply] Raw response:", reply);
            throw new Error(
                "AI returned an invalid response format. This can happen with complex PDFs. " +
                "Please try uploading a clearer PDF or one with simpler formatting."
            );
        }

        // BUG FIX #2: Validate response structure
        if (!replyjson.order_date) {
            throw new Error("AI response is missing 'order_date' field.");
        }

        if (!Array.isArray(replyjson.products)) {
            throw new Error("AI response is missing 'products' array or it's not an array.");
        }

        if (replyjson.products.length === 0) {
            throw new Error("AI could not find any products in the PDF. Please check the PDF content.");
        }

        return replyjson;

    } catch (error) {
        // BUG FIX #1: Distinguish between our thrown errors and axios errors
        if (error.response) {
            // Axios error with response (e.g., 401, 403, 429)
            const status = error.response.status;
            if (status === 401 || status === 403) {
                throw new Error(`API authentication failed (HTTP ${status}). Please check your Gemini API key.`);
            } else if (status === 429) {
                throw new Error(`API rate limit exceeded (HTTP 429). Please wait a moment and try again.`);
            } else {
                throw new Error(`AI API error (HTTP ${status}): ${error.response.data?.error?.message || "Unknown error"}`);
            }
        } else if (error.request) {
            // Axios error with no response (network error)
            throw new Error("Network error: Could not reach the AI service. Please check your internet connection.");
        } else if (error.code === 'ECONNABORTED') {
            // BUG FIX #4: Timeout error
            throw new Error("AI service timed out after 30 seconds. Please try again.");
        } else {
            // Error we threw ourselves or other error
            throw error;
        }
    }
};

export default chatboat;
