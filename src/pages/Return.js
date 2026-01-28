import { useParams, useNavigate } from "react-router-dom";
import { useState } from "react";
import "./Return.css";

export default function Return() {
  const { id } = useParams(); // order ID
  const navigate = useNavigate();
  const [reason, setReason] = useState(""); // selected reason
  const [submitting, setSubmitting] = useState(false);

  const reasons = [
    "Product not needed anymore",
    "Didn't like the product or ordered by mistake",
    "Quality issue",
    "Poor fabric/material, finishing or performance",
    "Size/Fit issue",
    "Tight or loose fitting",
    "Damaged/Used product",
    "Dirty, old, torn, or broken products",
    "Item Missing in the package",
    "Part missing in product or got less quantity",
    "Different product delivered",
    "Received different size/colour/product than ordered"
  ];

  const handleSubmit = async () => {
    if (!reason) {
      alert("Please select a reason for return.");
      return;
    }

    setSubmitting(true);

    try {
      const response = await fetch(`http://localhost:5050/return-order/${id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason }),
      });
      const data = await response.json();

      if (data.success) {
        alert("Return request submitted successfully!");
        navigate("/my-orders");
      } else {
        alert("Failed to submit return: " + data.message);
      }
    } catch (err) {
      console.error(err);
      alert("Server error while submitting return request.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="return-container">
      <h1>Return Order</h1>
      <p>Select a reason for returning this order:</p>

      <div className="reasons-list">
        {reasons.map((r, index) => (
          <label key={index} className="reason-option">
            <input
              type="radio"
              name="reason"
              value={r}
              checked={reason === r}
              onChange={() => setReason(r)}
            />
            {r}
          </label>
        ))}
      </div>

      <div className="return-buttons">
        <button
          className="submit-btn"
          onClick={handleSubmit}
          disabled={submitting}
        >
          {submitting ? "Submitting..." : "Submit Return"}
        </button>

        <button
          className="back-btn"
          onClick={() => navigate("/my-orders")}
          disabled={submitting}
        >
          ⬅ Back
        </button>
      </div>
    </div>
  );
}
