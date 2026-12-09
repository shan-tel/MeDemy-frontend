import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Navbar from "./Navbar.jsx";
import "./Certificate.css";

const API = "http://127.0.0.1:8000";
const store = (k) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
const clean = (v) => {
  const t = v == null ? "" : String(v).trim();
  return t && !["undefined", "null", "none", "nan"].includes(t.toLowerCase())
    ? t
    : "";
};

async function get(path) {
  const token = store("access_token");
  const res = await fetch(`${API}${path}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) throw new Error(String(res.status));
  return res.json();
}

export default function Certificate() {
  const { id } = useParams();
  const [state, setState] = useState("loading"); // loading | ok | locked | error
  const [data, setData] = useState(null);

  useEffect(() => {
    let off = false;
    (async () => {
      try {
        if (!store("access_token")) return !off && setState("locked");
        const [course, progress] = await Promise.all([
          get(`/courses/${id}`),
          get(`/courses/${id}/progress`),
        ]);
        let name = clean(store("full_name"));
        try {
          const me = await get(`/users/${store("user_id")}`);
          name = clean(me.full_name) || name;
        } catch {
          /* keep the saved name */
        }
        if (off) return;
        const completed =
          progress.status === "completed" ||
          (progress.passed && progress.enrolled && progress.status == null);
        if (!completed) return setState("locked");
        setData({ course, progress, name: name || "MeDemy Student" });
        setState("ok");
      } catch {
        if (!off) setState("error");
      }
    })();
    return () => {
      off = true;
    };
  }, [id]);

  const dateText = (() => {
    const raw = data?.progress?.completed_at;
    const d = raw ? new Date(raw) : new Date();
    return d.toLocaleDateString(undefined, {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  })();

  return (
    <div className="cert-page">
      <div className="cert-nav">
        <Navbar />
      </div>
      <div className="cert-wrap">
        {state === "loading" && (
          <p className="cert-msg">Loading your certificate…</p>
        )}
        {state === "error" && (
          <p className="cert-msg">
            Could not load the certificate. Please try again.
          </p>
        )}
        {state === "locked" && (
          <div className="cert-msg">
            <h2>Certificate not available yet</h2>
            <p>
              Complete every section and pass the final assessment to earn it.
            </p>
            <Link to={`/courses/${id}`} className="cert-btn">
              Back to the course
            </Link>
          </div>
        )}
        {state === "ok" && (
          <>
            <div className="cert-actions">
              <Link to={`/courses/${id}`} className="cert-btn ghost">
                ← Back to course
              </Link>
              <button className="cert-btn" onClick={() => window.print()}>
                Print or save as PDF
              </button>
            </div>
            <div
              className="cert"
              role="img"
              aria-label={`Certificate of completion for ${data.name}`}
            >
              <div className="cert-inner">
                <div className="cert-brand">MeDemy</div>
                <h1>Certificate of Completion</h1>
                <p className="cert-small">This certifies that</p>
                <div className="cert-name">{data.name}</div>
                <p className="cert-small">
                  has successfully completed the course
                </p>
                <div className="cert-course">{data.course.title}</div>
                <p className="cert-small">
                  with a final score of <b>{data.progress.best_percentage}%</b>
                </p>
                <div className="cert-foot">
                  <div>
                    <b>{dateText}</b>
                    <span>Date of completion</span>
                  </div>
                  <div>
                    <b>
                      {clean(data.course.instructor?.full_name) || "Instructor"}
                    </b>
                    <span>
                      {clean(data.course.instructor?.official_title) ||
                        "Course instructor"}
                    </span>
                  </div>
                </div>
                <div className="cert-id">
                  Certificate ID: MD-{id}-{store("user_id")}
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
