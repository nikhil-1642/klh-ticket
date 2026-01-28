import { useParams, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import "./OrderDetails.css";

export default function OrderDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actioning, setActioning] = useState(false);

  const fetchOrder = async () => {
    try {
      const response = await fetch(`http://localhost:5050/order/${id}`);
      const data = await response.json();

      if (data.success) {
        setOrder(data.order);
      } else {
        alert("Order not found");
        navigate("/my-orders");
      }
    } catch (err) {
      console.error(err);
      alert("Server error while fetching order");
      navigate("/my-orders");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrder();
  }, [id]);

  if (loading) {
    return <p style={{ textAlign: "center" }}>Loading order details...</p>;
  }

  if (!order) {
    return <p style={{ textAlign: "center" }}>Order not found.</p>;
  }

  /* =======================
     STATUS FLOW LOGIC
  ======================== */

  const normalSteps = ["pending", "shipping", "delivered"];
  const returnSteps = [
    "return_requested",
    "return_successful",
    "refund_initiated",
    "refund_successful",
  ];

  const orderStatus = order.status.toLowerCase();

  const isReturnFlow =
    orderStatus.startsWith("return") ||
    orderStatus.startsWith("refund");

  const statusSteps = isReturnFlow ? returnSteps : normalSteps;
  const currentStep = statusSteps.indexOf(orderStatus);

  /* =======================
     ACTION HANDLERS
  ======================== */

  const handleCancel = async () => {
    if (!window.confirm("Are you sure you want to cancel this order?")) return;

    setActioning(true);
    try {
      const response = await fetch(
        `http://localhost:5050/cancel-order/${id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
        }
      );

      const data = await response.json();

      if (data.success) {
        alert("Order cancelled successfully!");
        fetchOrder();
      } else {
        alert("Failed to cancel order: " + data.message);
      }
    } catch (err) {
      console.error(err);
      alert("Server error while cancelling order");
    } finally {
      setActioning(false);
    }
  };

  /* =======================
     ACTION BUTTONS
  ======================== */

  let actionButton = null;

  if (orderStatus === "pending") {
    actionButton = (
      <button
        className="cancel-btn"
        onClick={handleCancel}
        disabled={actioning}
      >
        {actioning ? "Processing..." : "Cancel Order"}
      </button>
    );
  } else if (orderStatus === "delivered") {
    actionButton = (
      <button
        className="return-btn"
        onClick={() => navigate(`/return/${order.id}`)}
      >
        Return / Exchange Order
      </button>
    );
  }

  /* =======================
     RENDER
  ======================== */

  return (
    <div className="order-details-container">
      {/* Top-right navigation */}
      <div className="top-right-nav">
        <button onClick={() => navigate("/dashboard")}>Dashboard</button>
        <button onClick={() => navigate("/my-orders")}>My Orders</button>
      </div>

      <h1>Order Details</h1>

      <div className="order-summary">
        <h2>{order.pickles}</h2>

        <img
          src={order.image_url || "/no-image.png"}
          alt={order.pickles}
          className="order-image"
        />

        <p><b>Quantity:</b> {order.quantity}</p>
        <p><b>Cost:</b> ₹{order.cost}</p>
        <p><b>Delivery Charge:</b> ₹{order.delivery_charge}</p>
        <p><b>Final Cost:</b> ₹{order.final_cost}</p>
        <p><b>Status:</b> {order.status}</p>
        <p>
          <small>
            Ordered on: {new Date(order.created_at).toLocaleString()}
          </small>
        </p>

        <div className="order-header">
          <button
            className="help-btn"
            onClick={() =>
              navigate(`/raise-ticket?orderId=${order.id}`)
            }
          >
            Need Help
          </button>
        </div>

        {actionButton}
      </div>

      {/* STATUS TRACKER */}
      <div className="status-steps">
        {statusSteps.map((step, index) => (
          <div
            key={step}
            className={`status-step ${index <= currentStep ? "active" : ""}`}
          >
            {step
              .replace(/_/g, " ")
              .replace(/\b\w/g, (c) => c.toUpperCase())}
          </div>
        ))}
      </div>
    </div>
  );
}
