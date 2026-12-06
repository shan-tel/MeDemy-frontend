import { Link } from "react-router-dom";
import myBackground from "./assets/login-bg.png";
import { MessageCircle } from "lucide-react";

const SvgIcon = ({ size = 18, children }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {children}
  </svg>
);

const Instagram = (props) => (
  <SvgIcon {...props}>
    <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
  </SvgIcon>
);

const XIcon = (props) => (
  <SvgIcon {...props}>
    <path d="M4 4l11.733 16h4.267l-11.733 -16z" />
    <path d="M4 20l6.768 -6.768m2.46 -2.46l6.772 -6.772" />
  </SvgIcon>
);

/* ───────── your links: edit them here ───────── */
const EMAIL =
  "https://mail.google.com/mail/?view=cm&fs=1&to=developerjael205@gmail.com";
const INSTAGRAM = "https://instagram.com/jael_dev";
const X_URL = "https://x.com/Jael_dev";
const WHATSAPP = "https://wa.me/2349127388798";

export default function Footer() {
  // `to`   = page inside the app
  // `href` = outside link or email (opens in a new tab unless it is a mailto)
  const columns = [
    {
      title: "Learn",
      links: [
        { label: "Courses", to: "/courses" },
        { label: "Instructors", to: "/instructors" },
      ],
    },
    {
      title: "Company",
      links: [
        { label: "About Us", to: "/#about" },
        { label: "Log In", to: "/login" },
        { label: "Register", to: "/register" },
        { label: "Contact Us", href: EMAIL },
      ],
    },
    {
      title: "Reach Us",
      links: [
        { label: "developerjael205@gmail.com", href: EMAIL },
        { label: "Instagram", href: INSTAGRAM },
        { label: "WhatsApp", href: WHATSAPP },
      ],
    },
  ];

  const socials = [
    { name: "Instagram", Icon: Instagram, href: INSTAGRAM },
    { name: "X", Icon: XIcon, href: X_URL },
    { name: "WhatsApp", Icon: MessageCircle, href: WHATSAPP },
  ];

  const isMail = (href) => href.startsWith("mailto:");

  return (
    <footer
      className="ft"
      style={{
        fontFamily: "'Plus Jakarta Sans', sans-serif",
        backgroundImage: `linear-gradient(rgba(5, 22, 66, 0.93), rgba(4, 16, 48, 0.97)), url(${myBackground})`,
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      <style>{`
        .ft, .ft * { box-sizing: border-box; }
        .ft { position: relative; color: #fff; padding: clamp(48px, 7vw, 80px) clamp(20px, 6vw, 80px) 28px; }
        /* thin accent line along the top edge */
        .ft::before {
          content: ""; position: absolute; top: 0; left: 0; right: 0; height: 3px;
          background: linear-gradient(90deg, #007bff, #5fb0ff, #007bff);
        }
        .ft-inner { max-width: 1180px; margin: 0 auto; }

        .ft-top {
          display: grid;
          grid-template-columns: 1.5fr 1fr 1fr 1fr;
          gap: clamp(32px, 5vw, 64px);
        }
        .ft-brand h2 {
          margin: 0; font-size: 30px; font-weight: 800; letter-spacing: -0.01em; color: #fff;
        }
        .ft-brand p {
          margin: 14px 0 0; font-size: 15px; line-height: 1.7;
          color: rgba(255,255,255,0.72); max-width: 340px;
        }
        .ft-col h4 {
          margin: 0 0 18px; font-size: 15px; font-weight: 700; color: #ffffff;
        }
        .ft-col ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 12px; }

        .ft-link {
          display: inline-block; word-break: break-word;
          color: rgba(255,255,255,0.72); text-decoration: none; font-size: 15px;
          transition: color 0.2s ease, transform 0.2s ease;
        }
        .ft-link:hover { color: #ffffff; transform: translateX(4px); }
        .ft-link:focus-visible { outline: 2px solid #5fb0ff; outline-offset: 3px; border-radius: 4px; }

        .ft-bottom {
          margin-top: clamp(40px, 6vw, 64px); padding-top: 24px;
          border-top: 1px solid rgba(255,255,255,0.14);
          display: flex; justify-content: space-between; align-items: center;
          flex-wrap: wrap; gap: 16px;
        }
        .ft-copy { font-size: 14px; color: rgba(255,255,255,0.6); }

        .ft-socials { display: flex; gap: 10px; }
        .ft-social {
          width: 40px; height: 40px; border-radius: 12px;
          display: flex; align-items: center; justify-content: center;
          color: rgba(255,255,255,0.8);
          background: rgba(255,255,255,0.08);
          border: 1px solid rgba(255,255,255,0.14);
          transition: background 0.2s ease, color 0.2s ease, transform 0.2s ease, border-color 0.2s ease;
        }
        .ft-social:hover { background: #007bff; border-color: #007bff; color: #fff; transform: translateY(-3px); }
        .ft-social:focus-visible { outline: 2px solid #5fb0ff; outline-offset: 3px; }

        @media (max-width: 900px) {
          .ft-top { grid-template-columns: 1fr 1fr; }
          .ft-brand { grid-column: 1 / -1; }
        }
        @media (max-width: 480px) {
          .ft-bottom { flex-direction: column; align-items: flex-start; }
        }
        @media (prefers-reduced-motion: reduce) {
          .ft-link, .ft-social { transition: none; }
          .ft-link:hover, .ft-social:hover { transform: none; }
        }
      `}</style>

      <div className="ft-inner">
        <div className="ft-top">
          <div className="ft-brand">
            <h2>MeDemy</h2>
            <p>
              Structured courses, instant quiz feedback, and progress you can
              actually see.
            </p>
          </div>

          {columns.map((col) => (
            <nav className="ft-col" key={col.title} aria-label={col.title}>
              <h4>{col.title}</h4>
              <ul>
                {col.links.map((link) => (
                  <li key={link.label}>
                    {link.to ? (
                      <Link to={link.to} className="ft-link">
                        {link.label}
                      </Link>
                    ) : (
                      <a
                        href={link.href}
                        className="ft-link"
                        {...(isMail(link.href)
                          ? {}
                          : { target: "_blank", rel: "noopener noreferrer" })}
                      >
                        {link.label}
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="ft-bottom">
          <span className="ft-copy">© 2026 MeDemy. All rights reserved.</span>
          <div className="ft-socials">
            {socials.map(({ name, Icon, href }) => (
              <a
                key={name}
                href={href}
                className="ft-social"
                aria-label={name}
                title={name}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Icon size={18} />
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
