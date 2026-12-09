import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Navbar from "./Navbar.jsx";
import "./StudentDashboard.css";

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
const initials = (n) =>
  clean(n)
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase() || "ME";
const detailToText = (d, fb) =>
  !d
    ? fb
    : typeof d === "string"
      ? d
      : Array.isArray(d)
        ? d
            .map((x) => x?.msg || "")
            .filter(Boolean)
            .join(". ") || fb
        : fb;

async function call(path, { method = "GET", body } = {}) {
  let res;
  try {
    res = await fetch(`${API}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${store("access_token")}`,
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error("Could not connect to the server.");
  }
  let data = null;
  try {
    data = await res.json();
  } catch {
    /* empty */
  }
  if (!res.ok) {
    const e = new Error(detailToText(data?.detail, "Something went wrong."));
    e.status = res.status;
    throw e;
  }
  return data;
}

function Avatar({ name, src, size = 44 }) {
  const [bad, setBad] = useState(false);
  useEffect(() => setBad(false), [src]);
  return (
    <span
      className="sd-avatar"
      style={{ width: size, height: size, fontSize: size * 0.38 }}
    >
      {src && !bad ? (
        <img src={src} alt="" onError={() => setBad(true)} />
      ) : (
        initials(name)
      )}
    </span>
  );
}

// not_started -> in_progress -> ready (all sections done) -> completed (all done AND passed)
const statusOf = (c) => {
  if (["not_started", "in_progress", "ready", "completed"].includes(c.status))
    return c.status;
  const allDone =
    c.sections_count > 0 ? c.completed_count >= c.sections_count : true;
  if (c.passed && allDone) return "completed";
  if (allDone && c.sections_count > 0) return "ready";
  if (c.completed_count > 0 || c.best_percentage > 0) return "in_progress";
  return "not_started";
};
const STATUS_LABEL = {
  not_started: "Not started",
  in_progress: "In progress",
  ready: "Ready for final quiz",
  completed: "Completed",
};
const BUTTON_LABEL = {
  not_started: "Start course",
  in_progress: "Continue",
  ready: "Take the final quiz",
  completed: "Review course",
};

function CourseCard({ c, i }) {
  const [bad, setBad] = useState(false);
  const st = statusOf(c);
  return (
    <article
      className="sd-card"
      style={{ animationDelay: `${Math.min(i, 8) * 50}ms` }}
    >
      <div
        className="sd-thumb"
        style={
          c.image_url && !bad
            ? { backgroundImage: `url(${c.image_url})` }
            : undefined
        }
      >
        {c.image_url && !bad && (
          <img src={c.image_url} alt="" onError={() => setBad(true)} hidden />
        )}
        <span className={`sd-badge ${st}`}>{STATUS_LABEL[st]}</span>
      </div>
      <div className="sd-card-body">
        <h3>{c.title}</h3>
        <p className="sd-by">by {clean(c.instructor_name) || "Instructor"}</p>
        <div
          className="sd-bar"
          role="progressbar"
          aria-valuenow={c.percent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`${c.title} progress`}
        >
          <i style={{ width: `${c.percent}%` }} />
        </div>
        <p className="sd-meta">
          {c.completed_count} of {c.sections_count} sections
          {c.best_percentage ? ` · best score ${c.best_percentage}%` : ""}
        </p>
        <div className="sd-card-actions">
          <Link to={`/courses/${c.id}`} className="sd-btn">
            {BUTTON_LABEL[st]}
          </Link>
          {st === "completed" && (
            <Link to={`/courses/${c.id}/certificate`} className="sd-btn solid">
              Certificate
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}

function Settings({ me, onSaved }) {
  const [form, setForm] = useState({
    full_name: me.name,
    username: me.username,
    email: me.email,
  });
  const [msg, setMsg] = useState({ type: "", text: "" });
  const [saving, setSaving] = useState(false);
  useEffect(
    () =>
      setForm({ full_name: me.name, username: me.username, email: me.email }),
    [me],
  );
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const save = async (e) => {
    e.preventDefault();
    setMsg({ type: "", text: "" });
    if (!form.full_name.trim())
      return setMsg({ type: "err", text: "Please enter your name." });
    if (!form.username.trim())
      return setMsg({ type: "err", text: "Please enter a username." });
    if (!/^\S+@\S+\.\S+$/.test(form.email))
      return setMsg({ type: "err", text: "Enter a valid email address." });
    setSaving(true);
    try {
      const changed = {};
      if (form.full_name.trim() !== me.name)
        changed.full_name = form.full_name.trim();
      if (form.username.trim() !== me.username)
        changed.username = form.username.trim();
      if (form.email.trim() !== me.email) changed.email = form.email.trim();
      if (Object.keys(changed).length === 0)
        return setMsg({ type: "ok", text: "Nothing to change." });
      const d = await call(`/users/${store("user_id")}`, {
        method: "PUT",
        body: changed,
      });
      // trust the server's answer: only report success if it really changed
      const saved = {
        name: d?.full_name ?? form.full_name.trim(),
        username: d?.username ?? form.username.trim(),
        email: d?.email ?? form.email.trim(),
      };
      onSaved(saved);
      setMsg({ type: "ok", text: "Your profile was updated." });
    } catch (err) {
      setMsg({ type: "err", text: err.message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="sd-panel sd-form" onSubmit={save} noValidate>
      <h3>Profile</h3>
      <p className="sd-hint">This is how you appear across MeDemy.</p>
      {msg.text && (
        <div
          className={`sd-msg ${msg.type}`}
          role={msg.type === "err" ? "alert" : "status"}
        >
          {msg.text}
        </div>
      )}
      <label>
        Full name
        <input
          value={form.full_name}
          onChange={set("full_name")}
          autoComplete="name"
        />
      </label>
      <label>
        Username
        <input
          value={form.username}
          onChange={set("username")}
          autoComplete="username"
        />
      </label>
      <label>
        Email
        <input
          type="email"
          value={form.email}
          onChange={set("email")}
          autoComplete="email"
        />
      </label>
      <button className="sd-btn solid" disabled={saving}>
        {saving ? "Saving…" : "Save changes"}
      </button>
    </form>
  );
}

export default function StudentDashboard() {
  const navigate = useNavigate();
  const token = store("access_token");
  const role = store("user_role");
  const allowed = !!token && role === "student";

  const [me, setMe] = useState({
    name: clean(store("full_name")),
    username: "",
    email: "",
    picture: "",
  });
  const [courses, setCourses] = useState([]);
  const [state, setState] = useState("loading");
  const [error, setError] = useState("");
  const [tab, setTab] = useState("courses");
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    if (allowed) return;
    if (!token) navigate("/login", { replace: true });
    else if (role === "admin") navigate("/admin", { replace: true });
    else navigate("/instructor-dashboard", { replace: true });
  }, [allowed, token, role, navigate]);

  const loadCourses = useCallback(async () => {
    setState("loading");
    setError("");
    try {
      const d = await call("/courses/my-progress");
      setCourses(Array.isArray(d) ? d : []);
      setState("ok");
    } catch (e) {
      setError(
        e.status === 404 || e.status === 405
          ? "Progress isn't available on the server yet. Add the backend changes and restart it."
          : e.message,
      );
      setState("error");
    }
  }, []);

  useEffect(() => {
    if (!allowed) return;
    loadCourses();
    call(`/users/${store("user_id")}`)
      .then((u) => {
        const name = clean(u.full_name);
        setMe({
          name: name || me.name,
          username: u.username || "",
          email: u.email || "",
          picture: clean(u.profile_picture),
        });
        if (name) {
          try {
            localStorage.setItem("full_name", name);
          } catch {
            /* ignore */
          }
          window.dispatchEvent(new Event("medemy-profile-updated"));
        }
      })
      .catch(() => {
        /* initials only */
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allowed, loadCourses]);

  const stats = useMemo(
    () => ({
      enrolled: courses.length,
      sections: courses.reduce((n, c) => n + c.completed_count, 0),
      completed: courses.filter((c) => statusOf(c) === "completed").length,
    }),
    [courses],
  );
  const shown = useMemo(
    () =>
      courses.filter((c) => {
        const st = statusOf(c);
        if (filter === "all") return true;
        if (filter === "in_progress")
          return st === "in_progress" || st === "ready";
        return st === filter;
      }),
    [courses, filter],
  );
  const next = useMemo(() => {
    const open = courses.filter((c) =>
      ["in_progress", "ready"].includes(statusOf(c)),
    );
    open.sort((a, b) =>
      String(b.last_activity || "").localeCompare(
        String(a.last_activity || ""),
      ),
    );
    return open[0] || null;
  }, [courses]);

  if (!allowed) return null;

  const onSaved = (s) => {
    setMe((m) => ({ ...m, ...s }));
    try {
      localStorage.setItem("full_name", s.name);
    } catch {
      /* ignore */
    }
    window.dispatchEvent(new Event("medemy-profile-updated"));
  };
  const firstName = (me.name || "there").split(" ")[0];

  return (
    <div className="sd">
      <div className="sd-topbar">
        <Navbar />
      </div>
      <div className="sd-wrap">
        <header className="sd-welcome">
          <Avatar name={me.name} src={me.picture} size={64} />
          <div>
            <h1>Welcome back, {firstName}</h1>
            <p>Pick up where you left off, or find something new to learn.</p>
          </div>
          <Link to="/courses" className="sd-btn solid">
            Browse courses
          </Link>
        </header>

        <div className="sd-stats">
          {[
            ["Courses enrolled", stats.enrolled],
            ["Sections completed", stats.sections],
            ["Courses completed", stats.completed],
          ].map(([l, n]) => (
            <div key={l} className="sd-stat">
              <span>{l}</span>
              <strong>{state === "ok" ? n : "–"}</strong>
            </div>
          ))}
        </div>

        <div className="sd-tabs" role="tablist">
          {[
            ["courses", "My courses"],
            ["settings", "Settings"],
          ].map(([k, l]) => (
            <button
              key={k}
              role="tab"
              aria-selected={tab === k}
              className={tab === k ? "active" : ""}
              onClick={() => setTab(k)}
            >
              {l}
            </button>
          ))}
        </div>

        <div key={tab} className="sd-fade">
          {tab === "settings" && <Settings me={me} onSaved={onSaved} />}

          {tab === "courses" && (
            <>
              {state === "loading" && (
                <div className="sd-grid" aria-busy="true">
                  {[0, 1, 2].map((i) => (
                    <div key={i} className="sd-skel" />
                  ))}
                </div>
              )}
              {state === "error" && (
                <div className="sd-panel sd-state">
                  <p>{error}</p>
                  <button className="sd-btn" onClick={loadCourses}>
                    Try again
                  </button>
                </div>
              )}
              {state === "ok" && courses.length === 0 && (
                <div className="sd-panel sd-state">
                  <h3>You haven't enrolled in any courses yet</h3>
                  <p>Find a course you like and enroll to start learning.</p>
                  <Link to="/courses" className="sd-btn solid">
                    Browse courses
                  </Link>
                </div>
              )}
              {state === "ok" && courses.length > 0 && (
                <>
                  {next && (
                    <div className="sd-continue">
                      <div>
                        <small>Continue learning</small>
                        <b>{next.title}</b>
                        <span>
                          {statusOf(next) === "ready"
                            ? "All sections done. Take the final quiz to finish."
                            : `${next.completed_count} of ${next.sections_count} sections done`}
                        </span>
                      </div>
                      <Link to={`/courses/${next.id}`} className="sd-btn light">
                        {statusOf(next) === "ready"
                          ? "Take the final quiz"
                          : "Resume"}
                      </Link>
                    </div>
                  )}
                  <div
                    className="sd-chips"
                    role="group"
                    aria-label="Filter courses"
                  >
                    {[
                      ["all", "All"],
                      ["in_progress", "In progress"],
                      ["not_started", "Not started"],
                      ["completed", "Completed"],
                    ].map(([k, l]) => (
                      <button
                        key={k}
                        className={filter === k ? "active" : ""}
                        onClick={() => setFilter(k)}
                        aria-pressed={filter === k}
                      >
                        {l}
                      </button>
                    ))}
                  </div>
                  {shown.length === 0 ? (
                    <div className="sd-panel sd-state">
                      <p>No courses match this filter.</p>
                    </div>
                  ) : (
                    <div className="sd-grid">
                      {shown.map((c, i) => (
                        <CourseCard key={c.id} c={c} i={i} />
                      ))}
                    </div>
                  )}
                </>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
