import { useState } from "react";
import myBackground from "./assets/login-bg.png";
import "./App.css";
import { Link, useNavigate, useLocation } from "react-router-dom";
import Navbar from "./Navbar";
import Footer from "./Footer";
import { Eye, EyeOff } from "lucide-react";

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const notice = location.state?.message;
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [usernameError, setUsernameError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const handleloginsubmit = async (e) => {
    e.preventDefault();
    setUsernameError("");
    setPasswordError("");

    let isValid = true;

    if (username.trim().length < 3) {
      setUsernameError("Username must be at least 3 characters.");
      isValid = false;
    }
    const hasNumber = /\d/.test(password);
    const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password);

    if (password.length < 6 || !hasNumber || !hasSpecialChar) {
      setPasswordError("Must be 6+ chars with a number and special character.");
      isValid = false;
    }
    if (!isValid) {
      return;
    }

    // Send form-encoded credentials to FastAPI
    const formData = new URLSearchParams();
    formData.append("username", username);
    formData.append("password", password);

    try {
      const response = await fetch("http://127.0.0.1:8000/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: formData,
      });

      const data = await response.json();

      if (response.ok) {
        localStorage.setItem("access_token", data.access_token);
        localStorage.setItem("user_role", data.role);
        localStorage.setItem("user_id", data.user_id);
        localStorage.setItem("full_name", data.full_name);

        if (data.role === "instructor" || data.role === "teacher") {
          navigate("/instructor-dashboard");
        } else {
          navigate("/courses");
        }
      } else {
        setPasswordError(data.detail || "Invalid username or password.");
      }
    } catch (error) {
      console.error("Login error:", error);
      setPasswordError("Could not connect to the server.");
    }
  };

  // Shared input style: same frosted look, softer and readable
  const inputStyle = {
    padding: "14px",
    background: "rgba(255, 255, 255, 0.14)",
    backdropFilter: "blur(10px)",
    WebkitBackdropFilter: "blur(10px)",
    border: "1px solid rgba(255, 255, 255, 0.35)",
    borderRadius: "8px",
    outline: "none",
    fontSize: "15px",
    color: "#ffffff",
    fontWeight: "550",
    transition: "border-color 0.2s ease, background 0.2s ease",
  };

  return (
    <div
      style={{
        padding: "20px",
        fontFamily: "Plus Jakarta Sans, sans-serif",
        minHeight: "100vh",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        backgroundImage: `url(${myBackground})`,
        backgroundSize: "cover",
        backgroundPosition: "center",
        
      }}
    >
      <style>{`
        .login-input::placeholder { color: rgba(255,255,255,0.75); font-weight: 500; }
        .login-input:hover { border-color: rgba(255,255,255,0.55) !important; }
        .login-input:focus {
          border-color: rgba(255,255,255,0.9) !important;
          background: rgba(255,255,255,0.22) !important;
        }
        /* keep browser autofill from turning the field white */
        .login-input:-webkit-autofill {
          -webkit-text-fill-color: #ffffff;
          transition: background-color 9999s ease-in-out 0s;
        }
        .login-eye { transition: background 0.2s ease, color 0.2s ease; }
        .login-eye:hover { background: rgba(255,255,255,0.2); color: #ffffff; }
        .login-eye:focus-visible { outline: 2px solid #ffffff; outline-offset: 1px; }
        .login-link:hover { color: #ffffff !important; }

        /* ---------- Liquid glass Log In button ---------- */
        .login-btn {
          position: relative;
          overflow: hidden;
          width: 200px;
          padding: 12px;
          align-self: center;
          margin-top: 10px;
          cursor: pointer;
          font-family: "Times New Roman";
          font-size: 19px;
          font-weight: bold;
          letter-spacing: 1px;
          color: #ffffff;
          text-shadow: 0 1px 2px rgba(0, 0, 0, 0.4);
          border-radius: 14px;
          border: 1px solid rgba(255, 255, 255, 0.45);
          background: linear-gradient(
            135deg,
            rgba(255, 255, 255, 0.38) 0%,
            rgba(255, 255, 255, 0.08) 45%,
            rgba(0, 123, 255, 0.35) 100%
          );
          backdrop-filter: blur(14px) saturate(180%);
          -webkit-backdrop-filter: blur(14px) saturate(180%);
          box-shadow:
            inset 0 1px 1px rgba(255, 255, 255, 0.8),
            inset 0 -8px 16px rgba(0, 60, 160, 0.25),
            0 10px 30px rgba(0, 123, 255, 0.35);
          transition: transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.3s ease;
        }
        .login-btn::before {
          content: "";
          position: absolute;
          top: 2px;
          left: 6%;
          right: 6%;
          height: 46%;
          border-radius: 10px;
          background: linear-gradient(rgba(255, 255, 255, 0.5), rgba(255, 255, 255, 0));
          pointer-events: none;
        }
        .login-btn::after {
          content: "";
          position: absolute;
          top: 0;
          left: -60%;
          width: 40%;
          height: 100%;
          background: linear-gradient(105deg, transparent, rgba(255, 255, 255, 0.55), transparent);
          transform: skewX(-20deg);
          transition: left 0.7s ease;
          pointer-events: none;
        }
        .login-btn-text { position: relative; z-index: 1; }
        .login-btn:hover {
          transform: translateY(-2px) scale(1.04);
          box-shadow:
            inset 0 1px 1px rgba(255, 255, 255, 0.9),
            inset 0 -8px 16px rgba(0, 60, 160, 0.3),
            0 16px 40px rgba(0, 123, 255, 0.5);
        }
        .login-btn:hover::after { left: 120%; }
        .login-btn:active { transform: scale(0.97); }
        .login-btn:focus-visible { outline: 2px solid #ffffff; outline-offset: 3px; }

        @media (prefers-reduced-motion: reduce) {
          .login-btn, .login-btn::after, .login-input, .login-eye { transition: none; }
        }
      `}</style>

      <form
        onSubmit={handleloginsubmit}
        noValidate
        style={{
          display: "flex",
          flexDirection: "column",
          width: "100%",
          maxWidth: "450px",
          minHeight: "300px",
          gap: "15px",
          padding: "40px",
          background:
            "linear-gradient(rgba(10, 35, 90, 0.28), rgba(10, 35, 90, 0.28)), rgba(255, 255, 255, 0.16)",
          backdropFilter: "blur(14px)",
          WebkitBackdropFilter: "blur(14px)",
          border: "1px solid rgba(255, 255, 255, 0.3)",
          boxShadow: "0 12px 40px rgba(3, 18, 58, 0.25)",
          borderRadius: "24px",
        }}
      >
        <h2
          style={{
            margin: "0 0 10px 0",
            fontSize: "28px",
            fontWeight: "700",
            color: "#ffffff",
            fontFamily: "Times New Roman",
            textShadow: "0px 1px 4px rgba(0, 0, 0, 0.3)",
          }}
        >
          MeDemy Login
        </h2>

        {notice && (
          <div
            role="status"
            style={{
              padding: "10px 14px",
              borderRadius: "10px",
              background: "rgba(255, 255, 255, 0.18)",
              border: "1px solid rgba(255, 255, 255, 0.4)",
              color: "#ffffff",
              fontSize: "14px",
              fontWeight: 600,
            }}
          >
            {notice}
          </div>
        )}

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "0px",
            position: "relative",
          }}
        >
          <input
            type="text"
            placeholder="Username"
            className="login-input"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            style={inputStyle}
          />
          {usernameError && <div className="error-bubble">{usernameError}</div>}
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "0px",
            position: "relative",
          }}
        >
          <input
            type={showPassword ? "text" : "password"}
            placeholder="Password"
            className="login-input"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            style={{ ...inputStyle, paddingRight: "48px" }}
          />
          <button
            type="button"
            className="login-eye"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            aria-pressed={showPassword}
            style={{
              position: "absolute",
              top: "7px",
              right: "8px",
              width: "34px",
              height: "34px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: "transparent",
              border: "none",
              borderRadius: "8px",
              cursor: "pointer",
              color: "rgba(255, 255, 255, 0.85)",
            }}
          >
            {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
          </button>
          {passwordError && <div className="error-bubble">{passwordError}</div>}
        </div>

        <button type="submit" className="login-btn">
          <span className="login-btn-text">Log In</span>
        </button>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            width: "100%",
            marginTop: "15px",
            fontSize: "14px",
            color: "#ffffff",
            fontWeight: "500",
            textShadow: "0px 1px 3px rgba(0, 0, 0, 0.3)",
          }}
        >
          <span style={{ whiteSpace: "nowrap" }}>
            Don&apos;t have an account?{" "}
            <Link
              to="/register"
              className="login-link"
              style={{
                color: "#cfe3ff",
                textDecoration: "underline",
                fontWeight: "bold",
              }}
            >
              Register.
            </Link>
          </span>
          <Link
            to="/forgot-password"
            className="login-link"
            style={{
              color: "#cfe3ff",
              textDecoration: "underline",
              fontWeight: "bold",
            }}
          >
            Forgot Password?
          </Link>
        </div>
      </form>
    </div>
  );
}
