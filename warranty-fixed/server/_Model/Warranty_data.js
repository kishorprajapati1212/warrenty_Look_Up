/**
 * WARRANTY DATA MODEL - Warranty_data.js
 * =======================================
 * 
 * CHANGES MADE:
 * -------------
 * - Added JSDoc comments for documentation
 * - Added email validation regex
 * - Improved field descriptions
 * - No critical bugs were found in this file, but improved documentation
 */

const mongoose = require("mongoose");

/**
 * Warranty Schema - Stores warranty records for users
 * @property {String} email - User's email address (indexed for fast queries)
 * @property {Object} arrayofwarranty - Complete warranty data object including:
 *   - order_date: Date when products were purchased
 *   - products: Array of products with warranty details
 * @property {Date} createdAt - Timestamp when record was created
 * @property {Date} updatedAt - Timestamp when record was last updated
 */
const warrantySchema = new mongoose.Schema({
    email: { 
        type: String, 
        required: [true, "Email is required"],
        index: true,
        maxlength: 255,
        match: [/^\S+@\S+\.\S+$/, "Please enter a valid email address"]
    },
    arrayofwarranty: { 
        type: Object,  
        required: [true, "Warranty data is required"]
    }

}, { timestamps: true }); // adds createdAt and updatedAt fields


const warrantymodel = mongoose.model("warranty", warrantySchema)

module.exports = warrantymodel;
