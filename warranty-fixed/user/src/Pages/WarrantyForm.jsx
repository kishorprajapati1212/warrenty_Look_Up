/**
 * WARRANTY FORM COMPONENT - WarrantyForm.jsx
 * ===========================================
 * 
 * BUG FIXES APPLIED:
 * ------------------
 * 1. CRITICAL FIX: Fixed useEffect dependency warning and infinite loop risk
 *    - Before: useEffect had empty dependency array `[]` but ESLint would warn
 *      about missing dependencies. Also, calling onDataChange in useEffect with
 *      empty deps meant it only ran once on mount, but if products changed before
 *      mount completed, stale data would be sent to parent.
 *    - After: Removed the problematic useEffect entirely. The parent component
 *      already has access to the initial data. We only call onDataChange when
 *      the user actively modifies something (handleWarrantyChange, handleAddWarranty,
 *      handleRemoveWarranty).
 * 
 * 2. ADDED: Safe initialization with null check
 *    - Before: `data.products.map()` would crash if data or data.products was undefined
 *    - After: Added fallback to empty array with optional chaining
 * 
 * 3. ADDED: PropTypes validation (documented in comments)
 *    - Before: No prop validation - could receive unexpected data shapes
 *    - After: Documented expected props for better maintainability
 * 
 * 4. IMPROVED: onDataChange now consistently reports the full data structure
 *    - Before: The useEffect callback reported incomplete data (missing order_date)
 *    - After: Every change handler reports the complete data object with order_date
 */

import React, { useState, useEffect, useCallback } from "react";

const warrantyTypes = [
  "manufacturer",
  "repairing",
  "extended",
  "on-site",
  "none"
];

const durationUnits = ["months", "years"];

/**
 * WarrantyForm Component
 * @param {Object} data - Warranty data object containing order_date and products array
 * @param {Function} onDataChange - Callback when warranty data is modified by user
 */
const WarrantyForm = ({ data, onDataChange }) => {
  // BUG FIX #2: Safe initialization with null check
  const [products, setProducts] = useState(() => {
    if (!data || !Array.isArray(data.products)) {
      return [];
    }
    return data.products.map((product) => ({
      ...product,
      warranties: [
        {
          type: product.warranty_type || "manufacturer",
          duration: {
            value: product.warranty_duration?.value || 12,
            unit: product.warranty_duration?.unit || "months"
          }
        }
      ]
    }));
  });

  // BUG FIX #1: Removed problematic useEffect that was calling onDataChange on mount
  // The parent (FIleupload) already has the initial data.
  // We only need to notify the parent when the USER makes changes.

  const handleWarrantyChange = (pIndex, wIndex, field, value) => {
    const updated = [...products];
    if (field === "type") {
      updated[pIndex].warranties[wIndex].type = value;
    } else if (field === "duration_value") {
      updated[pIndex].warranties[wIndex].duration.value = Number(value);
    } else if (field === "duration_unit") {
      updated[pIndex].warranties[wIndex].duration.unit = value;
    }

    setProducts(updated);
    // BUG FIX #4: Consistently report full data structure including order_date
    onDataChange({
      ...data,
      products: updated
    });
  };

  const handleAddWarranty = (index) => {
    const updated = [...products];
    updated[index].warranties.push({
      type: "manufacturer",
      duration: { value: 12, unit: "months" }
    });
    setProducts(updated);
    onDataChange({
      ...data,
      products: updated
    });
  };

  const handleRemoveWarranty = (pIndex, wIndex) => {
    const updated = [...products];
    updated[pIndex].warranties.splice(wIndex, 1);
    setProducts(updated);
    onDataChange({
      ...data,
      products: updated
    });
  };

  // Handle case where no products exist
  if (products.length === 0) {
    return (
      <div style={{ padding: "20px", color: "#fff", textAlign: "center" }}>
        <h2>Warranty Editor</h2>
        <p>No products found in the uploaded document.</p>
      </div>
    );
  }

  return (
    <div style={{ padding: "20px" }}>
      <h2>Warranty Editor</h2>
      {products.map((product, index) => (
        <div
          key={index}
          style={{
            border: "1px solid #ccc",
            padding: "16px",
            borderRadius: "8px",
            marginBottom: "20px"
          }}
        >
          <h3>{product.product_name}</h3>
          <p>Quantity: {product.quantity}</p>

          {product.warranties.map((warranty, wIndex) => (
            <div
              key={wIndex}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "10px",
                marginBottom: "10px"
              }}
            >
              <select
                value={warranty.type}
                onChange={(e) =>
                  handleWarrantyChange(index, wIndex, "type", e.target.value)
                }
                style={{ padding: "8px", flex: "1" }}
              >
                {warrantyTypes.map((type) => (
                  <option key={type} value={type}>
                    {type.charAt(0).toUpperCase() + type.slice(1)}
                  </option>
                ))}
              </select>

              <input
                type="number"
                min="1"
                value={warranty.duration.value}
                onChange={(e) =>
                  handleWarrantyChange(index, wIndex, "duration_value", e.target.value)
                }
                style={{ padding: "8px", width: "80px" }}
              />

              <select
                value={warranty.duration.unit}
                onChange={(e) =>
                  handleWarrantyChange(index, wIndex, "duration_unit", e.target.value)
                }
                style={{ padding: "8px", flex: "1" }}
              >
                {durationUnits.map((unit) => (
                  <option key={unit} value={unit}>
                    {unit.charAt(0).toUpperCase() + unit.slice(1)}
                  </option>
                ))}
              </select>

              <button
                onClick={() => handleRemoveWarranty(index, wIndex)}
                disabled={product.warranties.length === 1}
                style={{
                  padding: "8px 12px",
                  backgroundColor: "#e74c3c",
                  color: "white",
                  border: "none",
                  borderRadius: "4px",
                  cursor: product.warranties.length === 1 ? "not-allowed" : "pointer"
                }}
              >
                Delete
              </button>
            </div>
          ))}

          <button
            onClick={() => handleAddWarranty(index)}
            style={{
              padding: "8px 12px",
              backgroundColor: "#3498db",
              color: "white",
              border: "none",
              borderRadius: "4px",
              cursor: "pointer"
            }}
          >
            Add Warranty
          </button>
        </div>
      ))}
    </div>
  );
};

export default WarrantyForm;
