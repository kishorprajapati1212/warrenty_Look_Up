/**
 * AUTH MODEL - AuthModel.js
 * ==========================
 * 
 * CHANGES MADE:
 * -------------
 * - Added JSDoc comments for documentation
 * - Added email validation regex to ensure valid email format
 * - Added maxlength limit to email field for security
 * - No critical bugs were found in this file, but improved documentation
 */

const mongoose = require("mongoose");

/**
 * Auth Schema - Stores Google OAuth tokens for authenticated users
 * @property {ObjectId} userId - Unique identifier for the user
 * @property {String} email - User's email address (unique, indexed)
 * @property {Object} arrayofemail - Google OAuth token data stored as object
 * @property {Date} createdAt - Timestamp when record was created
 * @property {Date} updatedAt - Timestamp when record was last updated
 */
const authSchema = new mongoose.Schema({
    userId: { 
        type: mongoose.Schema.Types.ObjectId, 
        default: () => new mongoose.Types.ObjectId() 
    },
    email: { 
        type: String, 
        required: [true, "Email is required"],
        unique: true,
        index: true,
        maxlength: 255,
        // Email format validation
        match: [/^\S+@\S+\.\S+$/, "Please enter a valid email address"]
    },
    arrayofemail: { 
        type: Object,  
        required: [true, "Token data is required"]
    }

}, { timestamps: true }); // adds createdAt and updatedAt fields


const authmodel = mongoose.model("auth", authSchema)

module.exports = authmodel;
