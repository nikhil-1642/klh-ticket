import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom"; // <-- Import
import "./MyOrders.css";

export default function MyOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate(); // <-- Initialize

  // Replace 1 with session user id
  const userId = 1;

  const fetchOrders = async () => {
    try {
      const response = await fetch(`http://localhost:5050/my-orders?user_id=${userId}`);
      const data = await response.json();
      if (data.success) {
        setOrders(data.orders);
      } else {
        alert("Failed to fetch orders");
      }
    } catch (err) {
      console.error(err);
      alert("Server error while fetching orders");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  if (loading) return <p style={{ textAlign: "center" }}>Loading orders...</p>;
  if (orders.length === 0) return <p style={{ textAlign: "center" }}>No orders found.</p>;

  return (
    <div className="orders-container">
      <h1>My Orders</h1>
      <div className="orders-grid">
        {orders.map((order) => (
          <div
            className="order-card"
            key={order.id}
            onClick={() => navigate(`/order/${order.id}`)} // <-- Navigate to order details
            style={{ cursor: "pointer" }}
          >
            <h3>{order.pickles}</h3>
             <img
    src={order.image_url}
    alt={order.pickles}
    className="order-image"
  />
            <p><b>Quantity:</b> {order.quantity}</p>
            <p><b>Cost:</b> ₹{order.cost}</p>
            <p><b>Delivery Charge:</b> ₹{order.delivery_charge}</p>
            <p><b>Final Cost:</b> ₹{order.final_cost}</p>
            <p><b>Status:</b> {order.status}</p>
            <p><b>Payment Type:</b> {order.payment_type}</p>
            <p><small>Ordered on: {new Date(order.created_at).toLocaleString()}</small></p>
          </div>
        ))}
      </div>
    </div>
  );
}
