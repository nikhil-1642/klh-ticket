import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./MyTickets.css";

export default function MyTickets() {
  const navigate = useNavigate();

  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchTickets = async () => {
    try {
      const response = await fetch("http://localhost:5050/my-tickets", {
        credentials: "include",
      });

      const data = await response.json();

      if (response.ok) {
        setTickets(data.tickets || []);
      } else {
        alert(data.message || "Failed to fetch tickets");
      }
    } catch (err) {
      console.error("Ticket fetch error", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTickets();
  }, []);

  return (
    <div className="my-tickets-container">
      <h1>My Tickets</h1>

      <button onClick={() => navigate("/dashboard")}>⬅ Back</button>

      {loading && <p>Loading tickets...</p>}

      {!loading && tickets.length === 0 && (
        <p>No tickets raised yet.</p>
      )}

      {!loading && tickets.length > 0 && (
        <table className="tickets-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Category</th>
              <th>Issue</th>
              <th>Status</th>
              <th>Created</th>
            </tr>
          </thead>
          <tbody>
            {tickets.map((ticket) => (
              <tr
                key={ticket.id}
                onClick={() => navigate(`/ticket/${ticket.id}`)}
                style={{ cursor: "pointer" }}
              >
                <td>#{ticket.id}</td>
                <td>{ticket.category}</td>
                <td>{ticket.sub_issue}</td>
                <td>{ticket.status}</td>
                <td>{ticket.created_at}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
