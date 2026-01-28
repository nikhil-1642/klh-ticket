import { useState } from "react";
import axios from "axios";
import { useNavigate, Link } from "react-router-dom";
import "./Register.css"; // Create this for styling 

export default function Register() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    address: "",
    village: "",
    mobile_number: "",
    district: "",
    state: "",
  });

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const register = async () => {
    const {
      name,
      email,
      password,
      confirmPassword,
      address,
      village,
      mobile_number,
      district,
      state,
    } = formData;

    if (
      !name ||
      !email ||
      !password ||
      !confirmPassword ||
      !address ||
      !village ||
      !mobile_number ||
      !district ||
      !state
    ) {
      return alert("Please fill all fields");
    }

    if (password !== confirmPassword) {
      return alert("Passwords do not match");
    }

    try {
      setLoading(true);

      const res = await axios.post("http://localhost:5050/register", {
        name,
        email,
        password,
        address,
        village,
        mobile_number,
        district,
        state,
        created_at: new Date(),
      });

      if (res.data.success) navigate("/");
      else alert(res.data.message || "Registration failed");
    } catch {
      alert("Registration Failed — Check your server");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="register-container">
      <div className="register-box">
        <h2 className="title">Create Account</h2>

        {/* Floating Inputs */}
        {[
          ["name", "Full Name"],
          ["email", "Email Address", "email"],
          ["mobile_number", "Mobile Number"],
          ["address", "Address"],
          ["village", "Village"],
          ["district", "District"],
          ["state", "State"],
        ].map(([name, label, type = "text"]) => (
          <div className="floating-group" key={name}>
            <input
              type={type}
              name={name}
              required
              onChange={handleChange}
            />
            <label>{label}</label>
          </div>
        ))}

        {/* Password */}
        <div className="floating-group password-group">
          <input
            type={showPassword ? "text" : "password"}
            name="password"
            required
            onChange={handleChange}
          />
          <label>Password</label>
          <span
            className="eye-icon"
            onClick={() => setShowPassword(!showPassword)}
          >
            {showPassword ? "🙈" : "👁️"}
          </span>
        </div>

        {/* Confirm Password */}
        <div className="floating-group password-group">
          <input
            type={showConfirmPassword ? "text" : "password"}
            name="confirmPassword"
            required
            onChange={handleChange}
          />
          <label>Confirm Password</label>
          <span
            className="eye-icon"
            onClick={() =>
              setShowConfirmPassword(!showConfirmPassword)
            }
          >
            {showConfirmPassword ? "🙈" : "👁️"}
          </span>
        </div>

        <button className="register-btn" onClick={register} disabled={loading}>
          {loading ? "Creating account..." : "Register"}
        </button>

        <p className="login-text">
          Already have an account? <Link to="/">Login here</Link>
        </p>
      </div>
    </div>
  );
}
