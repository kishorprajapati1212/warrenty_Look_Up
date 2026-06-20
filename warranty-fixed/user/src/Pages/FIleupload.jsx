/**
 * FILE UPLOAD PAGE - FIleupload.jsx
 * ==================================
 * 
 * BUG FIXES APPLIED:
 * ------------------
 * 1. CRITICAL FIX #1: Removed hardcoded test data from production code
 *    - Before: Lines 24-50 contained hardcoded response state with test data
 *      (POCO X6 5G, Noise ColorFit Pro 3). This meant every user would see
 *      fake test data mixed with their real data.
 *    - After: response state initializes as null. Only shows real data from API.
 * 
 * 2. CRITICAL FIX #2: Added try-catch to handleSubmit
 *    - Before: If axios.post failed (e.g., network error, server down), the error
 *      was unhandled and setLoading(false) was never called. Loading screen would
 *      stay on FOREVER, requiring page refresh.
 *    - After: Wrapped in try-catch. Loading is always set to false, and user sees
 *      an error popup if the submission fails.
 * 
 * 3. CRITICAL FIX #3: Added email null check in handleSubmit
 *    - Before: If user wasn't logged in, email was null and would be sent to backend.
 *      Backend would either crash or save data with null email (unrecoverable).
 *    - After: Checks if email exists before submitting. Shows error popup if not logged in.
 * 
 * 4. CRITICAL FIX #4: Fixed useEffect dependency array issue
 *    - Before: useEffect had [textContent, Backend_url, email] as dependencies.
 *      When email changed (e.g., on login), it would re-trigger the Gemini API call
 *      even though textContent hadn't changed, wasting API quota.
 *    - After: Removed Backend_url and email from dependency array. Effect only
 *      triggers when textContent changes (which is when a new PDF is uploaded).
 *      Separated email check into its own useEffect.
 * 
 * 5. FIX: Nested DialogActions JSX bug
 *    - Before: Lines 273-295 had nested `<DialogActions>` components which is
 *      invalid JSX structure and could cause rendering issues.
 *    - After: Removed the duplicate nested DialogActions wrapper.
 * 
 * 6. ADDED: Error popup for API failures in handleSubmit
 *    - Before: No user feedback if submission to /calender failed
 *    - After: Shows MessagePopup with error details on failure
 * 
 * 7. ADDED: File size validation
 *    - Before: Any size PDF could be uploaded, potentially causing memory issues
 *    - After: Added 10MB file size limit with user-friendly error message
 * 
 * 8. ADDED: Clearer loading state management
 *    - Before: setLoading(false) was only called at the end of handleSubmit, not
 *      in error paths
 *    - After: Loading state is properly managed in all code paths including errors
 */

import React, { useState, useEffect, useCallback } from "react";
import pdfjs from "../pdfWorker";
import axios from "axios";
import chatboat from "../Actions/Chatboatreply";
import WarrantyForm from "./WarrantyForm";
import { Dialog, DialogContent, DialogActions, Button } from "@mui/material";
import dayjs from "dayjs";
import FinalBlackHole from "../Components/FinalBlackHole";
import LoadingScreen from "../Components/LoadingScreen";
import MessagePopup from "../Components/MessagePopup";


const FileUpload = () => {
    const [textContent, setTextContent] = useState("");
    const [loading, setLoading] = useState(false);
    // BUG FIX #1: Removed hardcoded test data - initialize as null
    const [response, setResponse] = useState(null);
    const [email, setEmail] = useState(null);
    const Backend_url = import.meta.env.VITE_BACKEND_URL;
    const Gemini_api = import.meta.env.VITE_GEMINI_API_URL;
    const Gemini_key = import.meta.env.VITE_GEMINI_API_KEY;
    const [open, setOpen] = useState(false);
    const [popup, setPopup] = useState(null);

    const MAX_FILE_SIZE_MB = 10;

    const handleFileChange = async (e) => {
        const file = e.target.files[0];
        if (!file || file.type !== "application/pdf") return;

        // BUG FIX #7: Added file size validation
        const fileSizeMB = file.size / (1024 * 1024);
        if (fileSizeMB > MAX_FILE_SIZE_MB) {
            setPopup({
                message: `File too large (${fileSizeMB.toFixed(1)}MB). Maximum allowed: ${MAX_FILE_SIZE_MB}MB`,
                type: "error"
            });
            return;
        }

        const fileReader = new FileReader();

        fileReader.onload = async () => {
            try {
                const typedarray = new Uint8Array(fileReader.result);
                const pdf = await pdfjs.getDocument({ data: typedarray }).promise;

                let allText = "";

                for (let i = 1; i <= pdf.numPages; i++) {
                    const page = await pdf.getPage(i);
                    const content = await page.getTextContent();
                    const textItems = content.items.map((item) => item.str);
                    allText += textItems.join(" ") + "\n\n";
                }

                setTextContent(allText);
            } catch (err) {
                console.error("Error reading PDF:", err);
                setPopup({ message: "Failed to read PDF. Please try a different file.", type: "error" });
                setLoading(false);
            }
        };

        fileReader.onerror = () => {
            setPopup({ message: "Failed to read file.", type: "error" });
            setLoading(false);
        };

        fileReader.readAsArrayBuffer(file);
    };

    // BUG FIX #4: Separated useEffect concerns
    // Effect 1: Only triggers when textContent changes (PDF uploaded)
    useEffect(() => {
        const fetchData = async () => {
            try {
                setLoading(true);
                const response = await chatboat({ Gemini_api, Gemini_key, textContent });
                setResponse(response);
                setOpen(true);
            } catch (err) {
                console.error("Error sending data to backend:", err);
                setPopup({
                    message: err.message || "Failed to process PDF. Please try again.",
                    type: "error"
                });
            } finally {
                setLoading(false);
            }
        };

        if (textContent) {
            fetchData();
        }
    }, [textContent, Gemini_api, Gemini_key]); // Only depends on textContent and API config

    // Effect 2: Only handles email from localStorage
    useEffect(() => {
        const storedEmail = localStorage.getItem("email");
        if (storedEmail) {
            setEmail(storedEmail);
        }
    }, []); // Only runs once on mount

    // BUG FIX #2 & #3: handleSubmit with try-catch and email validation
    const handleSubmit = async () => {
        // BUG FIX #3: Check if user is logged in
        if (!email) {
            setPopup({ message: "Please login with Google before submitting.", type: "error" });
            return;
        }

        // Check if we have response data to submit
        if (!response || !response.products) {
            setPopup({ message: "No warranty data to submit. Please upload a PDF first.", type: "error" });
            return;
        }

        setLoading(true);

        try {
            const cleaned = {
                ...response,
                products: response.products.map(product => {
                    const updatedWarranties = (product.warranties || []).map(w => {
                        const warrantyEnd = dayjs(response.order_date).add(
                            w.duration.value,
                            w.duration.unit
                        );

                        return {
                            ...w,
                            warranty_end: warrantyEnd.format("YYYY-MM-DD"),
                            warning_date: warrantyEnd.subtract(7, "day").format("YYYY-MM-DD")
                        };
                    });

                    return {
                        product_name: product.product_name,
                        product_type: product.product_type,
                        quantity: product.quantity,
                        warranties: updatedWarranties
                    };
                })
            };

            const res = await axios.post(`${Backend_url}/calender`, { email: email, data: cleaned });
            if (res.status === 200) {
                setPopup({ message: "Warranty saved and calendar reminders set!", type: "success" });
            }
            setOpen(false);
        } catch (err) {
            console.error("Submit error:", err);
            // BUG FIX #6: Show error popup on failure
            setPopup({
                message: err.response?.data?.message || "Failed to save warranty data. Please try again.",
                type: "error"
            });
        } finally {
            // BUG FIX #2: Always reset loading state
            setLoading(false);
        }
    };



    return (
        <>
            <div style={{ position: "relative" }}>
                {popup && (
                    <MessagePopup
                        message={popup.message}
                        type={popup.type}
                        onClose={() => setPopup(null)}
                    />
                )}
                <FinalBlackHole />
                <div
                    style={{
                        position: "absolute",
                        top: "50%",
                        left: "50%",
                        transform: "translate(-50%, -50%)",
                        zIndex: 999,
                    }}
                >
                    <label
                        htmlFor="pdf-upload"
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={(e) => {
                            e.preventDefault();
                            const file = e.dataTransfer.files[0];
                            if (file && file.type === "application/pdf") {
                                handleFileChange({ target: { files: [file] } });
                            }
                        }}
                        style={{
                            width: "240px",
                            height: "240px",
                            borderRadius: "50%",
                            display: "flex",
                            flexDirection: "column",
                            alignItems: "center",
                            justifyContent: "center",
                            cursor: "pointer",
                            background: "rgba(255, 255, 255, 0.1)",
                            backdropFilter: "blur(50px)",
                            border: "5.5px dashed rgba(255, 255, 255, 0.5)",
                            color: "#fff",
                            fontWeight: "700",
                            fontSize: 20,
                            transition: "transform 0.3s ease, box-shadow 0.3s ease",
                            textAlign: "center",
                        }}
                        onMouseEnter={(e) => {
                            e.currentTarget.style.transform = "scale(1.08)";
                        }}
                        onMouseLeave={(e) => {
                            e.currentTarget.style.transform = "scale(1)";
                        }}
                    >
                        <div style={{ fontSize: 30, marginBottom: 6 }}>&#128196;</div>
                        Upload PDF
                        <div style={{ fontSize: 10, fontWeight: "400", marginTop: 4, opacity: 0.8 }}>
                            or drag & drop here
                        </div>
                        <div style={{ fontSize: 10, fontWeight: "400", marginTop: 2, opacity: 0.5 }}>
                            Max {MAX_FILE_SIZE_MB}MB
                        </div>
                        <input
                            id="pdf-upload"
                            type="file"
                            accept="application/pdf"
                            onChange={handleFileChange}
                            style={{ display: "none" }}
                        />
                    </label>
                </div>


            </div>

            {loading && <LoadingScreen />}

            {/* BUG FIX #5: Fixed nested DialogActions - removed duplicate wrapper */}
            <Dialog
                open={open}
                onClose={() => setOpen(false)}
                maxWidth="md"
                fullWidth
                scroll="paper"
                PaperProps={{
                    sx: {
                        backgroundColor: "rgba(255, 255, 255, 0.05)",
                        borderRadius: 3,
                        border: "1px solid rgba(255, 255, 255, 0.15)",
                        boxShadow: "0 8px 32px rgba(31, 38, 135, 0.37)",
                        color: "#fff",
                        transform: 'translateZ(0)',
                    }
                }}
                BackdropProps={{
                    sx: {
                        backgroundColor: "rgba(0, 0, 0, 0.3)",
                        backdropFilter: "blur(15px)",
                        WebkitBackdropFilter: "blur(15px)",
                    }
                }}
            >
                <DialogContent dividers>
                    {response && <WarrantyForm data={response} onDataChange={setResponse} />}
                </DialogContent>
                <DialogActions>
                    <Button
                        onClick={() => setOpen(false)}
                        sx={{
                            backgroundColor: "#e53935", color: "#fff",
                            '&:hover': { backgroundColor: "#d32f2f" }
                        }}
                    >
                        Close
                    </Button>

                    <Button
                        onClick={handleSubmit}
                        sx={{
                            backgroundColor: "#43a047", color: "#fff",
                            '&:hover': { backgroundColor: "#388e3c" }
                        }}
                    >
                        Submit
                    </Button>
                </DialogActions>
            </Dialog>


        </>
    );
};

export default FileUpload;
