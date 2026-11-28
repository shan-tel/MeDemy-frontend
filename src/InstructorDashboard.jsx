import { useState, useEffect, useMemo } from "react";
import { useNavigate, Link } from "react-router-dom";
import Navbar from "./Navbar";
import Footer from "./Footer";

/* ------------------------------------------------------------------ */
/* Helpers (unchanged behaviour)                                       */
/* ------------------------------------------------------------------ */

const createEmptyQuestion = () => ({
  question_text: "",
  options: ["", "", "", ""],
  correct_answer: 0,
  marks: 5,
});

const createEmptySection = () => ({
  title: "",
  content: "",
  quiz: [],
});

const resizeImageToBase64 = (file) =>
  new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      const targetW = 800;
      const targetH = 450;
      const canvas = document.createElement("canvas");
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext("2d");

      const scale = Math.max(targetW / img.width, targetH / img.height);
      const drawW = img.width * scale;
      const drawH = img.height * scale;
      const offsetX = (targetW - drawW) / 2;
      const offsetY = (targetH - drawH) / 2;

      ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
      URL.revokeObjectURL(objectUrl);
      resolve(canvas.toDataURL("image/jpeg", 0.78));
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Could not read image file."));
    };

    img.src = objectUrl;
  });

/* ------------------------------------------------------------------ */
/* Icons                                                               */
/* ------------------------------------------------------------------ */

const ICONS = {
  home: "M3 10.5 12 3l9 7.5M5 9.5V20h5v-6h4v6h5V9.5",
  book: "M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2V5Zm2 14h13M8 7h7",
  users:
    "M16 19v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1M9.5 10a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM21 19v-1a4 4 0 0 0-3-3.87M15.5 3.13a3.5 3.5 0 0 1 0 6.74",
  plus: "M12 5v14M5 12h14",
  settings:
    "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm7.4-3a7.4 7.4 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7.6 7.6 0 0 0-2-1.2L14.5 3h-4l-.4 2.6a7.6 7.6 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6a7.4 7.4 0 0 0 0 2.4l-2 1.6 2 3.4 2.4-1a7.6 7.6 0 0 0 2 1.2l.4 2.6h4l.4-2.6a7.6 7.6 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2Z",
  logout: "M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9",
  menu: "M4 6h16M4 12h16M4 18h16",
  check: "M5 12.5 10 17.5 19 7",
  x: "M6 6l12 12M18 6 6 18",
  trash:
    "M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3",
  chevron: "m9 6 6 6-6 6",
  chevronLeft: "m15 6-6 6 6 6",
  arrow: "M5 12h14M13 6l6 6-6 6",
  image: "M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M9 9.5h.01",
  search: "M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16ZM21 21l-4.3-4.3",
  external:
    "M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5",
  award: "M12 14a6 6 0 1 0 0-12 6 6 0 0 0 0 12ZM8.5 13.5 7 22l5-3 5 3-1.5-8.5",
  alert:
    "M12 8v5M12 17h.01M10.3 3.9 2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z",
  sparkle: "M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z",
};

const Icon = ({ name, size = 18, stroke = 1.8 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={stroke}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    style={{ flexShrink: 0 }}
  >
    <path d={ICONS[name]} />
  </svg>
);

/* ------------------------------------------------------------------ */
/* Styles                                                              */
/* ------------------------------------------------------------------ */

const STYLES = `
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');

.idb {
  --bg: #f5f7fb;
  --surface: #ffffff;
  --surface-2: #f8fafc;
  --border: #e5e9f0;
  --border-strong: #d3d9e3;
  --text: #0b1220;
  --muted: #64748b;
  --muted-2: #94a3b8;
  --brand: #4f46e5;
  --brand-600: #4338ca;
  --brand-50: #eef2ff;
  --brand-100: #e0e7ff;
  --success: #059669;
  --success-50: #ecfdf5;
  --danger: #dc2626;
  --danger-50: #fef2f2;
  --radius: 14px;
  --shadow-sm: 0 1px 2px rgba(15,23,42,.04), 0 1px 3px rgba(15,23,42,.04);
  --shadow-md: 0 4px 12px rgba(15,23,42,.06), 0 2px 4px rgba(15,23,42,.04);
  --shadow-lg: 0 18px 40px -12px rgba(79,70,229,.25);
  --ease: cubic-bezier(.22,1,.36,1);
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: var(--bg);
  color: var(--text);
  font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
  -webkit-font-smoothing: antialiased;
}
.idb *, .idb *::before, .idb *::after { box-sizing: border-box; }

/* ---------- Animations ---------- */
@keyframes idb-fade-up { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
@keyframes idb-fade-in { from { opacity: 0; } to { opacity: 1; } }
@keyframes idb-pop { 0% { opacity: 0; transform: scale(.96) translateY(8px); } 100% { opacity: 1; transform: none; } }
@keyframes idb-shimmer { 0% { background-position: -400px 0; } 100% { background-position: 400px 0; } }
@keyframes idb-toast-in { from { opacity: 0; transform: translateY(-12px) scale(.96); } to { opacity: 1; transform: none; } }
@keyframes idb-spin { to { transform: rotate(360deg); } }
@keyframes idb-float { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-6px); } }
@keyframes idb-bar { from { width: 0; } }

.idb-page { animation: idb-fade-up .5s var(--ease) both; }
.idb-stagger > * { animation: idb-fade-up .55s var(--ease) both; }
.idb-stagger > *:nth-child(1) { animation-delay: .02s; }
.idb-stagger > *:nth-child(2) { animation-delay: .08s; }
.idb-stagger > *:nth-child(3) { animation-delay: .14s; }
.idb-stagger > *:nth-child(4) { animation-delay: .2s; }
.idb-stagger > *:nth-child(5) { animation-delay: .26s; }
.idb-stagger > *:nth-child(6) { animation-delay: .32s; }

@media (prefers-reduced-motion: reduce) {
  .idb *, .idb *::before, .idb *::after { animation: none !important; transition: none !important; }
}

/* ---------- Shell ---------- */
.idb-shell { flex: 1; display: flex; position: relative; min-height: calc(100vh - 70px); }

.idb-side {
  width: 272px; flex-shrink: 0; background: var(--surface);
  border-right: 1px solid var(--border);
  display: flex; flex-direction: column; justify-content: space-between;
  padding: 18px 14px; transition: width .28s var(--ease), transform .3s var(--ease);
  position: sticky; top: 0; align-self: flex-start; height: calc(100vh - 70px);
  overflow-y: auto; overflow-x: hidden;
}
.idb-side.collapsed { width: 78px; }

.idb-profile {
  display: flex; align-items: center; gap: 12px; padding: 10px;
  border-radius: 12px; border: 1px solid var(--border); background: var(--surface-2);
  cursor: pointer; margin-bottom: 22px; transition: border-color .2s, background .2s;
  width: 100%; text-align: left; font: inherit; color: inherit;
}
.idb-profile:hover { border-color: var(--brand-100); background: var(--brand-50); }
.idb-avatar {
  width: 38px; height: 38px; border-radius: 11px; flex-shrink: 0;
  background: linear-gradient(135deg, #6366f1, #4f46e5); color: #fff;
  display: flex; align-items: center; justify-content: center; font-weight: 800;
  box-shadow: 0 4px 10px rgba(79,70,229,.35);
}
.idb-profile-name { font-weight: 700; font-size: 14px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.idb-profile-sub { font-size: 12px; color: var(--muted); }
.idb-profile-chev { margin-left: auto; color: var(--muted-2); transition: transform .28s var(--ease); }
.idb-side.collapsed .idb-profile-chev { transform: rotate(180deg); margin-left: 0; }

.idb-nav-label { font-size: 11px; font-weight: 700; color: var(--muted-2); letter-spacing: .08em; text-transform: uppercase; padding: 0 12px 8px; }
.idb-nav { display: flex; flex-direction: column; gap: 4px; }
.idb-nav-item {
  position: relative; display: flex; align-items: center; gap: 12px; width: 100%;
  padding: 11px 12px; border-radius: 10px; border: none; background: transparent;
  color: #475569; font: inherit; font-size: 14px; font-weight: 500; cursor: pointer;
  transition: background .18s, color .18s, transform .18s; text-align: left;
}
.idb-nav-item:hover { background: var(--surface-2); color: var(--text); }
.idb-nav-item.active { background: var(--brand-50); color: var(--brand); font-weight: 700; }
.idb-nav-item.active::before {
  content: ""; position: absolute; left: -14px; top: 9px; bottom: 9px; width: 3px;
  border-radius: 0 4px 4px 0; background: var(--brand); animation: idb-fade-in .3s;
}
.idb-nav-item span.label { flex: 1; white-space: nowrap; }
.idb-badge { padding: 2px 8px; border-radius: 20px; font-size: 12px; font-weight: 700; background: #e8ecf3; color: #475569; }
.idb-nav-item.active .idb-badge { background: var(--brand); color: #fff; }
.idb-side.collapsed .label, .idb-side.collapsed .idb-badge,
.idb-side.collapsed .idb-profile-meta, .idb-side.collapsed .idb-nav-label { display: none; }
.idb-side.collapsed .idb-nav-item, .idb-side.collapsed .idb-logout { justify-content: center; }

.idb-logout {
  display: flex; align-items: center; gap: 12px; padding: 11px 12px; border-radius: 10px;
  border: 1px solid #fde4e4; background: var(--danger-50); color: var(--danger);
  font: inherit; font-weight: 600; font-size: 14px; cursor: pointer; margin-top: 18px;
  transition: background .18s, transform .18s;
}
.idb-logout:hover { background: #fee2e2; }

.idb-main { flex: 1; min-width: 0; padding: 32px clamp(18px, 4vw, 48px) 56px; max-width: 1180px; width: 100%; }

.idb-mobilebar { display: none; }
.idb-overlay { display: none; }

@media (max-width: 860px) {
  .idb-side { position: fixed; left: 0; top: 0; bottom: 0; height: 100vh; z-index: 60; transform: translateX(-100%); width: 280px !important; box-shadow: var(--shadow-md); }
  .idb-side.mobile-open { transform: none; }
  .idb-side.collapsed .label, .idb-side.collapsed .idb-badge,
  .idb-side.collapsed .idb-profile-meta, .idb-side.collapsed .idb-nav-label { display: initial; }
  .idb-side.collapsed .idb-nav-item, .idb-side.collapsed .idb-logout { justify-content: flex-start; }
  .idb-mobilebar {
    display: flex; align-items: center; gap: 12px; padding: 12px 18px; background: var(--surface);
    border-bottom: 1px solid var(--border); position: sticky; top: 0; z-index: 40;
  }
  .idb-overlay { display: block; position: fixed; inset: 0; background: rgba(15,23,42,.45); z-index: 55; animation: idb-fade-in .25s; backdrop-filter: blur(2px); }
  .idb-shell { flex-direction: column; }
}

/* ---------- Primitives ---------- */
.idb-card { background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); padding: 24px; box-shadow: var(--shadow-sm); }
.idb-h1 { margin: 0; font-size: 26px; font-weight: 800; letter-spacing: -.02em; }
.idb-sub { margin: 6px 0 0; color: var(--muted); font-size: 14px; line-height: 1.6; }
.idb-head { display: flex; justify-content: space-between; align-items: flex-end; gap: 14px; flex-wrap: wrap; margin-bottom: 26px; }

.idb-btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 8px;
  padding: 10px 18px; border-radius: 10px; border: 1px solid transparent;
  font: inherit; font-size: 14px; font-weight: 600; cursor: pointer; text-decoration: none;
  transition: transform .18s var(--ease), box-shadow .2s, background .2s, border-color .2s; white-space: nowrap;
}
.idb-btn:active { transform: scale(.98); }
.idb-btn:disabled { opacity: .6; cursor: not-allowed; }
.idb-btn.primary { background: var(--brand); color: #fff; box-shadow: 0 6px 14px -4px rgba(79,70,229,.5); }
.idb-btn.primary:hover:not(:disabled) { background: var(--brand-600); transform: translateY(-1px); box-shadow: 0 10px 20px -6px rgba(79,70,229,.55); }
.idb-btn.secondary { background: var(--surface); color: var(--text); border-color: var(--border-strong); }
.idb-btn.secondary:hover:not(:disabled) { background: var(--surface-2); border-color: #b8c1d1; transform: translateY(-1px); }
.idb-btn.ghost { background: transparent; color: var(--muted); padding: 8px 12px; }
.idb-btn.ghost:hover { background: var(--surface-2); color: var(--text); }
.idb-btn.danger-ghost { background: transparent; color: var(--danger); padding: 6px 10px; font-size: 13px; }
.idb-btn.danger-ghost:hover { background: var(--danger-50); }
.idb-btn.sm { padding: 7px 12px; font-size: 13px; }
.idb-btn.lg { padding: 13px 22px; font-size: 15px; }
.idb-spinner { width: 16px; height: 16px; border-radius: 50%; border: 2px solid rgba(255,255,255,.4); border-top-color: #fff; animation: idb-spin .7s linear infinite; }

.idb-field { display: flex; flex-direction: column; gap: 6px; }
.idb-label { font-size: 13px; font-weight: 600; color: #334155; }
.idb-hint { font-size: 12px; color: var(--muted); font-weight: 500; }
.idb-input, .idb-textarea, .idb-select {
  width: 100%; padding: 11px 14px; border-radius: 10px; border: 1px solid var(--border-strong);
  background: var(--surface); color: var(--text); font: inherit; font-size: 14px; outline: none;
  transition: border-color .18s, box-shadow .18s;
}
.idb-textarea { resize: vertical; line-height: 1.55; }
.idb-input::placeholder, .idb-textarea::placeholder { color: var(--muted-2); }
.idb-input:focus, .idb-textarea:focus, .idb-select:focus { border-color: var(--brand); box-shadow: 0 0 0 4px rgba(79,70,229,.14); }

.idb-pill { display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; border-radius: 20px; background: var(--brand-50); color: var(--brand); font-size: 12px; font-weight: 700; }
.idb-pill.green { background: var(--success-50); color: var(--success); }

/* ---------- Toast ---------- */
.idb-toast {
  position: fixed; top: 86px; right: 24px; z-index: 100; display: flex; align-items: center; gap: 12px;
  padding: 14px 18px; background: #0f172a; color: #fff; border-radius: 12px; font-size: 14px; font-weight: 600;
  box-shadow: 0 18px 40px -10px rgba(15,23,42,.45); animation: idb-toast-in .4s var(--ease);
  max-width: calc(100vw - 32px);
}
.idb-toast-icon { width: 24px; height: 24px; border-radius: 50%; background: #10b981; display: flex; align-items: center; justify-content: center; }
.idb-toast button { background: none; border: none; color: #94a3b8; cursor: pointer; padding: 2px; display: flex; }
.idb-toast button:hover { color: #fff; }

.idb-alert { display: flex; align-items: center; gap: 10px; padding: 12px 16px; border-radius: 12px; background: var(--danger-50); border: 1px solid #fecaca; color: var(--danger); font-weight: 600; font-size: 14px; animation: idb-pop .3s var(--ease); }

/* ---------- Overview ---------- */
.idb-hero {
  position: relative; overflow: hidden; padding: 34px; border-radius: 18px; color: #fff;
  background: radial-gradient(1200px 400px at 90% -20%, rgba(255,255,255,.18), transparent 60%),
              linear-gradient(135deg, #4f46e5 0%, #6d5bf0 55%, #8b5cf6 100%);
  box-shadow: var(--shadow-lg);
  display: flex; justify-content: space-between; align-items: center; gap: 24px; flex-wrap: wrap;
}
.idb-hero::after { content: ""; position: absolute; width: 260px; height: 260px; right: -60px; bottom: -120px; border-radius: 50%; background: rgba(255,255,255,.08); animation: idb-float 7s ease-in-out infinite; }
.idb-hero h1 { margin: 10px 0 8px; font-size: 30px; font-weight: 800; letter-spacing: -.025em; }
.idb-hero p { margin: 0; max-width: 540px; color: rgba(255,255,255,.85); line-height: 1.65; font-size: 15px; }
.idb-hero .tag { display: inline-flex; align-items: center; gap: 6px; padding: 5px 12px; border-radius: 20px; background: rgba(255,255,255,.18); font-size: 12px; font-weight: 700; letter-spacing: .04em; backdrop-filter: blur(6px); }
.idb-hero-actions { display: flex; gap: 12px; flex-wrap: wrap; position: relative; z-index: 1; }
.idb-hero .idb-btn.light { background: #fff; color: var(--brand); box-shadow: 0 8px 18px -6px rgba(0,0,0,.25); }
.idb-hero .idb-btn.light:hover { transform: translateY(-1px); }
.idb-hero .idb-btn.outline { background: rgba(255,255,255,.12); color: #fff; border-color: rgba(255,255,255,.35); }
.idb-hero .idb-btn.outline:hover { background: rgba(255,255,255,.2); }

.idb-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 18px; }
.idb-stat { display: flex; gap: 16px; align-items: center; transition: transform .25s var(--ease), box-shadow .25s; }
.idb-stat:hover { transform: translateY(-3px); box-shadow: var(--shadow-md); }
.idb-stat-icon { width: 46px; height: 46px; border-radius: 13px; display: flex; align-items: center; justify-content: center; background: var(--brand-50); color: var(--brand); }
.idb-stat-icon.green { background: var(--success-50); color: var(--success); }
.idb-stat-icon.amber { background: #fffbeb; color: #d97706; }
.idb-stat-label { font-size: 13px; color: var(--muted); font-weight: 600; }
.idb-stat-value { font-size: 28px; font-weight: 800; letter-spacing: -.02em; margin-top: 2px; }

.idb-overview-grid { display: grid; grid-template-columns: minmax(0, 1.6fr) minmax(0, 1fr); gap: 20px; }
@media (max-width: 1000px) { .idb-overview-grid { grid-template-columns: 1fr; } }

.idb-progress-track { height: 8px; border-radius: 8px; background: #e8ecf3; overflow: hidden; }
.idb-progress-fill { height: 100%; border-radius: 8px; background: linear-gradient(90deg, #6366f1, #8b5cf6); animation: idb-bar .9s var(--ease); transition: width .6s var(--ease); }

.idb-step { display: flex; gap: 14px; align-items: center; padding: 14px 16px; border-radius: 12px; border: 1px solid var(--border); background: var(--surface); transition: border-color .2s, background .2s, transform .2s; flex-wrap: wrap; }
.idb-step:hover { border-color: var(--brand-100); background: var(--surface-2); transform: translateX(2px); }
.idb-step-dot { width: 30px; height: 30px; border-radius: 50%; flex-shrink: 0; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 13px; border: 2px solid var(--border-strong); color: var(--muted); background: #fff; transition: all .3s var(--ease); }
.idb-step.done .idb-step-dot { background: var(--success); border-color: var(--success); color: #fff; }
.idb-step-body { flex: 1; min-width: 200px; }
.idb-step-title { font-weight: 700; font-size: 15px; }
.idb-step.done .idb-step-title { color: var(--muted); text-decoration: line-through; text-decoration-color: var(--muted-2); }
.idb-step-desc { font-size: 13px; color: var(--muted); margin-top: 2px; }

.idb-ring { position: relative; width: 120px; height: 120px; flex-shrink: 0; }
.idb-ring svg { transform: rotate(-90deg); }
.idb-ring-bg { stroke: #e8ecf3; }
.idb-ring-fg { stroke: url(#idb-grad); stroke-linecap: round; transition: stroke-dashoffset .9s var(--ease); }
.idb-ring-text { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; font-weight: 800; font-size: 24px; }
.idb-ring-text small { font-size: 11px; color: var(--muted); font-weight: 600; }

.idb-recent { display: flex; flex-direction: column; gap: 4px; }
.idb-recent-row { display: flex; align-items: center; gap: 12px; padding: 10px; border-radius: 10px; transition: background .18s; }
.idb-recent-row:hover { background: var(--surface-2); }
.idb-thumb { width: 44px; height: 44px; border-radius: 10px; background: linear-gradient(135deg, #c7d2fe, #a5b4fc) center/cover; flex-shrink: 0; }

/* ---------- Courses ---------- */
.idb-toolbar { display: flex; gap: 12px; flex-wrap: wrap; margin-bottom: 22px; }
.idb-search { position: relative; flex: 1; min-width: 220px; max-width: 380px; }
.idb-search svg { position: absolute; left: 13px; top: 50%; transform: translateY(-50%); color: var(--muted-2); }
.idb-search .idb-input { padding-left: 40px; }

.idb-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(290px, 1fr)); gap: 22px; }
.idb-course { padding: 0; overflow: hidden; display: flex; flex-direction: column; transition: transform .3s var(--ease), box-shadow .3s, border-color .3s; }
.idb-course:hover { transform: translateY(-5px); box-shadow: 0 20px 40px -16px rgba(15,23,42,.2); border-color: var(--brand-100); }
.idb-course-cover { height: 160px; background: linear-gradient(135deg, #c7d2fe, #a5b4fc) center/cover; position: relative; overflow: hidden; }
.idb-course-cover > div { position: absolute; inset: 0; background: inherit; transition: transform .6s var(--ease); }
.idb-course:hover .idb-course-cover > div { transform: scale(1.06); }
.idb-course-cover .idb-pill { position: absolute; top: 12px; left: 12px; z-index: 1; background: rgba(255,255,255,.92); backdrop-filter: blur(6px); }
.idb-course-body { padding: 20px; flex: 1; display: flex; flex-direction: column; }
.idb-course h3 { margin: 0 0 8px; font-size: 17px; font-weight: 700; letter-spacing: -.01em; }
.idb-clamp { display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; margin: 0 0 16px; font-size: 14px; color: var(--muted); line-height: 1.55; }
.idb-course-foot { margin-top: auto; display: flex; justify-content: space-between; padding-top: 14px; border-top: 1px solid #eef1f6; font-size: 13px; font-weight: 600; color: #475569; }

.idb-empty { text-align: center; padding: 56px 24px; }
.idb-empty-icon { width: 64px; height: 64px; border-radius: 18px; background: var(--brand-50); color: var(--brand); display: inline-flex; align-items: center; justify-content: center; margin-bottom: 16px; animation: idb-float 4s ease-in-out infinite; }
.idb-empty h3 { margin: 0 0 6px; font-size: 18px; }
.idb-empty p { margin: 0 0 20px; color: var(--muted); font-size: 14px; }

.idb-skel { border-radius: 10px; background: linear-gradient(90deg, #eef1f6 0%, #f7f9fc 50%, #eef1f6 100%); background-size: 800px 100%; animation: idb-shimmer 1.4s linear infinite; }

/* ---------- Table ---------- */
.idb-table-wrap { overflow-x: auto; }
.idb-table { width: 100%; border-collapse: collapse; min-width: 560px; }
.idb-table th { padding: 14px 20px; text-align: left; font-size: 12px; font-weight: 700; color: var(--muted); letter-spacing: .05em; text-transform: uppercase; background: var(--surface-2); border-bottom: 1px solid var(--border); }
.idb-table td { padding: 16px 20px; font-size: 14px; border-bottom: 1px solid #f0f3f8; color: #475569; }
.idb-table tbody tr { transition: background .15s; animation: idb-fade-up .45s var(--ease) both; }
.idb-table tbody tr:hover { background: var(--surface-2); }
.idb-table tbody tr:last-child td { border-bottom: none; }
.idb-table td.strong { color: var(--text); font-weight: 600; }

/* ---------- Builder ---------- */
.idb-stepper { display: flex; align-items: center; gap: 8px; margin-bottom: 26px; overflow-x: auto; padding: 4px 2px; }
.idb-stepper-item { display: flex; align-items: center; gap: 10px; background: none; border: none; font: inherit; cursor: pointer; padding: 6px 4px; color: var(--muted); font-weight: 600; font-size: 14px; white-space: nowrap; }
.idb-stepper-num { width: 30px; height: 30px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 13px; font-weight: 700; border: 2px solid var(--border-strong); background: #fff; transition: all .3s var(--ease); }
.idb-stepper-item.active { color: var(--text); }
.idb-stepper-item.active .idb-stepper-num { border-color: var(--brand); background: var(--brand); color: #fff; box-shadow: 0 0 0 5px rgba(79,70,229,.15); }
.idb-stepper-item.done .idb-stepper-num { border-color: var(--success); background: var(--success); color: #fff; }
.idb-stepper-line { flex: 1; min-width: 24px; height: 2px; background: var(--border); border-radius: 2px; position: relative; overflow: hidden; }
.idb-stepper-line::after { content: ""; position: absolute; inset: 0; background: var(--success); transform: scaleX(0); transform-origin: left; transition: transform .5s var(--ease); }
.idb-stepper-line.filled::after { transform: scaleX(1); }

.idb-builder { display: grid; grid-template-columns: minmax(0, 1fr) 300px; gap: 22px; align-items: start; }
@media (max-width: 1060px) { .idb-builder { grid-template-columns: 1fr; } }
.idb-stack { display: flex; flex-direction: column; gap: 18px; }
.idb-aside { position: sticky; top: 20px; display: flex; flex-direction: column; gap: 16px; }
@media (max-width: 1060px) { .idb-aside { position: static; } }

.idb-card-title { margin: 0 0 4px; font-size: 17px; font-weight: 700; letter-spacing: -.01em; }
.idb-card-desc { margin: 0 0 20px; color: var(--muted); font-size: 13px; }

.idb-drop { position: relative; display: block; border: 2px dashed var(--border-strong); border-radius: 14px; background: var(--surface-2); padding: 26px; text-align: center; cursor: pointer; transition: border-color .2s, background .2s; }
.idb-drop:hover { border-color: var(--brand); background: var(--brand-50); }
.idb-drop input { position: absolute; inset: 0; opacity: 0; cursor: pointer; }
.idb-drop-icon { width: 44px; height: 44px; border-radius: 12px; background: #fff; border: 1px solid var(--border); color: var(--brand); display: inline-flex; align-items: center; justify-content: center; margin-bottom: 10px; }
.idb-drop strong { display: block; font-size: 14px; }
.idb-drop span { font-size: 12px; color: var(--muted); }
.idb-cover-preview { position: relative; border-radius: 14px; overflow: hidden; aspect-ratio: 16/9; max-width: 420px; animation: idb-pop .4s var(--ease); border: 1px solid var(--border); }
.idb-cover-preview img { width: 100%; height: 100%; object-fit: cover; display: block; }
.idb-cover-remove { position: absolute; top: 10px; right: 10px; background: rgba(15,23,42,.75); color: #fff; border: none; width: 30px; height: 30px; border-radius: 50%; cursor: pointer; display: flex; align-items: center; justify-content: center; transition: background .2s; }
.idb-cover-remove:hover { background: var(--danger); }

.idb-section { padding: 20px; border-radius: 14px; border: 1px solid var(--border); background: var(--surface-2); animation: idb-pop .4s var(--ease) both; }
.idb-section + .idb-section { margin-top: 16px; }
.idb-section-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px; }
.idb-section-num { display: inline-flex; align-items: center; gap: 10px; font-weight: 700; font-size: 14px; }
.idb-section-num i { font-style: normal; width: 28px; height: 28px; border-radius: 8px; background: var(--brand); color: #fff; display: inline-flex; align-items: center; justify-content: center; font-size: 13px; }
.idb-quiz-box { margin-top: 18px; padding-top: 16px; border-top: 1px dashed var(--border-strong); }
.idb-quiz-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; gap: 10px; flex-wrap: wrap; }

.idb-q { padding: 16px; border-radius: 12px; background: var(--surface); border: 1px solid var(--border); animation: idb-pop .35s var(--ease) both; }
.idb-q + .idb-q { margin-top: 12px; }
.idb-q-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; font-size: 13px; font-weight: 700; }
.idb-options { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin: 10px 0 14px; }
@media (max-width: 640px) { .idb-options { grid-template-columns: 1fr; } }
.idb-opt { display: flex; align-items: center; gap: 10px; padding: 4px 4px 4px 10px; border: 1px solid var(--border-strong); border-radius: 10px; background: #fff; transition: border-color .18s, background .18s, box-shadow .18s; }
.idb-opt:focus-within { border-color: var(--brand); box-shadow: 0 0 0 4px rgba(79,70,229,.12); }
.idb-opt.correct { border-color: var(--success); background: var(--success-50); }
.idb-opt-radio { width: 20px; height: 20px; border-radius: 50%; border: 2px solid var(--border-strong); background: #fff; flex-shrink: 0; cursor: pointer; display: flex; align-items: center; justify-content: center; color: #fff; padding: 0; transition: all .2s var(--ease); }
.idb-opt.correct .idb-opt-radio { background: var(--success); border-color: var(--success); transform: scale(1.1); }
.idb-opt input { border: none; background: transparent; outline: none; flex: 1; min-width: 0; padding: 8px 6px; font: inherit; font-size: 14px; color: var(--text); }
.idb-q-foot { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
.idb-marks { display: flex; align-items: center; gap: 8px; font-size: 13px; font-weight: 600; color: #475569; }
.idb-marks input { width: 76px; }
.idb-hint-text { font-size: 12px; color: var(--muted); }

.idb-summary-row { display: flex; justify-content: space-between; align-items: center; padding: 10px 0; font-size: 14px; color: #475569; border-bottom: 1px dashed var(--border); }
.idb-summary-row:last-child { border-bottom: none; }
.idb-summary-row b { color: var(--text); font-size: 15px; font-variant-numeric: tabular-nums; }
.idb-summary-total { margin-top: 6px; padding: 14px 16px; border-radius: 12px; background: var(--brand-50); display: flex; justify-content: space-between; align-items: center; color: var(--brand); font-weight: 700; }
.idb-summary-total b { font-size: 22px; font-weight: 800; }

.idb-footer-bar { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; }

.idb-review-item { display: flex; gap: 14px; align-items: flex-start; padding: 14px 0; border-bottom: 1px dashed var(--border); }
.idb-review-item:last-child { border-bottom: none; }
.idb-review-item .idb-step-dot { width: 26px; height: 26px; }
.idb-review-item.done .idb-step-dot { background: var(--success); border-color: var(--success); color: #fff; }
.idb-review-item.warn .idb-step-dot { background: #fff7ed; border-color: #fdba74; color: #ea580c; }

/* ---------- Settings ---------- */
.idb-row { display: flex; justify-content: space-between; align-items: center; gap: 16px; flex-wrap: wrap; padding: 6px 0; }
.idb-divider { border: none; border-top: 1px solid var(--border); margin: 18px 0; }
`;

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

const BUILDER_STEPS = [
  "Course details",
  "Sections & quizzes",
  "Final exam & publish",
];

export default function InstructorDashboard() {
  const navigate = useNavigate();

  // Navigation & Sidebar State
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("overview"); // overview | courses | enrollments | create | settings
  const [builderStep, setBuilderStep] = useState(0);

  // Data State
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [search, setSearch] = useState("");

  // Course Builder State
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [coverImage, setCoverImage] = useState("");
  const [passMark, setPassMark] = useState(50);
  const [sections, setSections] = useState([createEmptySection()]);
  const [courseQuiz, setCourseQuiz] = useState([]);

  const token = localStorage.getItem("access_token");
  const role = localStorage.getItem("user_role");
  const fullName = localStorage.getItem("full_name") || "Instructor";
  const userId = localStorage.getItem("user_id");

  useEffect(() => {
    if (!token || (role !== "instructor" && role !== "teacher")) {
      navigate("/login");
      return;
    }

    const fetchMyCourses = async () => {
      try {
        const response = await fetch(
          "http://127.0.0.1:8000/courses/instructor-courses",
          {
            headers: { Authorization: `Bearer ${token}` },
          },
        );
        if (response.status === 401 || response.status === 403) {
          localStorage.clear();
          navigate("/login");
          return;
        }
        if (response.ok) {
          const data = await response.json();
          setCourses(data);
        }
      } catch (err) {
        console.error("Error fetching courses:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchMyCourses();
  }, [token, role, navigate]);

  // Auto-dismiss success toast
  useEffect(() => {
    if (!successMsg) return;
    const t = setTimeout(() => setSuccessMsg(""), 4500);
    return () => clearTimeout(t);
  }, [successMsg]);

  // Lock page scroll behind the mobile drawer
  useEffect(() => {
    document.body.style.overflow = mobileNavOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileNavOpen]);

  // --- Computed Stats ---
  const totalStudents = courses.reduce(
    (sum, c) => sum + Number(c.enrolled_count || 0),
    0,
  );
  const avgPassMark = courses.length
    ? Math.round(
        courses.reduce((sum, c) => sum + Number(c.pass_mark || 50), 0) /
          courses.length,
      )
    : 50;

  const filteredCourses = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return courses;
    return courses.filter(
      (c) =>
        (c.title || "").toLowerCase().includes(q) ||
        (c.description || "").toLowerCase().includes(q),
    );
  }, [courses, search]);

  const setupDone = [courses.length > 0, totalStudents > 0].filter(
    Boolean,
  ).length;
  const setupPct = Math.round((setupDone / 2) * 100);

  // --- Cover Image Upload ---
  const handleImageSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image file (PNG, JPG, WebP).");
      return;
    }
    try {
      setError("");
      const compressed = await resizeImageToBase64(file);
      setCoverImage(compressed);
    } catch {
      setError("Could not process that image. Try another file.");
    }
  };

  // --- Section Helpers (immutable updates) ---
  const addSection = () =>
    setSections((prev) => [...prev, createEmptySection()]);
  const removeSection = (sIdx) =>
    setSections((prev) => prev.filter((_, idx) => idx !== sIdx));
  const updateSectionField = (sIdx, field, value) =>
    setSections((prev) =>
      prev.map((s, i) => (i === sIdx ? { ...s, [field]: value } : s)),
    );

  // --- Section Quiz Helpers ---
  const mapSectionQuiz = (sIdx, fn) =>
    setSections((prev) =>
      prev.map((s, i) => (i === sIdx ? { ...s, quiz: fn(s.quiz) } : s)),
    );
  const addSectionQuestion = (sIdx) =>
    mapSectionQuiz(sIdx, (quiz) => [...quiz, createEmptyQuestion()]);
  const removeSectionQuestion = (sIdx, qIdx) =>
    mapSectionQuiz(sIdx, (quiz) => quiz.filter((_, idx) => idx !== qIdx));
  const updateSectionQuestion = (sIdx, qIdx, field, value) =>
    mapSectionQuiz(sIdx, (quiz) =>
      quiz.map((q, i) => (i === qIdx ? { ...q, [field]: value } : q)),
    );
  const updateSectionOption = (sIdx, qIdx, oIdx, value) =>
    mapSectionQuiz(sIdx, (quiz) =>
      quiz.map((q, i) =>
        i === qIdx
          ? { ...q, options: q.options.map((o, j) => (j === oIdx ? value : o)) }
          : q,
      ),
    );

  // --- Final Course Quiz Helpers ---
  const addCourseQuestion = () =>
    setCourseQuiz((prev) => [...prev, createEmptyQuestion()]);
  const removeCourseQuestion = (qIdx) =>
    setCourseQuiz((prev) => prev.filter((_, idx) => idx !== qIdx));
  const updateCourseQuestion = (qIdx, field, value) =>
    setCourseQuiz((prev) =>
      prev.map((q, i) => (i === qIdx ? { ...q, [field]: value } : q)),
    );
  const updateCourseOption = (qIdx, oIdx, value) =>
    setCourseQuiz((prev) =>
      prev.map((q, i) =>
        i === qIdx
          ? { ...q, options: q.options.map((o, j) => (j === oIdx ? value : o)) }
          : q,
      ),
    );

  // --- Marking Scheme Totals ---
  const sectionQuizMarks = sections.reduce(
    (sum, sec) =>
      sum + sec.quiz.reduce((qSum, q) => qSum + Number(q.marks || 0), 0),
    0,
  );
  const finalQuizMarks = courseQuiz.reduce(
    (sum, q) => sum + Number(q.marks || 0),
    0,
  );
  const totalMarks = sectionQuizMarks + finalQuizMarks;
  const sectionQuestionCount = sections.reduce(
    (s, sec) => s + sec.quiz.length,
    0,
  );

  // --- Navigation helpers ---
  const goTab = (id) => {
    setActiveTab(id);
    setError("");
    setSuccessMsg("");
    setMobileNavOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const goNextStep = () => {
    if (builderStep === 0 && (!title.trim() || !description.trim())) {
      setError("Please fill in the course title and description.");
      return;
    }
    setError("");
    setBuilderStep((s) => Math.min(s + 1, BUILDER_STEPS.length - 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const goPrevStep = () => {
    setError("");
    setBuilderStep((s) => Math.max(s - 1, 0));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // --- Submit Full Course ---
  const handleCreateCourse = async (e) => {
    e.preventDefault();

    // Pressing Enter in an earlier step moves forward instead of publishing
    if (builderStep < BUILDER_STEPS.length - 1) {
      goNextStep();
      return;
    }

    setError("");
    setSuccessMsg("");

    if (!title.trim() || !description.trim()) {
      setError("Please fill in the course title and description.");
      setBuilderStep(0);
      return;
    }

    const payload = {
      title,
      description,
      image_url: coverImage || null,
      pass_mark: Number(passMark),
      total_marks: totalMarks,
      sections,
      course_quiz: courseQuiz,
    };

    setSubmitting(true);
    try {
      const response = await fetch("http://127.0.0.1:8000/courses/full", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (response.ok) {
        const newCourseSummary = {
          id: data.id,
          title: data.title,
          description: data.description,
          image_url: data.image_url || coverImage || null,
          pass_mark: data.pass_mark ?? Number(passMark),
          total_marks: data.total_marks ?? totalMarks,
          sections_count: sections.length,
          enrolled_count: 0,
        };
        setCourses((prev) => [newCourseSummary, ...prev]);
        setTitle("");
        setDescription("");
        setCoverImage("");
        setPassMark(50);
        setSections([createEmptySection()]);
        setCourseQuiz([]);
        setBuilderStep(0);
        setSuccessMsg("Course published successfully.");
        setActiveTab("courses");
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        setError(data.detail || "Failed to publish course.");
      }
    } catch (err) {
      console.error("Error creating course:", err);
      setError("Could not connect to the server.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = () => {
    localStorage.clear();
    navigate("/login");
  };

  const navItems = [
    { id: "overview", label: "Overview", icon: "home" },
    { id: "courses", label: "My Courses", icon: "book", badge: courses.length },
    {
      id: "enrollments",
      label: "Enrolled Students",
      icon: "users",
      badge: totalStudents,
    },
    { id: "create", label: "Create Course", icon: "plus" },
    { id: "settings", label: "Settings", icon: "settings" },
  ];

  const activeLabel = navItems.find((n) => n.id === activeTab)?.label;

  /* ---------- Reusable renderers ---------- */

  const renderQuestion = ({
    q,
    qIdx,
    label,
    onRemove,
    onText,
    onOption,
    onCorrect,
    onMarks,
    placeholder,
  }) => (
    <div className="idb-q" key={qIdx}>
      <div className="idb-q-head">
        <span>
          {label} {qIdx + 1}
        </span>
        <button
          type="button"
          className="idb-btn danger-ghost"
          onClick={onRemove}
        >
          <Icon name="trash" size={14} /> Delete
        </button>
      </div>
      <input
        type="text"
        className="idb-input"
        placeholder={placeholder}
        value={q.question_text}
        onChange={(e) => onText(e.target.value)}
      />
      <div className="idb-options">
        {q.options.map((opt, oIdx) => {
          const correct = q.correct_answer === oIdx;
          return (
            <div key={oIdx} className={`idb-opt ${correct ? "correct" : ""}`}>
              <button
                type="button"
                className="idb-opt-radio"
                title="Mark as correct answer"
                aria-label={`Mark option ${String.fromCharCode(65 + oIdx)} as correct`}
                onClick={() => onCorrect(oIdx)}
              >
                {correct && <Icon name="check" size={12} stroke={3} />}
              </button>
              <input
                type="text"
                placeholder={`Option ${String.fromCharCode(65 + oIdx)}`}
                value={opt}
                onChange={(e) => onOption(oIdx, e.target.value)}
              />
            </div>
          );
        })}
      </div>
      <div className="idb-q-foot">
        <span className="idb-hint-text">
          Click the circle to mark the correct answer (currently Option{" "}
          {String.fromCharCode(65 + q.correct_answer)}).
        </span>
        <label className="idb-marks">
          Marks
          <input
            type="number"
            min="1"
            className="idb-input"
            value={q.marks}
            onChange={(e) => onMarks(Number(e.target.value))}
          />
        </label>
      </div>
    </div>
  );

  const stat = (icon, tone, label, value) => (
    <div className="idb-card idb-stat">
      <div className={`idb-stat-icon ${tone}`}>
        <Icon name={icon} size={22} />
      </div>
      <div>
        <div className="idb-stat-label">{label}</div>
        <div className="idb-stat-value">{value}</div>
      </div>
    </div>
  );

  const circumference = 2 * Math.PI * 50;

  return (
    <div className="idb">
      <style>{STYLES}</style>
      <Navbar />

      {successMsg && (
        <div className="idb-toast" role="status">
          <span className="idb-toast-icon">
            <Icon name="check" size={14} stroke={3} />
          </span>
          {successMsg}
          <button
            type="button"
            onClick={() => setSuccessMsg("")}
            aria-label="Dismiss"
          >
            <Icon name="x" size={16} />
          </button>
        </div>
      )}

      {/* Mobile top bar */}
      <div className="idb-mobilebar">
        <button
          type="button"
          className="idb-btn secondary sm"
          onClick={() => setMobileNavOpen(true)}
          aria-label="Open menu"
        >
          <Icon name="menu" size={18} />
        </button>
        <strong style={{ fontSize: 15 }}>{activeLabel}</strong>
      </div>

      {mobileNavOpen && (
        <div className="idb-overlay" onClick={() => setMobileNavOpen(false)} />
      )}

      <div className="idb-shell">
        {/* Sidebar */}
        <aside
          className={`idb-side ${sidebarOpen ? "" : "collapsed"} ${mobileNavOpen ? "mobile-open" : ""}`}
        >
          <div>
            <button
              type="button"
              className="idb-profile"
              onClick={() => setSidebarOpen(!sidebarOpen)}
              title={sidebarOpen ? "Collapse sidebar" : "Expand sidebar"}
            >
              <div className="idb-avatar">
                {fullName.charAt(0).toUpperCase()}
              </div>
              <div
                className="idb-profile-meta"
                style={{ minWidth: 0, flex: 1 }}
              >
                <div className="idb-profile-name">{fullName}</div>
                <div className="idb-profile-sub">Instructor Studio</div>
              </div>
              <span className="idb-profile-chev">
                <Icon name="chevronLeft" size={16} />
              </span>
            </button>

            <div className="idb-nav-label">Workspace</div>
            <nav className="idb-nav">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`idb-nav-item ${activeTab === item.id ? "active" : ""}`}
                  onClick={() => goTab(item.id)}
                  title={item.label}
                >
                  <Icon name={item.icon} />
                  <span className="label">{item.label}</span>
                  {item.badge !== undefined && (
                    <span className="idb-badge">{item.badge}</span>
                  )}
                </button>
              ))}
            </nav>
          </div>

          <button type="button" className="idb-logout" onClick={handleLogout}>
            <Icon name="logout" />
            <span className="label">Log Out</span>
          </button>
        </aside>

        {/* Main */}
        <main className="idb-main">
          {/* ---------------- OVERVIEW ---------------- */}
          {activeTab === "overview" && (
            <div
              key="overview"
              className="idb-stagger"
              style={{ display: "flex", flexDirection: "column", gap: 22 }}
            >
              <div className="idb-hero">
                <div style={{ position: "relative", zIndex: 1 }}>
                  <span className="tag">
                    <Icon name="sparkle" size={14} /> INSTRUCTOR WORKSPACE
                  </span>
                  <h1>Welcome back, {fullName} 👋</h1>
                  <p>
                    Track student enrollments across your courses, publish
                    structured lessons and quizzes, and manage your public
                    instructor profile.
                  </p>
                </div>
                <div className="idb-hero-actions">
                  <button
                    type="button"
                    className="idb-btn light"
                    onClick={() => goTab("create")}
                  >
                    <Icon name="plus" size={16} /> New Course
                  </button>
                  {userId && (
                    <Link
                      to={`/instructors/${userId}`}
                      className="idb-btn outline"
                    >
                      Public Profile <Icon name="external" size={14} />
                    </Link>
                  )}
                </div>
              </div>

              <div className="idb-stats idb-stagger">
                {stat("book", "", "Published Courses", courses.length)}
                {stat(
                  "users",
                  "green",
                  "Total Enrolled Students",
                  totalStudents,
                )}
                {stat("award", "amber", "Average Pass Mark", `${avgPassMark}%`)}
              </div>

              <div className="idb-overview-grid">
                <div className="idb-card">
                  <div
                    className="idb-row"
                    style={{ padding: 0, marginBottom: 4 }}
                  >
                    <h2 className="idb-card-title" style={{ margin: 0 }}>
                      Getting started
                    </h2>
                    <span className="idb-pill">
                      {setupDone} of 2 tracked steps done
                    </span>
                  </div>
                  <p className="idb-card-desc" style={{ marginTop: 6 }}>
                    Complete these steps to launch your courses on MeDemy.
                  </p>
                  <div
                    className="idb-progress-track"
                    style={{ marginBottom: 20 }}
                  >
                    <div
                      className="idb-progress-fill"
                      style={{ width: `${setupPct}%` }}
                    />
                  </div>

                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: 12,
                    }}
                  >
                    <div className="idb-step">
                      <div className="idb-step-dot">1</div>
                      <div className="idb-step-body">
                        <div className="idb-step-title">
                          Complete your instructor profile
                        </div>
                        <div className="idb-step-desc">
                          Add your official title and profile picture so
                          students recognize you.
                        </div>
                      </div>
                      <Link
                        to="/instructor-onboarding"
                        className="idb-btn secondary sm"
                      >
                        Edit Profile
                      </Link>
                    </div>

                    <div
                      className={`idb-step ${courses.length > 0 ? "done" : ""}`}
                    >
                      <div className="idb-step-dot">
                        {courses.length > 0 ? (
                          <Icon name="check" size={15} stroke={3} />
                        ) : (
                          2
                        )}
                      </div>
                      <div className="idb-step-body">
                        <div className="idb-step-title">
                          Publish your first complete course
                        </div>
                        <div className="idb-step-desc">
                          Upload a cover image, structure sections, and set up
                          quizzes.
                        </div>
                      </div>
                      <button
                        type="button"
                        className="idb-btn primary sm"
                        onClick={() => goTab("create")}
                      >
                        {courses.length > 0
                          ? "Create Another"
                          : "Start Building"}
                      </button>
                    </div>

                    <div
                      className={`idb-step ${totalStudents > 0 ? "done" : ""}`}
                    >
                      <div className="idb-step-dot">
                        {totalStudents > 0 ? (
                          <Icon name="check" size={15} stroke={3} />
                        ) : (
                          3
                        )}
                      </div>
                      <div className="idb-step-body">
                        <div className="idb-step-title">
                          Monitor student enrollments
                        </div>
                        <div className="idb-step-desc">
                          Check how many students have enrolled in each of your
                          courses.
                        </div>
                      </div>
                      <button
                        type="button"
                        className="idb-btn secondary sm"
                        onClick={() => goTab("enrollments")}
                      >
                        View Enrollments
                      </button>
                    </div>
                  </div>
                </div>

                <div
                  style={{ display: "flex", flexDirection: "column", gap: 20 }}
                >
                  <div
                    className="idb-card"
                    style={{ display: "flex", alignItems: "center", gap: 20 }}
                  >
                    <div className="idb-ring">
                      <svg width="120" height="120" viewBox="0 0 120 120">
                        <defs>
                          <linearGradient
                            id="idb-grad"
                            x1="0"
                            y1="0"
                            x2="1"
                            y2="1"
                          >
                            <stop offset="0%" stopColor="#6366f1" />
                            <stop offset="100%" stopColor="#8b5cf6" />
                          </linearGradient>
                        </defs>
                        <circle
                          className="idb-ring-bg"
                          cx="60"
                          cy="60"
                          r="50"
                          fill="none"
                          strokeWidth="10"
                        />
                        <circle
                          className="idb-ring-fg"
                          cx="60"
                          cy="60"
                          r="50"
                          fill="none"
                          strokeWidth="10"
                          strokeDasharray={circumference}
                          strokeDashoffset={
                            circumference * (1 - setupPct / 100)
                          }
                        />
                      </svg>
                      <div className="idb-ring-text">
                        {setupPct}%<small>setup</small>
                      </div>
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, marginBottom: 4 }}>
                        Studio progress
                      </div>
                      <div
                        style={{
                          fontSize: 13,
                          color: "var(--muted)",
                          lineHeight: 1.55,
                        }}
                      >
                        Publish a course and get your first student to reach
                        100%.
                      </div>
                    </div>
                  </div>

                  <div className="idb-card">
                    <div
                      className="idb-row"
                      style={{ padding: 0, marginBottom: 10 }}
                    >
                      <h2
                        className="idb-card-title"
                        style={{ margin: 0, fontSize: 15 }}
                      >
                        Recent courses
                      </h2>
                      {courses.length > 0 && (
                        <button
                          type="button"
                          className="idb-btn ghost sm"
                          onClick={() => goTab("courses")}
                        >
                          View all
                        </button>
                      )}
                    </div>
                    {loading ? (
                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          gap: 10,
                        }}
                      >
                        <div className="idb-skel" style={{ height: 44 }} />
                        <div className="idb-skel" style={{ height: 44 }} />
                      </div>
                    ) : courses.length === 0 ? (
                      <div style={{ fontSize: 13, color: "var(--muted)" }}>
                        Nothing published yet.
                      </div>
                    ) : (
                      <div className="idb-recent">
                        {courses.slice(0, 3).map((c) => (
                          <div className="idb-recent-row" key={c.id}>
                            <div
                              className="idb-thumb"
                              style={
                                c.image_url
                                  ? { backgroundImage: `url(${c.image_url})` }
                                  : undefined
                              }
                            />
                            <div style={{ minWidth: 0, flex: 1 }}>
                              <div
                                style={{
                                  fontWeight: 600,
                                  fontSize: 14,
                                  whiteSpace: "nowrap",
                                  overflow: "hidden",
                                  textOverflow: "ellipsis",
                                }}
                              >
                                {c.title}
                              </div>
                              <div
                                style={{ fontSize: 12, color: "var(--muted)" }}
                              >
                                {c.enrolled_count || 0} enrolled
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ---------------- MY COURSES ---------------- */}
          {activeTab === "courses" && (
            <div key="courses" className="idb-page">
              <div className="idb-head">
                <div>
                  <h1 className="idb-h1">My Courses</h1>
                  <p className="idb-sub">
                    All courses you have published on MeDemy.
                  </p>
                </div>
                <button
                  type="button"
                  className="idb-btn primary"
                  onClick={() => goTab("create")}
                >
                  <Icon name="plus" size={16} /> Create New Course
                </button>
              </div>

              {courses.length > 0 && (
                <div className="idb-toolbar">
                  <div className="idb-search">
                    <Icon name="search" size={16} />
                    <input
                      className="idb-input"
                      placeholder="Search your courses..."
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                    />
                  </div>
                </div>
              )}

              {loading ? (
                <div className="idb-grid">
                  {[0, 1, 2].map((i) => (
                    <div
                      key={i}
                      className="idb-card"
                      style={{ padding: 0, overflow: "hidden" }}
                    >
                      <div
                        className="idb-skel"
                        style={{ height: 160, borderRadius: 0 }}
                      />
                      <div
                        style={{
                          padding: 20,
                          display: "flex",
                          flexDirection: "column",
                          gap: 10,
                        }}
                      >
                        <div
                          className="idb-skel"
                          style={{ height: 18, width: "70%" }}
                        />
                        <div className="idb-skel" style={{ height: 12 }} />
                        <div
                          className="idb-skel"
                          style={{ height: 12, width: "85%" }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              ) : courses.length === 0 ? (
                <div className="idb-card idb-empty">
                  <div className="idb-empty-icon">
                    <Icon name="book" size={28} />
                  </div>
                  <h3>No courses yet</h3>
                  <p>
                    You haven&apos;t published any courses yet. Build your first
                    one in minutes.
                  </p>
                  <button
                    type="button"
                    className="idb-btn primary"
                    onClick={() => goTab("create")}
                  >
                    Create Your First Course
                  </button>
                </div>
              ) : filteredCourses.length === 0 ? (
                <div className="idb-card idb-empty">
                  <div className="idb-empty-icon">
                    <Icon name="search" size={28} />
                  </div>
                  <h3>No matches</h3>
                  <p>No courses match &ldquo;{search}&rdquo;.</p>
                </div>
              ) : (
                <div className="idb-grid idb-stagger">
                  {filteredCourses.map((course) => (
                    <div key={course.id} className="idb-card idb-course">
                      <div className="idb-course-cover">
                        <div
                          style={
                            course.image_url
                              ? {
                                  backgroundImage: `url(${course.image_url})`,
                                  backgroundSize: "cover",
                                  backgroundPosition: "center",
                                }
                              : undefined
                          }
                        />
                        <span className="idb-pill">
                          Pass {course.pass_mark ?? 50}%
                        </span>
                      </div>
                      <div className="idb-course-body">
                        <h3>{course.title}</h3>
                        <p className="idb-clamp">{course.description}</p>
                        <div className="idb-course-foot">
                          <span>{course.sections_count || 0} Sections</span>
                          <span style={{ color: "var(--brand)" }}>
                            {course.enrolled_count || 0} Enrolled
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ---------------- ENROLLMENTS ---------------- */}
          {activeTab === "enrollments" && (
            <div key="enrollments" className="idb-page">
              <div className="idb-head">
                <div>
                  <h1 className="idb-h1">Enrolled Students</h1>
                  <p className="idb-sub">
                    Number of students enrolled in each of your published
                    courses.
                  </p>
                </div>
                <span className="idb-pill green">{totalStudents} total</span>
              </div>

              <div
                className="idb-card"
                style={{ padding: 0, overflow: "hidden" }}
              >
                {loading ? (
                  <div
                    style={{
                      padding: 24,
                      display: "flex",
                      flexDirection: "column",
                      gap: 12,
                    }}
                  >
                    <div className="idb-skel" style={{ height: 18 }} />
                    <div className="idb-skel" style={{ height: 18 }} />
                    <div className="idb-skel" style={{ height: 18 }} />
                  </div>
                ) : courses.length === 0 ? (
                  <div className="idb-empty">
                    <div className="idb-empty-icon">
                      <Icon name="users" size={28} />
                    </div>
                    <h3>No enrollments to show</h3>
                    <p>Create a course to start tracking enrollments.</p>
                    <button
                      type="button"
                      className="idb-btn primary"
                      onClick={() => goTab("create")}
                    >
                      Create a Course
                    </button>
                  </div>
                ) : (
                  <div className="idb-table-wrap">
                    <table className="idb-table">
                      <thead>
                        <tr>
                          <th>Course</th>
                          <th>Sections</th>
                          <th>Pass Mark</th>
                          <th style={{ textAlign: "right" }}>
                            Enrolled Students
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {courses.map((course, i) => (
                          <tr
                            key={course.id}
                            style={{ animationDelay: `${i * 40}ms` }}
                          >
                            <td className="strong">{course.title}</td>
                            <td>{course.sections_count || 0}</td>
                            <td>{course.pass_mark ?? 50}%</td>
                            <td style={{ textAlign: "right" }}>
                              <span className="idb-pill">
                                {course.enrolled_count || 0}{" "}
                                {course.enrolled_count === 1
                                  ? "Student"
                                  : "Students"}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ---------------- CREATE COURSE ---------------- */}
          {activeTab === "create" && (
            <form
              key="create"
              onSubmit={handleCreateCourse}
              className="idb-page"
            >
              <div className="idb-head" style={{ marginBottom: 20 }}>
                <div>
                  <h1 className="idb-h1">Create a New Course</h1>
                  <p className="idb-sub">
                    Add your course details, cover image, sections, quizzes, and
                    marking scheme.
                  </p>
                </div>
              </div>

              {/* Stepper */}
              <div className="idb-stepper">
                {BUILDER_STEPS.map((label, i) => (
                  <div key={label} style={{ display: "contents" }}>
                    <button
                      type="button"
                      className={`idb-stepper-item ${builderStep === i ? "active" : ""} ${builderStep > i ? "done" : ""}`}
                      onClick={() => {
                        if (i <= builderStep) setBuilderStep(i);
                        else if (title.trim() && description.trim())
                          setBuilderStep(i);
                        else
                          setError(
                            "Please fill in the course title and description.",
                          );
                      }}
                    >
                      <span className="idb-stepper-num">
                        {builderStep > i ? (
                          <Icon name="check" size={14} stroke={3} />
                        ) : (
                          i + 1
                        )}
                      </span>
                      {label}
                    </button>
                    {i < BUILDER_STEPS.length - 1 && (
                      <div
                        className={`idb-stepper-line ${builderStep > i ? "filled" : ""}`}
                      />
                    )}
                  </div>
                ))}
              </div>

              {error && (
                <div className="idb-alert" style={{ marginBottom: 18 }}>
                  <Icon name="alert" size={18} /> {error}
                </div>
              )}

              <div className="idb-builder">
                {/* Left: step content */}
                <div
                  className="idb-stack"
                  key={builderStep}
                  style={{ animation: "idb-fade-up .45s var(--ease) both" }}
                >
                  {/* STEP 1 */}
                  {builderStep === 0 && (
                    <div className="idb-card">
                      <h2 className="idb-card-title">Course details</h2>
                      <p className="idb-card-desc">
                        Tell students what your course is about.
                      </p>

                      <div className="idb-stack" style={{ gap: 18 }}>
                        <div className="idb-field">
                          <label className="idb-label">Course title</label>
                          <input
                            type="text"
                            className="idb-input"
                            placeholder="e.g., Full-Stack FastAPI & React"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                          />
                        </div>

                        <div className="idb-field">
                          <label className="idb-label">
                            Description &amp; learning outcomes
                          </label>
                          <textarea
                            className="idb-textarea"
                            placeholder="What will students learn and be able to do after this course?"
                            rows={4}
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                          />
                        </div>

                        <div className="idb-field">
                          <label className="idb-label">
                            Cover image{" "}
                            <span className="idb-hint">
                              (optional · auto-cropped to 16:9)
                            </span>
                          </label>
                          {coverImage ? (
                            <div className="idb-cover-preview">
                              <img src={coverImage} alt="Cover preview" />
                              <button
                                type="button"
                                className="idb-cover-remove"
                                onClick={() => setCoverImage("")}
                                aria-label="Remove image"
                              >
                                <Icon name="x" size={14} />
                              </button>
                            </div>
                          ) : (
                            <label className="idb-drop">
                              <input
                                type="file"
                                accept="image/*"
                                onChange={handleImageSelect}
                              />
                              <div className="idb-drop-icon">
                                <Icon name="image" size={20} />
                              </div>
                              <strong>Click to upload a cover image</strong>
                              <span>PNG, JPG or WebP</span>
                            </label>
                          )}
                        </div>

                        <div className="idb-field" style={{ maxWidth: 220 }}>
                          <label className="idb-label">Pass mark (%)</label>
                          <input
                            type="number"
                            min="0"
                            max="100"
                            className="idb-input"
                            value={passMark}
                            onChange={(e) => setPassMark(e.target.value)}
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* STEP 2 */}
                  {builderStep === 1 && (
                    <div className="idb-card">
                      <div
                        className="idb-row"
                        style={{ padding: 0, marginBottom: 18 }}
                      >
                        <div>
                          <h2 className="idb-card-title">
                            Sections &amp; section quizzes
                          </h2>
                          <p className="idb-card-desc" style={{ margin: 0 }}>
                            Break your course into lessons and test
                            understanding with short quizzes.
                          </p>
                        </div>
                        <button
                          type="button"
                          className="idb-btn secondary"
                          onClick={addSection}
                        >
                          <Icon name="plus" size={16} /> Add Section
                        </button>
                      </div>

                      {sections.map((section, sIdx) => (
                        <div className="idb-section" key={sIdx}>
                          <div className="idb-section-head">
                            <span className="idb-section-num">
                              <i>{sIdx + 1}</i> Section {sIdx + 1}
                            </span>
                            {sections.length > 1 && (
                              <button
                                type="button"
                                className="idb-btn danger-ghost"
                                onClick={() => removeSection(sIdx)}
                              >
                                <Icon name="trash" size={14} /> Remove
                              </button>
                            )}
                          </div>

                          <div className="idb-stack" style={{ gap: 12 }}>
                            <input
                              type="text"
                              className="idb-input"
                              placeholder="Section title"
                              value={section.title}
                              onChange={(e) =>
                                updateSectionField(
                                  sIdx,
                                  "title",
                                  e.target.value,
                                )
                              }
                            />
                            <textarea
                              className="idb-textarea"
                              placeholder="Lesson content / notes..."
                              rows={4}
                              value={section.content}
                              onChange={(e) =>
                                updateSectionField(
                                  sIdx,
                                  "content",
                                  e.target.value,
                                )
                              }
                            />
                          </div>

                          <div className="idb-quiz-box">
                            <div className="idb-quiz-head">
                              <span
                                style={{
                                  fontSize: 13,
                                  fontWeight: 700,
                                  color: "#475569",
                                }}
                              >
                                Section quiz · {section.quiz.length}{" "}
                                {section.quiz.length === 1
                                  ? "question"
                                  : "questions"}
                              </span>
                              <button
                                type="button"
                                className="idb-btn secondary sm"
                                onClick={() => addSectionQuestion(sIdx)}
                              >
                                <Icon name="plus" size={14} /> Add Question
                              </button>
                            </div>

                            {section.quiz.map((q, qIdx) =>
                              renderQuestion({
                                q,
                                qIdx,
                                label: "Question",
                                placeholder: "Question text...",
                                onRemove: () =>
                                  removeSectionQuestion(sIdx, qIdx),
                                onText: (v) =>
                                  updateSectionQuestion(
                                    sIdx,
                                    qIdx,
                                    "question_text",
                                    v,
                                  ),
                                onOption: (oIdx, v) =>
                                  updateSectionOption(sIdx, qIdx, oIdx, v),
                                onCorrect: (oIdx) =>
                                  updateSectionQuestion(
                                    sIdx,
                                    qIdx,
                                    "correct_answer",
                                    oIdx,
                                  ),
                                onMarks: (v) =>
                                  updateSectionQuestion(sIdx, qIdx, "marks", v),
                              }),
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* STEP 3 */}
                  {builderStep === 2 && (
                    <>
                      <div className="idb-card">
                        <div
                          className="idb-row"
                          style={{ padding: 0, marginBottom: 18 }}
                        >
                          <div>
                            <h2 className="idb-card-title">
                              Final course quiz
                            </h2>
                            <p className="idb-card-desc" style={{ margin: 0 }}>
                              Optional exam students take after completing all
                              sections.
                            </p>
                          </div>
                          <button
                            type="button"
                            className="idb-btn secondary"
                            onClick={addCourseQuestion}
                          >
                            <Icon name="plus" size={16} /> Add Final Question
                          </button>
                        </div>

                        {courseQuiz.length === 0 ? (
                          <div
                            style={{
                              textAlign: "center",
                              padding: "26px 10px",
                              border: "2px dashed var(--border-strong)",
                              borderRadius: 14,
                              color: "var(--muted)",
                              fontSize: 14,
                            }}
                          >
                            No final exam questions yet.
                          </div>
                        ) : (
                          courseQuiz.map((q, qIdx) =>
                            renderQuestion({
                              q,
                              qIdx,
                              label: "Final Question",
                              placeholder: "Final exam question...",
                              onRemove: () => removeCourseQuestion(qIdx),
                              onText: (v) =>
                                updateCourseQuestion(qIdx, "question_text", v),
                              onOption: (oIdx, v) =>
                                updateCourseOption(qIdx, oIdx, v),
                              onCorrect: (oIdx) =>
                                updateCourseQuestion(
                                  qIdx,
                                  "correct_answer",
                                  oIdx,
                                ),
                              onMarks: (v) =>
                                updateCourseQuestion(qIdx, "marks", v),
                            }),
                          )
                        )}
                      </div>

                      <div className="idb-card">
                        <h2 className="idb-card-title">Ready to publish?</h2>
                        <p className="idb-card-desc">
                          A quick check before your course goes live.
                        </p>
                        <div
                          className={`idb-review-item ${title.trim() ? "done" : "warn"}`}
                        >
                          <div className="idb-step-dot">
                            <Icon
                              name={title.trim() ? "check" : "alert"}
                              size={13}
                              stroke={2.6}
                            />
                          </div>
                          <div>
                            <div style={{ fontWeight: 600, fontSize: 14 }}>
                              Title &amp; description
                            </div>
                            <div className="idb-hint-text">
                              {title.trim() || "Missing — go back to step 1"}
                            </div>
                          </div>
                        </div>
                        <div
                          className={`idb-review-item ${sections.some((s) => s.title.trim()) ? "done" : "warn"}`}
                        >
                          <div className="idb-step-dot">
                            <Icon
                              name={
                                sections.some((s) => s.title.trim())
                                  ? "check"
                                  : "alert"
                              }
                              size={13}
                              stroke={2.6}
                            />
                          </div>
                          <div>
                            <div style={{ fontWeight: 600, fontSize: 14 }}>
                              {sections.length} section(s)
                            </div>
                            <div className="idb-hint-text">
                              {sections.some((s) => s.title.trim())
                                ? "Looks good"
                                : "Give your sections titles"}
                            </div>
                          </div>
                        </div>
                        <div
                          className={`idb-review-item ${totalMarks > 0 ? "done" : "warn"}`}
                        >
                          <div className="idb-step-dot">
                            <Icon
                              name={totalMarks > 0 ? "check" : "alert"}
                              size={13}
                              stroke={2.6}
                            />
                          </div>
                          <div>
                            <div style={{ fontWeight: 600, fontSize: 14 }}>
                              Marking scheme
                            </div>
                            <div className="idb-hint-text">
                              {totalMarks > 0
                                ? `${totalMarks} total marks, pass at ${passMark}%`
                                : "No quiz questions added (optional)"}
                            </div>
                          </div>
                        </div>
                      </div>
                    </>
                  )}

                  {/* Footer nav */}
                  <div className="idb-footer-bar">
                    <button
                      type="button"
                      className="idb-btn secondary"
                      onClick={
                        builderStep === 0 ? () => goTab("courses") : goPrevStep
                      }
                    >
                      {builderStep === 0 ? "Cancel" : "Back"}
                    </button>

                    {builderStep < BUILDER_STEPS.length - 1 ? (
                      <button
                        type="button"
                        className="idb-btn primary"
                        onClick={goNextStep}
                      >
                        Continue <Icon name="arrow" size={16} />
                      </button>
                    ) : (
                      <button
                        type="submit"
                        className="idb-btn primary lg"
                        disabled={submitting}
                      >
                        {submitting ? (
                          <>
                            <span className="idb-spinner" /> Publishing
                            Course...
                          </>
                        ) : (
                          <>
                            <Icon name="sparkle" size={16} /> Publish Complete
                            Course
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>

                {/* Right: live marking scheme */}
                <aside className="idb-aside">
                  <div className="idb-card">
                    <h3
                      className="idb-card-title"
                      style={{ fontSize: 15, marginBottom: 12 }}
                    >
                      Marking scheme
                    </h3>
                    <div className="idb-summary-row">
                      <span>Section quizzes ({sectionQuestionCount})</span>
                      <b>{sectionQuizMarks} pts</b>
                    </div>
                    <div className="idb-summary-row">
                      <span>Final exam ({courseQuiz.length})</span>
                      <b>{finalQuizMarks} pts</b>
                    </div>
                    <div className="idb-summary-row">
                      <span>Pass mark</span>
                      <b>{passMark || 0}%</b>
                    </div>
                    <div className="idb-summary-total">
                      <span>Total marks</span>
                      <b>{totalMarks}</b>
                    </div>
                  </div>

                  <div className="idb-card" style={{ padding: 18 }}>
                    <div style={{ display: "flex", gap: 12 }}>
                      <div
                        className="idb-stat-icon"
                        style={{ width: 38, height: 38, borderRadius: 10 }}
                      >
                        <Icon name="sparkle" size={18} />
                      </div>
                      <div
                        style={{
                          fontSize: 13,
                          color: "var(--muted)",
                          lineHeight: 1.55,
                        }}
                      >
                        <b style={{ color: "var(--text)" }}>Tip:</b> Short
                        quizzes after each lesson keep students engaged and
                        improve completion rates.
                      </div>
                    </div>
                  </div>
                </aside>
              </div>
            </form>
          )}

          {/* ---------------- SETTINGS ---------------- */}
          {activeTab === "settings" && (
            <div key="settings" className="idb-page" style={{ maxWidth: 760 }}>
              <div className="idb-head">
                <div>
                  <h1 className="idb-h1">Account Settings</h1>
                  <p className="idb-sub">
                    Manage your instructor identity and session.
                  </p>
                </div>
              </div>

              <div className="idb-card">
                <div className="idb-row">
                  <div
                    style={{ display: "flex", alignItems: "center", gap: 14 }}
                  >
                    <div
                      className="idb-avatar"
                      style={{
                        width: 52,
                        height: 52,
                        borderRadius: 14,
                        fontSize: 20,
                      }}
                    >
                      {fullName.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 16 }}>
                        {fullName}
                      </div>
                      <div
                        style={{
                          fontSize: 13,
                          color: "var(--muted)",
                          textTransform: "capitalize",
                        }}
                      >
                        Role: {role || "instructor"}
                      </div>
                    </div>
                  </div>
                  <Link
                    to="/instructor-onboarding"
                    className="idb-btn secondary"
                  >
                    Update Title &amp; Photo
                  </Link>
                </div>

                <hr className="idb-divider" />

                <div className="idb-row">
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>
                      Sign out
                    </div>
                    <div style={{ fontSize: 13, color: "var(--muted)" }}>
                      Clear your saved login token on this device.
                    </div>
                  </div>
                  <button
                    type="button"
                    className="idb-btn"
                    onClick={handleLogout}
                    style={{
                      background: "var(--danger-50)",
                      color: "var(--danger)",
                      borderColor: "#fecaca",
                    }}
                  >
                    <Icon name="logout" size={16} /> Log Out
                  </button>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      <Footer />
    </div>
  );
}
