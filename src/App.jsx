import { useState } from "react";
import myBackground from "./assets/login-bg.png";
import "./App.css";
import Login from "./login.jsx";
import LandingPage from "./LandingPage.jsx";
import Courses from "./Courses.jsx";
import Instructors from "./Instructors.jsx";
import { Routes, Route, Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import InstructorDashboard from "./InstructorDashboard.jsx";
import Navbar from "./Navbar.jsx";
import Footer from "./Footer.jsx";
import NotFound from "./NotFound.jsx";
import AdminDashboard from "./AdminDashboard.jsx";
import CourseDetail from "./CourseDetail.jsx";
import StudentDashboard from "./StudentDashboard.jsx";
import InstructorProfile from "./InstructorProfile.jsx";
import Certificate from "./Certificate.jsx";

function Register() {
  const [fullname, setFullname] = useState("");
  const [username, setUsername] = useState("");
  const [nameError, setNameError] = useState("");
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("student");
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);

  const handlelogin = async (e) => {
    e.preventDefault();
    setNameError("");
    setEmailError("");
    setPasswordError("");

    let isValid = true;

    if (!fullname.trim().includes(" ")) {
      setNameError("Please enter your first and last name.");
      isValid = false;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setEmailError("Please enter a valid email address.");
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

    try {
      const response = await fetch("http://127.0.0.1:8000/users/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          full_name: fullname,
          username: username,
          email: email,
          password: password,
          role: role,
        }),
      });
      if (response.ok) {
        const data = await response.json();
        console.log("Success! Backend says:", data);
        setFullname("");
        setUsername("");
        setEmail("");
        setPassword("");

        if (role === "Instructor") {
          navigate("/instructor-onboarding");
        } else {
          navigate("/login");
        }
      } else {
        const data = await response.json().catch(() => ({}));

        if (response.status === 409 && data.detail?.field === "email") {
          navigate("/login", { state: { message: data.detail.message } });
        } else {
          console.error("FastAPI rejected the data. Check your backend logic.");
        }
      }
    } catch (error) {
      console.error("Network error! Is FastAPI running?", error);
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
        .reg-input::placeholder { color: rgba(255,255,255,0.75); font-weight: 500; }
        .reg-input:hover { border-color: rgba(255,255,255,0.55) !important; }
        .reg-input:focus {
          border-color: rgba(255,255,255,0.9) !important;
          background: rgba(255,255,255,0.22) !important;
        }
        /* keep browser autofill from turning the field white */
        .reg-input:-webkit-autofill {
          -webkit-text-fill-color: #ffffff;
          transition: background-color 9999s ease-in-out 0s;
        }
        .reg-eye { transition: color 0.2s ease, transform 0.2s ease; }
        .reg-eye:hover { transform: scale(1.12); }
        .reg-eye:focus-visible { outline: 2px solid #ffffff; outline-offset: 3px; border-radius: 4px; }
        .reg-link:hover { color: #ffffff !important; }

        /* ---------- Glass Register button ---------- */
        .reg-btn {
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
        .reg-btn::before {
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
        .reg-btn::after {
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
        .reg-btn-text { position: relative; z-index: 1; }
        .reg-btn:hover {
          transform: translateY(-2px) scale(1.04);
          box-shadow:
            inset 0 1px 1px rgba(255, 255, 255, 0.9),
            inset 0 -8px 16px rgba(0, 60, 160, 0.3),
            0 16px 40px rgba(0, 123, 255, 0.5);
        }
        .reg-btn:hover::after { left: 120%; }
        .reg-btn:active { transform: scale(0.97); }
        .reg-btn:focus-visible { outline: 2px solid #ffffff; outline-offset: 3px; }

        @media (prefers-reduced-motion: reduce) {
          .reg-btn, .reg-btn::after, .reg-input, .reg-eye { transition: none; }
        }
      `}</style>

      <form
        onSubmit={handlelogin}
        noValidate
        style={{
          display: "flex",
          flexDirection: "column",
          width: "100%",
          maxWidth: "400px",
          gap: "0px",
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
          MeDemy Registration
        </h2>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "0px",
            position: "relative",
            marginBottom: "22px",
          }}
        >
          <input
            type="text"
            placeholder="Full Name"
            className="reg-input"
            value={fullname}
            onChange={(e) => setFullname(e.target.value)}
            style={inputStyle}
          />

          {nameError && <div className="error-bubble">{nameError}</div>}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: "0px" }}>
          <input
            type="text"
            placeholder="Username"
            className="reg-input"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            style={inputStyle}
          />
          <p
            style={{
              color: "red",
              fontSize: "12px",
              fontWeight: "500",
              margin: "0 0 0 5px",
            }}
          >
            {"\u00A0"}
          </p>
        </div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "0px",
            position: "relative",
            marginBottom: "22px",
          }}
        >
          <input
            type="email"
            placeholder="Email"
            className="reg-input"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            style={inputStyle}
          />

          {emailError && <div className="error-bubble">{emailError}</div>}
        </div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "0px",
            position: "relative",
            marginBottom: "22px",
          }}
        >
          <input
            type={showPassword ? "text" : "password"}
            placeholder="Password"
            className="reg-input"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            style={{ ...inputStyle, paddingRight: "44px" }}
          />
          <button
            type="button"
            className="reg-eye"
            onClick={() => setShowPassword(!showPassword)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            aria-pressed={showPassword}
            style={{
              position: "absolute",
              right: "12px",
              top: "13px",
              background: "none",
              border: "none",
              cursor: "pointer",
              padding: 0,
            }}
          >
            {showPassword ? (
              <EyeOff size={20} color="#fff" />
            ) : (
              <Eye size={20} color="#fff" />
            )}
          </button>

          {passwordError && <div className="error-bubble">{passwordError}</div>}
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "0px",
            position: "relative",
            marginBottom: "12px",
          }}
        >
          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="reg-input"
            style={{
              ...inputStyle,
              cursor: "pointer",
              appearance: "none",
            }}
          >
            <option value="student" style={{ color: "#000" }}>
              Student
            </option>
            <option value="teacher" style={{ color: "#000" }}>
              Instructor
            </option>
          </select>

          <span
            style={{
              position: "absolute",
              right: "15px",
              top: "10px",
              color: "#ffffff",
              fontSize: "14px",
              pointerEvents: "none",
            }}
          >
            ▼
          </span>
        </div>

        <button type="submit" className="reg-btn">
          <span className="reg-btn-text">Register</span>
        </button>
        <p
          style={{
            textAlign: "center",
            marginTop: "15px",
            fontSize: "14px",
            color: "#ffffff",
            fontWeight: "500",
            textShadow: "0px 1px 3px rgba(0, 0, 0, 0.3)",
          }}
        >
          Already have an account?{" "}
          <Link
            to="/login"
            className="reg-link"
            style={{
              color: "#cfe3ff",
              textDecoration: "underline",
              fontWeight: "bold",
              cursor: "pointer",
            }}
          >
            Log In.
          </Link>
        </p>
      </form>
    </div>
  );
}
function SiteLayout({ children }) {
  return (
    <>
      <div
        style={{
          backgroundImage: `url(${myBackground})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      >
        <Navbar />
      </div>
      {children}
      <Footer />
    </>
  );
}
export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route
        path="/register"
        element={
          <SiteLayout>
            <Register />
          </SiteLayout>
        }
      />
      <Route
        path="/login"
        element={
          <SiteLayout>
            <Login />
          </SiteLayout>
        }
      />
      <Route path="/courses" element={<Courses />} />
      <Route path="/instructors" element={<Instructors />} />
      <Route
        path="/instructor-onboarding"
        element={<h2>Instructor Onboarding Coming Soon!</h2>}
      />
      <Route path="/admin" element={<AdminDashboard />} />
      <Route path="/instructor-dashboard" element={<InstructorDashboard />} />
      <Route path="/courses/:id" element={<CourseDetail />} />
      <Route path="/instructors/:id" element={<InstructorProfile />} />
      <Route path="/student-dashboard" element={<StudentDashboard />} />
      <Route path="/courses/:id/certificate" element={<Certificate />} />
      <Route
        path="*"
        element={
          <SiteLayout>
            <NotFound />
          </SiteLayout>
        }
      />
    </Routes>
  );
}
