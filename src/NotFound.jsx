import { Link, useNavigate, useLocation } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

export default function NotFound() {
  const navigate = useNavigate();
  const location = useLocation();

  const token = localStorage.getItem("access_token");
  const role = localStorage.getItem("user_role");

  // Logged-in users go to their own landing page; everyone else goes home
  const homePath = !token
    ? "/"
    : role === "instructor" || role === "teacher"
      ? "/instructor-dashboard"
      : "/courses";
  const homeLabel = token ? "Go to my dashboard" : "Back to home";

  return (
    <section className="nf-page">
      <style>{css}</style>

      <div className="nf-inner">
        <div className="nf-copy">
          <span className="nf-pill nf-up" style={{ "--d": "0ms" }}>
            Error 404
          </span>

          <h1 className="nf-title nf-up" style={{ "--d": "100ms" }}>
            We can&apos;t find that page
          </h1>

          <p className="nf-text nf-up" style={{ "--d": "200ms" }}>
            The link may be broken, or the page may have moved. Let&apos;s get
            you back on track.
          </p>

          <div className="nf-path nf-up" style={{ "--d": "280ms" }}>
            <span>You tried</span>
            <code>{location.pathname}</code>
          </div>

          <div className="nf-actions nf-up" style={{ "--d": "360ms" }}>
            <Link to={homePath} className="nf-btn nf-btn-primary">
              {homeLabel}
            </Link>
            <Link to="/courses" className="nf-btn nf-btn-secondary">
              Browse courses
            </Link>
          </div>

          <button
            type="button"
            className="nf-back nf-up"
            style={{ "--d": "440ms" }}
            onClick={() => navigate(-1)}
          >
            <ArrowLeft size={16} /> Go back to the previous page
          </button>
        </div>

        <div className="nf-art nf-up" style={{ "--d": "200ms" }}>
          <svg
            viewBox="110 70 420 350"
            role="img"
            aria-label="A student with a backpack holding a sign that says Page not found"
          >
            <text
              x="340"
              y="320"
              textAnchor="middle"
              fontSize="190"
              fontWeight="700"
              fill="#e6f0ff"
              style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
            >
              404
            </text>

            <circle cx="150" cy="120" r="5" fill="#cfe0fb" />
            <circle cx="520" cy="150" r="4" fill="#cfe0fb" />
            <circle cx="140" cy="330" r="6" fill="#cfe0fb" />
            <circle cx="510" cy="340" r="4" fill="#cfe0fb" />

            <ellipse cx="400" cy="396" rx="84" ry="9" fill="#dbe7fb" />

            <g className="nf-float">
              <text
                x="448"
                y="150"
                fontSize="30"
                fontWeight="700"
                fill="#7fb2f7"
                style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
              >
                ?
              </text>
            </g>
            <g className="nf-float" style={{ animationDelay: "-1.2s" }}>
              <text
                x="494"
                y="190"
                fontSize="20"
                fontWeight="700"
                fill="#0a66e6"
                style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
              >
                ?
              </text>
            </g>

            <g className="nf-bob">
              {/* backpack, legs, shoes */}
              <rect
                x="348"
                y="232"
                width="104"
                height="104"
                rx="20"
                fill="#0a3fa8"
              />
              <rect
                x="374"
                y="326"
                width="24"
                height="56"
                rx="8"
                fill="#0b1f4d"
              />
              <rect
                x="402"
                y="326"
                width="24"
                height="56"
                rx="8"
                fill="#0b1f4d"
              />
              <ellipse
                cx="384"
                cy="386"
                rx="18"
                ry="8"
                fill="#ffffff"
                stroke="#c3d5f3"
                strokeWidth="2"
              />
              <ellipse
                cx="416"
                cy="386"
                rx="18"
                ry="8"
                fill="#ffffff"
                stroke="#c3d5f3"
                strokeWidth="2"
              />

              {/* hoodie */}
              <rect
                x="362"
                y="240"
                width="76"
                height="92"
                rx="22"
                fill="#0a66e6"
              />
              <rect
                x="380"
                y="302"
                width="40"
                height="22"
                rx="8"
                fill="#0857c7"
              />
              <rect
                x="372"
                y="242"
                width="10"
                height="64"
                rx="4"
                fill="#5fb0ff"
              />
              <rect
                x="418"
                y="242"
                width="10"
                height="64"
                rx="4"
                fill="#5fb0ff"
              />

              {/* sign on a pole, swaying */}
              <g className="nf-sway">
                <rect
                  x="246"
                  y="170"
                  width="8"
                  height="170"
                  rx="4"
                  fill="#9db4e0"
                />
                <rect
                  x="150"
                  y="90"
                  width="200"
                  height="84"
                  rx="8"
                  fill="#ffffff"
                  stroke="#0a66e6"
                  strokeWidth="3"
                />
                <circle cx="164" cy="104" r="3" fill="#a9c6f5" />
                <circle cx="336" cy="104" r="3" fill="#a9c6f5" />
                <text
                  x="250"
                  y="130"
                  textAnchor="middle"
                  fontSize="20"
                  fontWeight="700"
                  fill="#0b1b3a"
                  style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                >
                  Page not found
                </text>
                <text
                  x="250"
                  y="154"
                  textAnchor="middle"
                  fontSize="13"
                  fontWeight="600"
                  fill="#0a66e6"
                  style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                >
                  Error 404
                </text>
              </g>

              {/* arm holding the sign */}
              <path
                d="M366 256 Q316 304 254 280"
                stroke="#0a66e6"
                strokeWidth="16"
                strokeLinecap="round"
                fill="none"
              />
              <circle cx="250" cy="278" r="9" fill="#f2c29b" />

              {/* waving arm */}
              <g className="nf-wave">
                <path
                  d="M434 258 Q468 262 476 226"
                  stroke="#0a66e6"
                  strokeWidth="16"
                  strokeLinecap="round"
                  fill="none"
                />
                <circle cx="478" cy="218" r="9" fill="#f2c29b" />
              </g>

              {/* head */}
              <circle cx="364" cy="204" r="6" fill="#f2c29b" />
              <circle cx="436" cy="204" r="6" fill="#f2c29b" />
              <circle cx="400" cy="200" r="36" fill="#f2c29b" />
              <path
                d="M364 196 Q364 158 400 158 Q436 158 436 196 Q424 178 400 178 Q376 178 364 196Z"
                fill="#1f2a44"
              />
              <ellipse
                className="nf-blink"
                cx="387"
                cy="205"
                rx="3.8"
                ry="4.2"
                fill="#1f2937"
              />
              <ellipse
                className="nf-blink"
                cx="413"
                cy="205"
                rx="3.8"
                ry="4.2"
                fill="#1f2937"
              />
              <path
                d="M380 194 L392 191"
                stroke="#1f2a44"
                strokeWidth="2.5"
                strokeLinecap="round"
                fill="none"
              />
              <path
                d="M408 191 L420 194"
                stroke="#1f2a44"
                strokeWidth="2.5"
                strokeLinecap="round"
                fill="none"
              />
              <path
                d="M392 221 Q400 216 408 221"
                stroke="#8a4b3a"
                strokeWidth="2.5"
                strokeLinecap="round"
                fill="none"
              />
              <circle cx="378" cy="214" r="5" fill="#ffb4b0" opacity="0.7" />
              <circle cx="422" cy="214" r="5" fill="#ffb4b0" opacity="0.7" />
            </g>
          </svg>
        </div>
      </div>
    </section>
  );
}

const css = `
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');

.nf-page, .nf-page * { box-sizing: border-box; }
.nf-page {
  font-family: 'Plus Jakarta Sans', sans-serif;
  min-height: 70vh; display: flex; align-items: center;
  padding: clamp(32px, 6vw, 72px) clamp(20px, 6vw, 80px);
  background: linear-gradient(180deg, #f3f8ff 0%, #ffffff 100%);
}
.nf-inner {
  width: 100%; max-width: 1100px; margin: 0 auto;
  display: grid; grid-template-columns: 1.05fr 1fr; align-items: center; gap: clamp(24px, 5vw, 64px);
}

.nf-pill {
  display: inline-block; padding: 7px 16px; border-radius: 999px;
  background: #e3efff; color: #0a56c2; font-size: 13px; font-weight: 700;
}
.nf-title {
  margin: 18px 0 14px; font-size: clamp(32px, 5vw, 52px); font-weight: 800;
  letter-spacing: -0.03em; line-height: 1.1; color: #0b1b3a;
}
.nf-text { margin: 0 0 22px; font-size: 17px; line-height: 1.7; color: #4a5c80; max-width: 46ch; }

.nf-path {
  display: inline-flex; align-items: center; gap: 10px; flex-wrap: wrap;
  padding: 8px 14px; border-radius: 12px; margin-bottom: 28px;
  background: #fff; border: 1px solid #dbe6f7; font-size: 13px; color: #6b7a99; font-weight: 600;
  max-width: 100%;
}
.nf-path code {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 13px;
  color: #0a56c2; word-break: break-all;
}

.nf-actions { display: flex; flex-wrap: wrap; gap: 12px; }
.nf-btn {
  display: inline-flex; align-items: center; justify-content: center;
  padding: 14px 26px; border-radius: 14px; font-size: 15px; font-weight: 700; text-decoration: none;
  border: 1.5px solid transparent;
  transition: transform .2s ease, box-shadow .2s ease, background .2s ease, border-color .2s ease;
}
.nf-btn:focus-visible, .nf-back:focus-visible { outline: 3px solid #5fb0ff; outline-offset: 3px; }
.nf-btn-primary { background: #0a66e6; color: #fff; box-shadow: 0 10px 24px rgba(10,102,230,.3); }
.nf-btn-primary:hover { background: #0857c7; transform: translateY(-3px); box-shadow: 0 16px 32px rgba(10,102,230,.4); }
.nf-btn-secondary { background: #fff; color: #0a66e6; border-color: #b9d3fa; }
.nf-btn-secondary:hover { border-color: #0a66e6; background: #f1f7ff; transform: translateY(-3px); }

.nf-back {
  display: inline-flex; align-items: center; gap: 6px; margin-top: 22px; padding: 6px 2px;
  background: none; border: 0; font: inherit; font-size: 14px; font-weight: 600;
  color: #6b7a99; cursor: pointer; transition: color .2s ease;
}
.nf-back:hover { color: #0a66e6; }

.nf-art svg { display: block; width: 100%; max-width: 520px; height: auto; margin: 0 auto; }

.nf-up { opacity: 0; transform: translateY(20px); animation: nf-up .7s cubic-bezier(.2,.7,.2,1) forwards; animation-delay: var(--d, 0ms); }
@keyframes nf-up { to { opacity: 1; transform: none; } }

.nf-bob { animation: nf-bob 3s ease-in-out infinite alternate; }
@keyframes nf-bob { to { transform: translateY(-7px); } }
.nf-wave { transform-origin: 434px 258px; animation: nf-wave 1.1s ease-in-out infinite alternate; }
@keyframes nf-wave { from { transform: rotate(-14deg); } to { transform: rotate(12deg); } }
.nf-sway { transform-origin: 250px 278px; animation: nf-sway 3.2s ease-in-out infinite alternate; }
@keyframes nf-sway { from { transform: rotate(-2.5deg); } to { transform: rotate(2.5deg); } }
.nf-blink { transform-box: fill-box; transform-origin: center; animation: nf-blink 4s infinite; }
@keyframes nf-blink { 0%, 92%, 100% { transform: scaleY(1); } 96% { transform: scaleY(.1); } }
.nf-float { animation: nf-float 2.4s ease-in-out infinite alternate; }
@keyframes nf-float { to { transform: translateY(-8px); } }

@media (max-width: 860px) {
  .nf-inner { grid-template-columns: 1fr; text-align: left; }
  .nf-art { order: -1; }
  .nf-art svg { max-width: 360px; }
}
@media (max-width: 480px) {
  .nf-btn { width: 100%; }
}
@media (prefers-reduced-motion: reduce) {
  .nf-up { opacity: 1; transform: none; animation: none; }
  .nf-bob, .nf-wave, .nf-sway, .nf-blink, .nf-float { animation: none; }
  .nf-btn { transition: none; }
}
`;
