import { BrowserRouter, Routes, Route } from "react-router-dom";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import RaiseTicket from "./pages/RaiseTicket";
import MyTickets from "./pages/MyTickets.js";
import TicketDetails from "./pages/MyTickets.js"; 
import Buy from "./pages/Buy.js";
import MyOrders from "./pages/MyOrders.js";
import OrderDetails from "./pages/OrderDetails.js";
import Return from "./pages/Return.js";

function App() {      
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/raise-ticket" element={<RaiseTicket />} />
         <Route path="/buy/:itemId" element={<Buy />} />
        <Route path="/my-tickets" element={<MyTickets />} />
        <Route path="/ticket/:id" element={<TicketDetails />} />
        <Route path="/my-orders" element={<MyOrders />} />
        <Route path="/order/:id" element={<OrderDetails />} />
        <Route path="/return/:id" element={<Return />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
