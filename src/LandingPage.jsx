import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import myBackground from "./assets/login-bg.png";
import heroImage from "./assets/girllearning.png";
import {
  UserPlus,
  BookOpen,
  Rocket,
  Target,
  Zap,
  TrendingUp,
  CheckCircle2,
  Award,
  Quote,
} from "lucide-react";
import Navbar from "./Navbar.jsx";
import Footer from "./Footer.jsx";

/* Fades/slides children in once they scroll into view */
function Reveal({ children, delay = 0, className = "", style = {} }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={`md-reveal ${visible ? "md-in" : ""} ${className}`}
      style={{ transitionDelay: `${delay}ms`, ...style }}
    >
      {children}
    </div>
  );
}

const steps = [
  {
    Icon: UserPlus,
    title: "Create an Account",
    text: "Sign up in seconds and choose whether you're here to learn or teach.",
  },
  {
    Icon: BookOpen,
    title: "Choose a Course",
    text: "Browse our extensive library and pick a course that matches your goals.",
  },
  {
    Icon: Rocket,
    title: "Start Learning",
    text: "Track your progress, take quizzes, and earn certificates as you go.",
  },
];

const benefits = [
  {
    Icon: Target,
    text: "Clear, structured course paths. No guessing what to learn next",
  },
  {
    Icon: Zap,
    text: "Instant quiz feedback, so you know where you stand immediately",
  },
  {
    Icon: TrendingUp,
    text: "A dashboard that tracks real progress, not just completion percentages",
  },
];

export default function LandingPage() {const location = useLocation();

useEffect(() => {
  if (location.hash === "#about") {
    const el = document.getElementById("about");
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}, [location.key, location.hash]);
  return (
    <div style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
      <style>{css}</style>

      <div
        style={{
          
          overflow: "hidden",
          backgroundImage: `url(${myBackground})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      >
        <Navbar />

        {/* ───────── HERO ───────── */}
        <section className="md-hero">
          {/* dark-blue scrim keeps white text readable on the blue background */}
          <div className="md-hero-scrim" aria-hidden="true" />
          <div className="md-blob md-blob-a" aria-hidden="true" />
          <div className="md-blob md-blob-b" aria-hidden="true" />

          <div className="md-hero-inner">
            <div className="md-hero-copy">
              
              <h1 className="md-h1 md-enter" style={{ "--d": "100ms" }}>
                Learn anything, anywhere, on your own schedule
              </h1>

              <p className="md-lead md-enter" style={{ "--d": "220ms" }}>
                MeDemy gives you structured courses, quizzes, and progress
                tracking — built for students who want to actually finish what
                they start.
              </p>

              <div className="md-cta-row md-enter" style={{ "--d": "340ms" }}>
                <Link to="/register" className="md-btn md-btn-primary">
                  Get Started — It's Free
                </Link>
                <a href="#how-it-works" className="md-btn md-btn-ghost">
                  See how it works
                </a>
              </div>

              <ul className="md-checks md-enter" style={{ "--d": "460ms" }}>
                
              
              </ul>
            </div>

            <div className="md-hero-visual md-enter" style={{ "--d": "300ms" }}>
              <div className="md-float md-float-a">
                <img
                  src={heroImage}
                  alt="Student learning on a laptop"
                  className="md-hero-img"
                />
              </div>

              <div className="md-glass md-chip md-chip-a">
                <span
                  className="md-chip-icon"
                  style={{ background: "#22c55e" }}
                >
                  <CheckCircle2 size={16} color="#fff" />
                </span>
                <div>
                  <strong>Quiz passed</strong>
                  <small>Instant feedback</small>
                </div>
              </div>

              <div className="md-glass md-chip md-chip-b">
                <span
                  className="md-chip-icon"
                  style={{ background: "#f59e0b" }}
                >
                  <Award size={16} color="#fff" />
                </span>
                <div>
                  <strong>Certificate earned</strong>
                  <small>Course complete</small>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ───────── HOW IT WORKS ───────── */}
        <section id="how-it-works" className="md-section md-white">
          <Reveal>
            <h2 className="md-h2">How it works</h2>
            <p className="md-sub">
              Three steps between you and your first certificate.
            </p>
          </Reveal>

          <div className="md-steps">
            <Reveal
              className="md-steps-line-wrap"
              style={{ position: "absolute" }}
            >
              <div className="md-steps-line" />
            </Reveal>

            {steps.map((step, i) => (
              <Reveal key={step.title} delay={i * 140} className="md-step-col">
                <div className="md-step">
                  <div className="md-step-icon">
                    <step.Icon size={28} color="#fff" />
                    <span className="md-step-num">{i + 1}</span>
                  </div>
                  <h3>{step.title}</h3>
                  <p>{step.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        {/* ───────── ABOUT ───────── */}
        <section className="md-section md-about">
          <section id="about" className="md-section md-about"></section>
          <div className="md-about-inner">
            <Reveal className="md-about-copy">
              <h2 className="md-h2" style={{ textAlign: "left" }}>
                About MeDemy
              </h2>
              <p className="md-about-text">
                MeDemy is a learning platform built for students who want
                structure without rigidity. Bite-sized course sections, instant
                quiz feedback, and a dashboard that actually shows you what
                you've finished and what's left.
              </p>

              <div className="md-benefits">
                {benefits.map((item, i) => (
                  <Reveal key={i} delay={120 + i * 120}>
                    <div className="md-benefit">
                      <span className="md-benefit-icon">
                        <item.Icon size={18} color="#fff" />
                      </span>
                      <p>{item.text}</p>
                    </div>
                  </Reveal>
                ))}
              </div>
            </Reveal>

            <Reveal delay={200} className="md-about-quote-wrap">
              <figure className="md-quote">
                <Quote size={36} className="md-quote-mark" />
                <blockquote>
                  I finally finished a course I started. The quizzes kept me
                  honest about what I actually understood.
                </blockquote>
                <figcaption>
                  <span className="md-avatar">M</span>
                  <span>A MeDemy Student</span>
                </figcaption>
              </figure>
            </Reveal>
          </div>
        </section>

        

        <Footer />
      </div>
    </div>
  );
}

/* ───────── STYLES ───────── */
const css = `
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');

.md-hero, .md-section, .md-closing { box-sizing: border-box; }
.md-hero *, .md-section *, .md-closing * { box-sizing: border-box; }

/* ---------- Hero ---------- */
.md-hero {
  position: relative;
  min-height: 100vh;
  display: flex;
  align-items: center;
  padding: 40px 6vw 60px;
  overflow: hidden;
  isolation: isolate;
}
.md-hero-scrim {
  position: absolute; inset: 0; z-index: -2;
  background:
    linear-gradient(100deg, rgba(3,18,58,.78) 0%, rgba(3,18,58,.45) 55%, rgba(3,18,58,.15) 100%);
}
.md-blob {
  position: absolute; z-index: -1; border-radius: 50%;
  filter: blur(70px); opacity: .45; pointer-events: none;
}
.md-blob-a { width: 340px; height: 340px; background: #3b82f6; top: -80px; right: 8%; animation: md-drift 14s ease-in-out infinite alternate; }
.md-blob-b { width: 260px; height: 260px; background: #22d3ee; bottom: -60px; left: 30%; animation: md-drift 18s ease-in-out infinite alternate-reverse; }

.md-hero-inner {
  width: 100%; max-width: 1240px; margin: 0 auto;
  display: grid; grid-template-columns: 1.05fr 1fr;
  align-items: center; gap: 48px;
}
.md-hero-copy { color: #fff; }

.md-pill {
  display: inline-flex; align-items: center; gap: 10px;
  padding: 8px 16px; border-radius: 999px;
  font-size: 13px; font-weight: 600; color: #fff;
  background: rgba(255,255,255,.14);
  border: 1px solid rgba(255,255,255,.28);
  backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px);
}
.md-pill-dot {
  width: 8px; height: 8px; border-radius: 50%; background: #4ade80;
  box-shadow: 0 0 0 0 rgba(74,222,128,.7);
  animation: md-pulse 2s infinite;
}

.md-h1 {
  font-size: clamp(34px, 5.6vw, 62px);
  line-height: 1.08; letter-spacing: -0.03em; font-weight: 700;
  margin: 22px 0 20px; color: #fff; max-width: 640px;
  text-shadow: 0 2px 18px rgba(0,0,0,.35);
}
.md-lead {
  font-size: clamp(16px, 1.6vw, 19px); line-height: 1.65;
  color: rgba(255,255,255,.92); max-width: 520px; margin: 0 0 32px;
  text-shadow: 0 1px 8px rgba(0,0,0,.35);
}

.md-cta-row { display: flex; flex-wrap: wrap; gap: 14px; }
.md-btn {
  display: inline-flex; align-items: center; justify-content: center;
  padding: 15px 30px; border-radius: 14px; font-weight: 700; font-size: 16px;
  text-decoration: none; cursor: pointer;
  transition: transform .25s ease, box-shadow .25s ease, background .25s ease, color .25s ease;
}
.md-btn:focus-visible { outline: 3px solid #fff; outline-offset: 3px; }
.md-btn-primary {
  background: #fff; color: #0066e6;
  box-shadow: 0 10px 30px rgba(0,0,0,.25);
}
.md-btn-primary:hover { transform: translateY(-3px); box-shadow: 0 16px 40px rgba(0,0,0,.32); }
.md-btn-primary:active { transform: translateY(0); }
.md-btn-ghost {
  color: #fff; background: rgba(255,255,255,.12);
  border: 1px solid rgba(255,255,255,.4);
  backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px);
}
.md-btn-ghost:hover { background: rgba(255,255,255,.24); transform: translateY(-3px); }

.md-checks {
  list-style: none; padding: 0; margin: 30px 0 0;
  display: flex; flex-wrap: wrap; gap: 10px 22px;
  color: rgba(255,255,255,.95); font-size: 14px; font-weight: 600;
}
.md-checks li { display: inline-flex; align-items: center; gap: 7px; }
.md-checks svg { color: #4ade80; }

/* hero visual */
.md-hero-visual { position: relative; display: flex; justify-content: center; }
.md-float { animation: md-float 6s ease-in-out infinite; width: 100%; }
.md-hero-img {
  display: block; width: 100%; max-width: 640px; height: auto; margin: 0 auto;
  filter: drop-shadow(0 30px 40px rgba(0,0,0,.35));
}
.md-glass {
  position: absolute;
  background: rgba(255,255,255,.88);
  border: 1px solid rgba(255,255,255,.7);
  backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px);
  box-shadow: 0 14px 34px rgba(3,18,58,.3);
}
.md-chip {
  display: flex; align-items: center; gap: 12px;
  padding: 12px 18px 12px 12px; border-radius: 16px; color: #0b2a66;
}
.md-chip strong { display: block; font-size: 14px; }
.md-chip small { color: #5b6b8c; font-size: 12px; }
.md-chip-icon {
  width: 36px; height: 36px; border-radius: 10px;
  display: flex; align-items: center; justify-content: center;
}
.md-chip-a { top: 10%; left: -2%; animation: md-float 5s ease-in-out infinite; }
.md-chip-b { bottom: 12%; right: -2%; animation: md-float 7s ease-in-out infinite reverse; }

/* page-load sequence */
.md-enter { opacity: 0; transform: translateY(24px); animation: md-up .8s cubic-bezier(.2,.7,.2,1) forwards; animation-delay: var(--d, 0ms); }

/* ---------- Sections ---------- */
.md-section { padding: 110px 6vw; }
.md-white { background: #fff; text-align: center; }
.md-h2 {
  font-size: clamp(28px, 3.6vw, 40px); font-weight: 800;
  letter-spacing: -0.02em; color: #0B3D2E; margin: 0 0 14px;
}
.md-sub { color: #5b6472; font-size: 17px; margin: 0 0 70px; }

/* scroll reveal */
.md-reveal { opacity: 0; transform: translateY(26px); transition: opacity .7s ease, transform .7s cubic-bezier(.2,.7,.2,1); }
.md-reveal.md-in { opacity: 1; transform: none; }

/* steps */
.md-steps {
  position: relative; display: flex; justify-content: center; flex-wrap: wrap;
  gap: 32px; max-width: 1040px; margin: 0 auto;
}
.md-steps-line-wrap { top: 36px; left: 17%; right: 17%; z-index: 0; }
.md-steps-line {
  height: 3px; border-radius: 3px;
  background: linear-gradient(90deg, #007bff, #7cc0ff);
  transform: scaleX(0); transform-origin: left;
  transition: transform 1.3s cubic-bezier(.2,.7,.2,1) .3s;
}
.md-in .md-steps-line { transform: scaleX(1); }
.md-step-col { flex: 1 1 260px; position: relative; z-index: 1; }

.md-step {
  height: 100%; padding: 0 28px 34px; background: #fff;
  border-radius: 22px; border: 1px solid #e6edf7;
  box-shadow: 0 10px 30px rgba(11,61,46,.06);
  transition: transform .3s ease, box-shadow .3s ease, border-color .3s ease;
}
.md-step:hover { transform: translateY(-8px); border-color: #b7d6ff; box-shadow: 0 24px 50px rgba(0,123,255,.16); }
.md-step-icon {
  position: relative; width: 72px; height: 72px; border-radius: 22px;
  margin: -36px auto 22px;
  background: linear-gradient(135deg, #1a8cff, #0058d6);
  display: flex; align-items: center; justify-content: center;
  box-shadow: 0 12px 28px rgba(0,123,255,.38);
  transition: transform .3s ease;
}
.md-step:hover .md-step-icon { transform: rotate(-6deg) scale(1.06); }
.md-step-num {
  position: absolute; top: -8px; right: -8px;
  width: 26px; height: 26px; border-radius: 50%;
  background: #fff; color: #0066e6; font-size: 13px; font-weight: 800;
  display: flex; align-items: center; justify-content: center;
  box-shadow: 0 4px 10px rgba(0,0,0,.15);
}
.md-step h3 { font-size: 20px; margin: 0 0 10px; color: #0b1b3a; }
.md-step p { margin: 0; color: #55627a; line-height: 1.6; font-size: 15px; }

/* about */
.md-about { background: linear-gradient(180deg, #eef5ff 0%, #f8fbff 100%); }
.md-about-inner {
  max-width: 1100px; margin: 0 auto; display: flex;
  align-items: center; gap: 64px; flex-wrap: wrap;
}
.md-about-copy { flex: 1 1 340px; }
.md-about-quote-wrap { flex: 1 1 340px; }
.md-about-text { font-size: 17px; line-height: 1.75; color: #1a3f87; margin: 0 0 34px; max-width: 520px; }
.md-benefit { display: flex; gap: 14px; align-items: flex-start; margin-bottom: 18px; }
.md-benefit p { margin: 4px 0 0; color: #1a3f87; font-size: 15px; line-height: 1.55; }
.md-benefit-icon {
  width: 34px; height: 34px; min-width: 34px; border-radius: 10px;
  background: linear-gradient(135deg, #1a8cff, #0058d6);
  display: flex; align-items: center; justify-content: center;
  box-shadow: 0 6px 14px rgba(0,123,255,.3);
  transition: transform .25s ease;
}
.md-benefit:hover .md-benefit-icon { transform: scale(1.12) rotate(-5deg); }

.md-quote {
  position: relative; margin: 0; padding: 44px 40px 36px;
  background: #fff; border-radius: 26px;
  box-shadow: 0 24px 60px rgba(11,61,46,.12);
  border: 1px solid #e3ecfa;
  transition: transform .35s ease, box-shadow .35s ease;
}
.md-quote:hover { transform: translateY(-6px); box-shadow: 0 30px 70px rgba(0,123,255,.18); }
.md-quote-mark { color: #cfe3ff; position: absolute; top: 22px; left: 28px; }
.md-quote blockquote {
  margin: 26px 0 26px; font-size: 21px; line-height: 1.6; color: #14213d; font-weight: 500;
}
.md-quote figcaption { display: flex; align-items: center; gap: 12px; font-weight: 700; color: #007bff; }
.md-avatar {
  width: 38px; height: 38px; border-radius: 50%;
  background: linear-gradient(135deg, #1a8cff, #0058d6); color: #fff;
  display: flex; align-items: center; justify-content: center; font-size: 15px;
}

/* closing CTA */
.md-closing { padding: 0 6vw 100px; background: #f8fbff; }
.md-closing-card {
  max-width: 1000px; margin: 0 auto; text-align: center; color: #fff;
  padding: 64px 28px; border-radius: 28px;
  background: linear-gradient(135deg, #0a3fa8 0%, #0066e6 55%, #1a8cff 100%);
  box-shadow: 0 30px 70px rgba(0,102,230,.35);
  position: relative; overflow: hidden;
}
.md-closing-card::after {
  content: ""; position: absolute; width: 320px; height: 320px; border-radius: 50%;
  right: -90px; top: -120px; background: rgba(255,255,255,.12);
}
.md-closing-card h2 { font-size: clamp(26px, 3.4vw, 38px); font-weight: 800; letter-spacing: -0.02em; margin: 0 0 12px; position: relative; }
.md-closing-card p { margin: 0 0 30px; color: rgba(255,255,255,.9); font-size: 17px; position: relative; }
.md-closing-card .md-btn { position: relative; }

/* ---------- Keyframes ---------- */
@keyframes md-up { to { opacity: 1; transform: none; } }
@keyframes md-float { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-14px); } }
@keyframes md-drift { from { transform: translate(0,0) scale(1); } to { transform: translate(40px,30px) scale(1.15); } }
@keyframes md-pulse {
  0% { box-shadow: 0 0 0 0 rgba(74,222,128,.7); }
  70% { box-shadow: 0 0 0 10px rgba(74,222,128,0); }
  100% { box-shadow: 0 0 0 0 rgba(74,222,128,0); }
}

/* ---------- Responsive ---------- */
@media (max-width: 960px) {
  .md-hero { min-height: auto; padding-top: 50px; }
  .md-hero-inner { grid-template-columns: 1fr; gap: 40px; text-align: left; }
  .md-hero-img { max-width: 520px; }
  .md-chip-a { left: 0; }
  .md-chip-b { right: 0; }
  .md-steps-line-wrap { display: none; }
  .md-section { padding: 80px 24px; }
  .md-step-col { flex-basis: 100%; }
  .md-step { margin-top: 36px; }
}
@media (max-width: 520px) {
  .md-btn { width: 100%; }
  .md-chip { padding: 8px 12px 8px 8px; }
  .md-chip small { display: none; }
  .md-quote { padding: 40px 24px 28px; }
  .md-quote blockquote { font-size: 18px; }
}

/* ---------- Reduced motion ---------- */
@media (prefers-reduced-motion: reduce) {
  .md-enter, .md-reveal { opacity: 1 !important; transform: none !important; animation: none !important; transition: none !important; }
  .md-float, .md-chip, .md-blob, .md-pill-dot { animation: none !important; }
  .md-steps-line { transform: scaleX(1); transition: none; }
}
`;
