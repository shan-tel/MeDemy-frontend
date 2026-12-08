import { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Menu, X } from "lucide-react";
import "./NavbarUser.css";

const CONTACT_URL =
  "https://mail.google.com/mail/?view=cm&fs=1&to=developerjael205@gmail.com";

const NAVLINK = [
  { to: "/#about", name: "About Us" },
  { to: "/courses", name: "Courses" },
  { to: "/instructors", name: "Instructors" },
  { href: CONTACT_URL, name: "Contact Us" },
];

// localStorage can hold the literal text "undefined" if a login saved a missing value
const cleanText = (v) => {
  if (v === null || v === undefined) return "";
  const t = String(v).trim();
  return t && !["undefined", "null", "none", "nan"].includes(t.toLowerCase())
    ? t
    : "";
};

const getInitials = (name) => {
  const parts = cleanText(name).split(/\s+/).filter(Boolean);
  if (!parts.length) return "ME";
  return parts
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();
};

// Returns null when nobody is logged in
const readUser = () => {
  try {
    if (!localStorage.getItem("access_token")) return null;
    return {
      id: localStorage.getItem("user_id"),
      role: localStorage.getItem("user_role") || "",
      name: cleanText(localStorage.getItem("full_name")),
      title: cleanText(localStorage.getItem("official_title")),
      picture: cleanText(localStorage.getItem("profile_picture")),
    };
  } catch {
    return null;
  }
};

function NavAvatar({ name, src, size = 34 }) {
  const [broken, setBroken] = useState(false);
  useEffect(() => setBroken(false), [src]);
  return (
    <span
      className="nav-avatar"
      style={{ width: size, height: size, fontSize: size * 0.38 }}
    >
      {src && !broken ? (
        <img src={src} alt="" onError={() => setBroken(true)} />
      ) : (
        getInitials(name)
      )}
    </span>
  );
}

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [user, setUser] = useState(readUser);
  const [dropOpen, setDropOpen] = useState(false);
  const userRef = useRef(null);
  const navigate = useNavigate();

  // Re-read the user when the dashboard saves a new name / title / photo
  useEffect(() => {
    const refresh = () => setUser(readUser());
    window.addEventListener("medemy-profile-updated", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener("medemy-profile-updated", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  // Logged in but no usable name saved
  useEffect(() => {
    if (!user || user.name || !user.id) return;
    let cancelled = false;
    (async () => {
      try {
        const token = localStorage.getItem("access_token");
        const res = await fetch(`http://127.0.0.1:8000/users/${user.id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) return;
        const data = await res.json();
        const name = cleanText(data.full_name);
        if (name && !cancelled) {
          localStorage.setItem("full_name", name);
          setUser(readUser());
        }
      } catch {
        /* the avatar just shows initials */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user]);

  // Close the avatar menu on outside click / Escape
  useEffect(() => {
    if (!dropOpen) return;
    const onDown = (e) => {
      if (userRef.current && !userRef.current.contains(e.target))
        setDropOpen(false);
    };
    const onKey = (e) => e.key === "Escape" && setDropOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [dropOpen]);

  const isInstructor = user && ["instructor", "teacher"].includes(user.role);
  const isAdmin = user && user.role === "admin";
  const isStudent = user && user.role === "student";
  const displayName = user?.name || "My account";
  const subtitle = isInstructor
    ? user?.title || "Instructor"
    : user?.role
      ? user.role.charAt(0).toUpperCase() + user.role.slice(1)
      : "";

  const handleLogout = () => {
    localStorage.clear();
    setUser(null);
    setDropOpen(false);
    setMenuOpen(false);
    navigate("/login");
  };

  return (
    <>
      <nav className="navbar">
        <Link to="/" className="nav-link nav-logo">
          MeDemy
        </Link>

        <div
          className={menuOpen ? "nav-menu open" : "nav-menu"}
          onClick={() => setMenuOpen(false)}
        >
          {NAVLINK.map((link) =>
            link.to ? (
              <Link key={link.name} to={link.to} className="nav-link">
                {link.name}
              </Link>
            ) : (
              <a
                key={link.name}
                href={link.href}
                className="nav-link"
                target="_blank"
                rel="noopener noreferrer"
              >
                {link.name}
              </a>
            ),
          )}
          <div className="nav-actions">
            {user ? (
              <div className="nav-user" ref={userRef}>
                {isInstructor && (
                  <Link to="/instructor-dashboard" className="nav-login">
                    Dashboard
                  </Link>
                )}
                {isAdmin && (
                  <Link to="/admin" className="nav-login">
                    Admin
                  </Link>
                )}
                {isStudent && (
                  <Link to="/student-dashboard" className="nav-login">
                    My Learning
                  </Link>
                )}

                <button
                  type="button"
                  className="nav-avatar-btn"
                  aria-haspopup="menu"
                  aria-expanded={dropOpen}
                  onClick={(e) => {
                    e.stopPropagation(); // don't let the mobile menu close itself
                    setDropOpen((o) => !o);
                  }}
                >
                  <NavAvatar name={user.name} src={user.picture} />
                  <span className="nav-avatar-name">
                    {displayName.split(" ")[0]}
                  </span>
                  <svg
                    className={`nav-caret ${dropOpen ? "open" : ""}`}
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="m6 9 6 6 6-6" />
                  </svg>
                </button>

                {dropOpen && (
                  <div className="nav-dropdown" role="menu">
                    <div className="nav-dropdown-head">
                      <NavAvatar
                        name={user.name}
                        src={user.picture}
                        size={42}
                      />
                      <div>
                        <strong>{displayName}</strong>
                        {subtitle && <span>{subtitle}</span>}
                      </div>
                    </div>
                    {isStudent && (
                      <Link
                        to="/student-dashboard"
                        className="nav-dropdown-item"
                        role="menuitem"
                        onClick={() => setDropOpen(false)}
                      >
                        <svg
                          width="16"
                          height="16"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.9"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5zM4 19.5V22h16" />
                        </svg>
                        My learning
                      </Link>
                    )}
                    {isAdmin && (
                      <Link
                        to="/admin"
                        className="nav-dropdown-item"
                        role="menuitem"
                        onClick={() => setDropOpen(false)}
                      >
                        <svg
                          width="16"
                          height="16"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.9"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" />
                        </svg>
                        Admin panel
                      </Link>
                    )}

                    {isInstructor && (
                      <Link
                        to="/instructor-dashboard"
                        className="nav-dropdown-item"
                        role="menuitem"
                        onClick={() => setDropOpen(false)}
                      >
                        <svg
                          width="16"
                          height="16"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.9"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <rect x="3" y="3" width="7" height="9" rx="1.5" />
                          <rect x="14" y="3" width="7" height="5" rx="1.5" />
                          <rect x="14" y="12" width="7" height="9" rx="1.5" />
                          <rect x="3" y="16" width="7" height="5" rx="1.5" />
                        </svg>
                        Dashboard
                      </Link>
                    )}

                    <button
                      type="button"
                      className="nav-dropdown-item danger"
                      role="menuitem"
                      onClick={handleLogout}
                    >
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.9"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />
                      </svg>
                      Log out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <>
                <Link to="/login" className="nav-login">
                  Log In
                </Link>
                <Link to="/register" className="nav-cta">
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>

        <button
          className="nav-toggle"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle menu"
        >
          {menuOpen ? (
            <X size={26} color="#fff" />
          ) : (
            <Menu size={26} color="#fff" />
          )}
        </button>
      </nav>

      {menuOpen && (
        <div className="nav-overlay" onClick={() => setMenuOpen(false)} />
      )}
    </>
  );
}
