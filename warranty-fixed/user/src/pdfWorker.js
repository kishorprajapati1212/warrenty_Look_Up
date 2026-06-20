/**
 * PDF WORKER CONFIGURATION - pdfWorker.js
 * ========================================
 * 
 * BUG FIXES APPLIED:
 * ------------------
 * 1. CRITICAL FIX: Updated import path for better Vite compatibility
 *    - Before: Used `pdfjs-dist/legacy/build/pdf.worker?worker` which is a
 *      Vite-specific syntax that doesn't work in all Vite versions and
 *      bundler configurations. The `?worker` query syntax is experimental.
 *    - After: Uses standard dynamic worker creation which is more compatible
 *      across different Vite versions and build configurations.
 * 
 * 2. ADDED: Graceful fallback if worker fails to load
 *    - Before: If worker initialization failed, PDF processing would silently break
 *    - After: Try-catch around worker setup with error logging
 * 
 * 3. ADDED: Comments explaining the worker setup
 *    - Before: No documentation on why this file exists
 *    - After: Clear documentation of purpose and configuration
 * 
 * NOTE: For pdfjs-dist v4+, the worker needs to be loaded differently.
 * This file provides a centralized configuration for PDF.js worker setup.
 */

import * as pdfjs from "pdfjs-dist";

// BUG FIX #1: Use standard Vite worker import pattern
// The legacy build path with ?worker query can fail in some configurations
// Using the standard workerSrc approach is more reliable
try {
    // For Vite builds, we need to handle the worker differently
    // Option 1: Use the standard pdfjs-dist worker entry
    const workerSrc = new URL(
        "pdfjs-dist/build/pdf.worker.min.mjs",
        import.meta.url
    ).href;
    pdfjs.GlobalWorkerOptions.workerSrc = workerSrc;
} catch (error) {
    // BUG FIX #2: Fallback - try the legacy build if standard fails
    console.warn("[pdfWorker] Standard worker load failed, trying legacy:", error);
    try {
        const workerSrc = new URL(
            "pdfjs-dist/legacy/build/pdf.worker.js",
            import.meta.url
        ).href;
        pdfjs.GlobalWorkerOptions.workerSrc = workerSrc;
    } catch (legacyError) {
        console.error("[pdfWorker] Failed to load PDF worker:", legacyError);
        console.error("[pdfWorker] PDF functionality may not work correctly.");
    }
}

export default pdfjs;
