import { useNavigate, useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import "./Buy.css";

export default function Buy() {
  const navigate = useNavigate();
  const { itemId } = useParams(); // Get itemId from URL
  const [item, setItem] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [paymentType, setPaymentType] = useState("COD"); // default payment type
  const [status, setStatus] = useState("pending"); // default order status
  const [loading, setLoading] = useState(true);
  const [confirming, setConfirming] = useState(false);

  // New states for order success
  const [orderSuccess, setOrderSuccess] = useState(false);
  const [orderId, setOrderId] = useState(null);

  // Fetch item details from backend
  const fetchItem = async () => {
    try {
      const response = await fetch(`http://localhost:5050/shop-item/${itemId}`);
      const data = await response.json();
      if (data.item) {
        setItem(data.item);
      } else {
        alert("Item not found");
        navigate("/dashboard");
      }
    } catch (err) {
      console.error("Error fetching item:", err);
      alert("Failed to fetch item details");
      navigate("/dashboard");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchItem();
  }, [itemId]);

  // Auto redirect after order success
  useEffect(() => {
    if (orderSuccess) {
      const timer = setTimeout(() => {
        navigate("/dashboard");
      }, 5000);

      return () => clearTimeout(timer);
    }
  }, [orderSuccess, navigate]);

  if (loading) return <p style={{ textAlign: "center" }}>Loading item...</p>;
  if (!item) return <p style={{ textAlign: "center" }}>Item not found.</p>;

  // Show thank you screen if order successful
  if (orderSuccess) {
    return (
      <div className="buy-container">
        <div className="buy-card" style={{ textAlign: "center" }}>
          <h1>🎉 Thank You for Your Order!</h1>

          <p>Your order has been placed successfully.</p>

          {orderId && (
            <p>
              <b>Order ID:</b> {orderId}
            </p>
          )}

          <p>
            We’ve sent your order confirmation to your email 📧
          </p>

          <p style={{ marginTop: "20px", color: "#555" }}>
            You’ll be redirected to dashboard shortly...
          </p>

          <button
            className="confirm-btn"
            onClick={() => navigate("/dashboard")}
          >
            Go to Dashboard
          </button>
        </div>
      </div>
    );
  }

  // Calculate costs
  const cost = (item.price * quantity).toFixed(2);
  const delivery_charge = 10.0; // fixed delivery charge
  const final_cost = (parseFloat(cost) + delivery_charge).toFixed(2);

  // Handle confirm purchase
  const handleConfirm = async () => {
    if (quantity < 1 || quantity > item.quantity_in_stock) {
      alert("Invalid quantity selected");
      return;
    }

    setConfirming(true);

    try {
      const response = await fetch("http://localhost:5050/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_id: 1, // Replace with session user_id in production
          shop_id: item.id,
          pickles: item.name,
          quantity,
          cost,
          delivery_charge,
          final_cost,
          payment_type: paymentType, // payment type
          status: status,             // order status
          latitude: 0,
          longitude: 0,
          distance: 0,
        }),
      });

      const data = await response.json();

      if (data.success) {
        // Show inline thank you screen
        setOrderId(data.ticket_id || null); // use order_id or ticket_id from backend
        setOrderSuccess(true);
      } else {
        alert("Error: " + data.message);
      }
    } catch (err) {
      console.error(err);
      alert("Server error while placing order.");
    } finally {
      setConfirming(false);
    }
  };

  return (
    <div className="buy-container">
      <h1>Confirm Your Purchase</h1>

      <div className="buy-card">
        <img
          src={item.image_url || "https://via.placeholder.com/200"}
          alt={item.name}
          className="buy-image"
        />

        <div className="buy-info">
          <h2>{item.name}</h2>
          <p><b>Category:</b> {item.category}</p>
          <p><b>Price:</b> ₹{item.price}</p>
          <p><b>Available Stock:</b> {item.quantity_in_stock}</p>

          <div className="quantity-input">
            <label>Quantity: </label>
            <input
              type="number"
              min="1"
              max={item.quantity_in_stock}
              value={quantity}
              onChange={(e) => setQuantity(Number(e.target.value))}
            />
          </div>

          {/* Payment Type Selection */}
          <div className="payment-input">
            <label>Payment Type: </label>
            <select
              value={paymentType}
              onChange={(e) => setPaymentType(e.target.value)}
            >
              <option value="COD">COD</option>
              <option value="UPI">UPI</option>
              <option value="CARD">CARD</option>
              <option value="NET_BANKING">NET BANKING</option>
              <option value="WALLET">WALLET</option>
            </select>
          </div>

          {/* Order Status Selection */}
          <div className="status-input">
            <label>Order Status: </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="pending">Pending</option>
              <option value="shipping">Shipping</option>
              <option value="delivered">Delivered</option>
            </select>
          </div>

          <p><b>Cost:</b> ₹{cost}</p>
          <p><b>Delivery Charge:</b>₹ {delivery_charge}</p>
          <p><b>Final Cost:</b> ₹{final_cost}</p>

          <button
            className="confirm-btn"
            onClick={handleConfirm}
            disabled={confirming || quantity < 1 || quantity > item.quantity_in_stock}
          >
            {confirming ? "Processing..." : "Confirm Purchase"}
          </button>

          <button
            className="back-btn"
            onClick={() => navigate("/dashboard")}
            disabled={confirming}
          >
            ⬅ Back
          </button>
        </div>
      </div>
    </div>
  );
}
