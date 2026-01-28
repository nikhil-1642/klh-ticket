import { useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import "./Dashboard.css";

export default function Dashboard() {
  const navigate = useNavigate();

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  // Fetch shop items
  const fetchItems = async () => {
    try {
      const response = await fetch("http://localhost:5050/shop-items");
      const data = await response.json();
      setItems(data.items || []);
    } catch (err) {
      console.error("Error fetching shop items:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchItems();
  }, []);

  return (
    <div className="dashboard-container">
      <h1>Welcome to Dashboard</h1>

      {/* Buttons */}
      <div className="dashboard-buttons">
        <button
          className="raise-ticket-btn"
          onClick={() => navigate("/raise-ticket")}
        >
          🎫 Raise Ticket
        </button>

        <button
          className="my-tickets-btn"
          onClick={() => navigate("/my-tickets")}
        >
          📋 My Tickets
        </button>
        
  <button
    className="my-orders-btn"
    onClick={() => navigate("/my-orders")}
  >
    🛒 My Orders
  </button>
      </div>

      {/* Shop Items Grid */}
      <h2 style={{ marginTop: "40px", textAlign: "center" }}>Shop Items</h2>
      {loading && <p style={{ textAlign: "center" }}>Loading items...</p>}

      {!loading && items.length === 0 && (
        <p style={{ textAlign: "center" }}>No items found.</p>
      )}

      {!loading && items.length > 0 && (
        <div className="grid">
          {items.map((item) => (
            <div className="grid-card" key={item.id}>
              <img
                src={item.image_url || "https://via.placeholder.com/150"}
                alt={item.name}
                className="grid-image"
              />
              <div className="grid-info">
                <h3>{item.name}</h3>
                <p><b>Category:</b> {item.category}</p>
                <p><b>Price:</b> ₹{item.price}</p>
                <p><b>In Stock:</b> {item.quantity_in_stock}</p>
                <p className="date-added">
                  <small>Added on: {new Date(item.date_added).toLocaleDateString()}</small>
                </p>

                {/* Buy Button navigates to Buy.js */}
                <button
                  className="buy-btn"
                  onClick={() => navigate(`/buy/${item.id}`)}

                  disabled={item.quantity_in_stock <= 0}
                >
                  {item.quantity_in_stock > 0 ? "Buy" : "Out of Stock"}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
