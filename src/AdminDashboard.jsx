import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "./Navbar.jsx";
import "./AdminDashboard.css";

const API = "http://127.0.0.1:8000";
const PAGE_SIZE = 10;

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
    .toUpperCase() || "?";
const fmtDate = (iso) => {
  if (!iso) return "—";
  const d = new Date(iso);
  return isNaN(d)
    ? "—"
    : d.toLocaleDateString(undefined, {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
};
const roleLabel = (r) =>
  r === "teacher" || r === "instructor"
    ? "Instructor"
    : r === "admin"
      ? "Admin"
      : "Student";

// FastAPI can send `detail` as a string OR an array of objects
const detailToText = (d, fallback) => {
  if (!d) return fallback;
  if (typeof d === "string") return d;
  if (Array.isArray(d))
    return (
      d
        .map((x) => x?.msg || "")
        .filter(Boolean)
        .join(". ") || fallback
    );
  return fallback;
};

async function api(path, { method = "GET", body } = {}) {
  const token = localStorage.getItem("access_token");
  let res;
  try {
    res = await fetch(`${API}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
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
    /* empty body */
  }
  if (!res.ok) {
    const err = new Error(
      res.status === 403
        ? "You don't have admin access."
        : detailToText(data?.detail, "Something went wrong."),
    );
    err.status = res.status;
    throw err;
  }
  return data;
}

function Avatar({ name, src, size = 36 }) {
  const [bad, setBad] = useState(false);
  useEffect(() => setBad(false), [src]);
  return (
    <span
      className="adm-avatar"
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

function Skeleton({ rows = 5 }) {
  return (
    <div className="adm-skel-wrap" aria-busy="true">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="adm-skel" />
      ))}
    </div>
  );
}

function Confirm({ title, text, confirmLabel, busy, onCancel, onConfirm }) {
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onCancel();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel]);
  return (
    <div className="adm-modal-back" onClick={onCancel}>
      <div
        className="adm-modal"
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
      >
        <h3>{title}</h3>
        <p>{text}</p>
        <div className="adm-modal-actions">
          <button className="adm-btn" onClick={onCancel} disabled={busy}>
            Cancel
          </button>
          <button
            className="adm-btn danger solid"
            onClick={onConfirm}
            disabled={busy}
          >
            {busy ? "Working…" : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------- paged table hook: search + pagination handled by the server ---------- */
function usePaged(path, extra = "") {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [state, setState] = useState({
    loading: true,
    error: "",
    items: [],
    total: 0,
  });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebounced(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    setPage(1);
  }, [extra]);

  useEffect(() => {
    let off = false;
    setState((s) => ({ ...s, loading: true, error: "" }));
    api(
      `${path}?page=${page}&limit=${PAGE_SIZE}&search=${encodeURIComponent(debounced)}${extra}`,
    )
      .then(
        (d) =>
          !off &&
          setState({
            loading: false,
            error: "",
            items: d.items || [],
            total: d.total || 0,
          }),
      )
      .catch(
        (e) =>
          !off &&
          setState({ loading: false, error: e.message, items: [], total: 0 }),
      );
    return () => {
      off = true;
    };
  }, [path, page, debounced, extra, tick]);

  const pages = Math.max(1, Math.ceil(state.total / PAGE_SIZE));
  // if the last item on a page was deleted, step back
  useEffect(() => {
    if (page > pages) setPage(pages);
  }, [page, pages]);
  return {
    ...state,
    page,
    setPage,
    pages,
    search,
    setSearch,
    reload: () => setTick((t) => t + 1),
  };
}

function Toolbar({ search, setSearch, placeholder, children }) {
  return (
    <div className="adm-toolbar">
      <div className="adm-search">
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={placeholder}
          aria-label={placeholder}
        />
      </div>
      {children}
    </div>
  );
}

function Pager({ page, pages, total, setPage }) {
  if (total === 0) return null;
  return (
    <div className="adm-pager">
      <span>
        {total} result{total === 1 ? "" : "s"}
      </span>
      <div>
        <button
          className="adm-btn"
          disabled={page <= 1}
          onClick={() => setPage(page - 1)}
        >
          ← Prev
        </button>
        <span className="adm-page-now">
          Page {page} of {pages}
        </span>
        <button
          className="adm-btn"
          disabled={page >= pages}
          onClick={() => setPage(page + 1)}
        >
          Next →
        </button>
      </div>
    </div>
  );
}

function TableState({ loading, error, empty, onRetry, children }) {
  if (loading) return <Skeleton />;
  if (error)
    return (
      <div className="adm-state">
        <p>{error}</p>
        <button className="adm-btn" onClick={onRetry}>
          Try again
        </button>
      </div>
    );
  if (empty)
    return (
      <div className="adm-state">
        <p>Nothing here yet.</p>
      </div>
    );
  return children;
}

/* ================= Overview ================= */
function Overview() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const load = useCallback(() => {
    setError("");
    api("/admin/stats")
      .then(setData)
      .catch((e) => setError(e.message));
  }, []);
  useEffect(load, [load]);

  if (error)
    return (
      <div className="adm-state">
        <p>{error}</p>
        <button className="adm-btn" onClick={load}>
          Try again
        </button>
      </div>
    );
  if (!data) return <Skeleton rows={4} />;

  const t = data.totals;
  const cards = [
    ["Users", t.users],
    ["Students", t.students],
    ["Instructors", t.instructors],
    ["Courses", t.courses],
    ["Enrollments", t.enrollments],
    ["Admins", t.admins],
  ];
  const rows = [
    ["Today", "today"],
    ["Last 7 days", "week"],
    ["Last 30 days", "month"],
  ];

  return (
    <>
      <div className="adm-cards">
        {cards.map(([label, n]) => (
          <div key={label} className="adm-stat">
            <span>{label}</span>
            <strong>{n}</strong>
          </div>
        ))}
      </div>

      <div className="adm-panel">
        <h3>Unique people who signed in</h3>
        <p className="adm-hint">
          Counted from the moment login tracking was switched on.
        </p>
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Period</th>
                <th>Everyone</th>
                <th>Students</th>
                <th>Instructors</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(([label, key]) => (
                <tr key={key}>
                  <td>{label}</td>
                  <td>
                    <b>{data.logins[key].all}</b>
                  </td>
                  <td>{data.logins[key].students}</td>
                  <td>{data.logins[key].instructors}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="adm-two">
        <div className="adm-panel">
          <h3>Newest users</h3>
          {data.recent_users.length === 0 ? (
            <p className="adm-hint">No users yet.</p>
          ) : (
            <ul className="adm-list">
              {data.recent_users.map((u) => (
                <li key={u.id}>
                  <Avatar name={u.full_name} size={32} />
                  <div>
                    <b>{clean(u.full_name) || u.username}</b>
                    <span>@{u.username}</span>
                  </div>
                  <em className={`adm-badge ${u.role}`}>{roleLabel(u.role)}</em>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="adm-panel">
          <h3>Newest courses</h3>
          {data.recent_courses.length === 0 ? (
            <p className="adm-hint">No courses yet.</p>
          ) : (
            <ul className="adm-list">
              {data.recent_courses.map((c) => (
                <li key={c.id}>
                  <div>
                    <b>{c.title}</b>
                    <span>by {c.instructor_name}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </>
  );
}

/* ================= User edit drawer ================= */
function UserDrawer({ userId, selfId, onClose, onChanged, toast }) {
  const [u, setU] = useState(null);
  const [form, setForm] = useState({});
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirm, setConfirm] = useState(null); // "delete" | "toggle"
  const [busy, setBusy] = useState(false);
  const [removing, setRemoving] = useState(null);

  const load = useCallback(() => {
    api(`/admin/users/${userId}`)
      .then((d) => {
        setU(d);
        setForm({
          full_name: d.full_name || "",
          username: d.username || "",
          email: d.email || "",
          official_title: d.official_title || "",
          bio: d.bio || "",
          role: d.role === "teacher" ? "instructor" : d.role,
        });
      })
      .catch((e) => setError(e.message));
  }, [userId]);
  useEffect(load, [load]);

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && !confirm && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, confirm]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const isSelf = String(userId) === String(selfId);

  const save = async (e) => {
    e.preventDefault();
    setError("");
    if (!form.full_name.trim() || !form.username.trim())
      return setError("Name and username can't be empty.");
    if (!/^\S+@\S+\.\S+$/.test(form.email))
      return setError("Enter a valid email address.");
    setSaving(true);
    try {
      const payload = { ...form };
      if (u.role === "teacher" && form.role === "instructor")
        payload.role = "teacher"; // keep as-is if unchanged
      const d = await api(`/admin/users/${userId}`, {
        method: "PUT",
        body: payload,
      });
      toast("Profile saved");
      onChanged();
      setU((x) => ({ ...x, ...d }));
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async () => {
    setBusy(true);
    try {
      await api(`/admin/users/${userId}`, {
        method: "PUT",
        body: { is_active: !u.is_active },
      });
      toast(u.is_active ? "User deactivated" : "User reactivated");
      setConfirm(null);
      onChanged();
      load();
    } catch (err) {
      setConfirm(null);
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const clearPicture = async () => {
    try {
      await api(`/admin/users/${userId}`, {
        method: "PUT",
        body: { clear_picture: true },
      });
      toast("Photo removed");
      onChanged();
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const del = async () => {
    setBusy(true);
    try {
      await api(`/admin/users/${userId}`, { method: "DELETE" });
      toast("User deleted");
      onChanged();
      onClose();
    } catch (err) {
      setConfirm(null);
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const removeEnrollment = async (id) => {
    setRemoving(id);
    try {
      await api(`/admin/enrollments/${id}`, { method: "DELETE" });
      toast("Enrollment removed");
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setRemoving(null);
    }
  };

  return (
    <div className="adm-drawer-back" onClick={onClose}>
      <aside
        className="adm-drawer"
        role="dialog"
        aria-modal="true"
        aria-label="Edit user"
        onClick={(e) => e.stopPropagation()}
      >
        <header>
          <h3>User details</h3>
          <button className="adm-icon-btn" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </header>

        {!u && !error && <Skeleton rows={6} />}
        {!u && error && (
          <div className="adm-state">
            <p>{error}</p>
          </div>
        )}

        {u && (
          <div className="adm-drawer-body">
            <div className="adm-drawer-id">
              <Avatar name={u.full_name} src={u.profile_picture} size={64} />
              <div>
                <b>{clean(u.full_name) || u.username}</b>
                <span>
                  <em className={`adm-badge ${u.role}`}>{roleLabel(u.role)}</em>{" "}
                  <em className={`adm-badge ${u.is_active ? "ok" : "off"}`}>
                    {u.is_active ? "Active" : "Deactivated"}
                  </em>
                </span>
                <small>
                  Joined {fmtDate(u.created_at)} · Last login{" "}
                  {fmtDate(u.last_login)}
                </small>
              </div>
            </div>
            {u.profile_picture && (
              <button type="button" className="adm-link" onClick={clearPicture}>
                Remove profile photo
              </button>
            )}

            {error && (
              <div className="adm-alert" role="alert">
                {error}
              </div>
            )}

            <form onSubmit={save} className="adm-form" noValidate>
              <label>
                Full name
                <input value={form.full_name} onChange={set("full_name")} />
              </label>
              <label>
                Username
                <input value={form.username} onChange={set("username")} />
              </label>
              <label>
                Email
                <input
                  type="email"
                  value={form.email}
                  onChange={set("email")}
                />
              </label>
              <label>
                Official title
                <input
                  value={form.official_title}
                  onChange={set("official_title")}
                  placeholder="e.g. Senior Data Scientist"
                />
              </label>
              <label>
                Bio
                <textarea rows={3} value={form.bio} onChange={set("bio")} />
              </label>
              <label>
                Role
                <select
                  value={form.role}
                  onChange={set("role")}
                  disabled={isSelf}
                >
                  <option value="student">Student</option>
                  <option value="instructor">Instructor</option>
                  <option value="admin">Admin</option>
                </select>
                {isSelf && <small>You can't change your own role.</small>}
              </label>
              <button className="adm-btn primary" disabled={saving}>
                {saving ? "Saving…" : "Save changes"}
              </button>
            </form>

            {u.enrollments?.length > 0 && (
              <div className="adm-sub">
                <h4>Enrolled in</h4>
                <ul className="adm-list">
                  {u.enrollments.map((e) => (
                    <li key={e.enrollment_id}>
                      <div>
                        <b>{e.title}</b>
                      </div>
                      <button
                        className="adm-btn danger sm"
                        disabled={removing === e.enrollment_id}
                        onClick={() => removeEnrollment(e.enrollment_id)}
                      >
                        {removing === e.enrollment_id ? "…" : "Remove"}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {u.courses?.length > 0 && (
              <div className="adm-sub">
                <h4>Courses created</h4>
                <ul className="adm-list">
                  {u.courses.map((c) => (
                    <li key={c.id}>
                      <div>
                        <b>{c.title}</b>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {!isSelf && (
              <div className="adm-danger-zone">
                <h4>Danger zone</h4>
                <div>
                  <button
                    className="adm-btn"
                    onClick={() => setConfirm("toggle")}
                  >
                    {u.is_active ? "Deactivate account" : "Reactivate account"}
                  </button>
                  <button
                    className="adm-btn danger"
                    onClick={() => setConfirm("delete")}
                  >
                    Delete permanently
                  </button>
                </div>
                <p className="adm-hint">
                  Deactivating blocks login but keeps all data. Deleting can't
                  be undone.
                </p>
              </div>
            )}
          </div>
        )}
      </aside>

      {confirm === "toggle" && u && (
        <Confirm
          title={
            u.is_active ? "Deactivate this user?" : "Reactivate this user?"
          }
          text={
            u.is_active
              ? `${clean(u.full_name) || u.username} won't be able to log in until you reactivate them.`
              : "They will be able to log in again."
          }
          confirmLabel={u.is_active ? "Deactivate" : "Reactivate"}
          busy={busy}
          onCancel={() => setConfirm(null)}
          onConfirm={toggleActive}
        />
      )}
      {confirm === "delete" && u && (
        <Confirm
          title="Delete this user permanently?"
          text={`${clean(u.full_name) || u.username} and their enrollments will be removed. This can't be undone.`}
          confirmLabel="Delete"
          busy={busy}
          onCancel={() => setConfirm(null)}
          onConfirm={del}
        />
      )}
    </div>
  );
}

/* ================= Users ================= */
function Users({ selfId, toast, openUser: initialOpen, clearOpen }) {
  const [role, setRole] = useState("");
  const t = usePaged("/admin/users", role ? `&role=${role}` : "");
  const [openId, setOpenId] = useState(initialOpen || null);
  useEffect(() => {
    if (initialOpen) {
      setOpenId(initialOpen);
      clearOpen?.();
    }
  }, [initialOpen, clearOpen]);

  return (
    <div className="adm-panel">
      <Toolbar
        search={t.search}
        setSearch={t.setSearch}
        placeholder="Search name, username or email"
      >
        <select
          className="adm-select"
          value={role}
          onChange={(e) => setRole(e.target.value)}
          aria-label="Filter by role"
        >
          <option value="">All roles</option>
          <option value="student">Students</option>
          <option value="instructor">Instructors</option>
          <option value="admin">Admins</option>
        </select>
      </Toolbar>
      <TableState
        loading={t.loading}
        error={t.error}
        empty={t.items.length === 0}
        onRetry={t.reload}
      >
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Role</th>
                <th>Status</th>
                <th>Last login</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {t.items.map((u) => (
                <tr key={u.id}>
                  <td>
                    <div className="adm-who">
                      <Avatar name={u.full_name} src={u.profile_picture} />
                      <div>
                        <b>{clean(u.full_name) || u.username}</b>
                        <span>{u.email}</span>
                      </div>
                    </div>
                  </td>
                  <td>
                    <em className={`adm-badge ${u.role}`}>
                      {roleLabel(u.role)}
                    </em>
                  </td>
                  <td>
                    <em className={`adm-badge ${u.is_active ? "ok" : "off"}`}>
                      {u.is_active ? "Active" : "Deactivated"}
                    </em>
                  </td>
                  <td>{fmtDate(u.last_login)}</td>
                  <td className="adm-right">
                    <button
                      className="adm-btn sm"
                      onClick={() => setOpenId(u.id)}
                    >
                      Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pager
          page={t.page}
          pages={t.pages}
          total={t.total}
          setPage={t.setPage}
        />
      </TableState>
      {openId && (
        <UserDrawer
          userId={openId}
          selfId={selfId}
          onClose={() => setOpenId(null)}
          onChanged={t.reload}
          toast={toast}
        />
      )}
    </div>
  );
}

/* ================= Courses ================= */
function Courses({ toast }) {
  const t = usePaged("/admin/courses");
  const [target, setTarget] = useState(null);
  const [busy, setBusy] = useState(false);

  const del = async () => {
    setBusy(true);
    try {
      await api(`/admin/courses/${target.id}`, { method: "DELETE" });
      toast("Course deleted");
      setTarget(null);
      t.reload();
    } catch (e) {
      toast(e.message, true);
      setTarget(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="adm-panel">
      <Toolbar
        search={t.search}
        setSearch={t.setSearch}
        placeholder="Search course or instructor"
      />
      <TableState
        loading={t.loading}
        error={t.error}
        empty={t.items.length === 0}
        onRetry={t.reload}
      >
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Course</th>
                <th>Instructor</th>
                <th>Sections</th>
                <th>Students</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {t.items.map((c) => (
                <tr key={c.id}>
                  <td>
                    <div className="adm-who">
                      <span
                        className="adm-thumb"
                        style={
                          c.image_url
                            ? { backgroundImage: `url(${c.image_url})` }
                            : undefined
                        }
                      />
                      <b>{c.title}</b>
                    </div>
                  </td>
                  <td>{c.instructor_name}</td>
                  <td>{c.sections_count}</td>
                  <td>{c.enrolled_count}</td>
                  <td className="adm-right">
                    <button
                      className="adm-btn danger sm"
                      onClick={() => setTarget(c)}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pager
          page={t.page}
          pages={t.pages}
          total={t.total}
          setPage={t.setPage}
        />
      </TableState>
      {target && (
        <Confirm
          title="Delete this course?"
          text={`"${target.title}" and its ${target.enrolled_count} enrollment(s) will be removed permanently.`}
          confirmLabel="Delete course"
          busy={busy}
          onCancel={() => setTarget(null)}
          onConfirm={del}
        />
      )}
    </div>
  );
}

/* ================= Instructors ================= */
function Instructors({ onOpenUser }) {
  const t = usePaged("/admin/instructors");
  return (
    <div className="adm-panel">
      <Toolbar
        search={t.search}
        setSearch={t.setSearch}
        placeholder="Search name, username or title"
      />
      <TableState
        loading={t.loading}
        error={t.error}
        empty={t.items.length === 0}
        onRetry={t.reload}
      >
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Instructor</th>
                <th>Title</th>
                <th>Courses</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {t.items.map((u) => (
                <tr key={u.id}>
                  <td>
                    <div className="adm-who">
                      <Avatar name={u.full_name} src={u.profile_picture} />
                      <div>
                        <b>{clean(u.full_name) || u.username}</b>
                        <span>@{u.username}</span>
                      </div>
                    </div>
                  </td>
                  <td>
                    {clean(u.official_title) || (
                      <span className="adm-muted">Not set</span>
                    )}
                  </td>
                  <td>{u.courses_count}</td>
                  <td>
                    <em className={`adm-badge ${u.is_active ? "ok" : "off"}`}>
                      {u.is_active ? "Active" : "Deactivated"}
                    </em>
                  </td>
                  <td className="adm-right">
                    <button
                      className="adm-btn sm"
                      onClick={() => onOpenUser(u.id)}
                    >
                      Manage
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pager
          page={t.page}
          pages={t.pages}
          total={t.total}
          setPage={t.setPage}
        />
      </TableState>
    </div>
  );
}

/* ================= Enrollments ================= */
function Enrollments({ toast }) {
  const t = usePaged("/admin/enrollments");
  const [target, setTarget] = useState(null);
  const [busy, setBusy] = useState(false);

  const del = async () => {
    setBusy(true);
    try {
      await api(`/admin/enrollments/${target.id}`, { method: "DELETE" });
      toast("Enrollment removed");
      setTarget(null);
      t.reload();
    } catch (e) {
      toast(e.message, true);
      setTarget(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="adm-panel">
      <Toolbar
        search={t.search}
        setSearch={t.setSearch}
        placeholder="Search by student or course"
      />
      <TableState
        loading={t.loading}
        error={t.error}
        empty={t.items.length === 0}
        onRetry={t.reload}
      >
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Student</th>
                <th>Course</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {t.items.map((e) => (
                <tr key={e.id}>
                  <td>
                    <div className="adm-who">
                      <Avatar name={e.student_name} />
                      <div>
                        <b>{clean(e.student_name) || e.student_username}</b>
                        <span>@{e.student_username}</span>
                      </div>
                    </div>
                  </td>
                  <td>{e.course_title}</td>
                  <td className="adm-right">
                    <button
                      className="adm-btn danger sm"
                      onClick={() => setTarget(e)}
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pager
          page={t.page}
          pages={t.pages}
          total={t.total}
          setPage={t.setPage}
        />
      </TableState>
      {target && (
        <Confirm
          title="Remove this enrollment?"
          text={`${clean(target.student_name) || target.student_username} will no longer be enrolled in "${target.course_title}".`}
          confirmLabel="Remove"
          busy={busy}
          onCancel={() => setTarget(null)}
          onConfirm={del}
        />
      )}
    </div>
  );
}

/* ================= Shell ================= */
const TABS = [
  [
    "overview",
    "Overview",
    "M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z",
  ],
  [
    "users",
    "Users",
    "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8",
  ],
  [
    "courses",
    "Courses",
    "M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5zM4 19.5V22h16",
  ],
  [
    "instructors",
    "Instructors",
    "M12 14l9-5-9-5-9 5 9 5zM5 12v5c3 2.5 11 2.5 14 0v-5",
  ],
  [
    "enrollments",
    "Enrollments",
    "M9 11l3 3L22 4M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11",
  ],
];

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [tab, setTab] = useState("overview");
  const [toastMsg, setToastMsg] = useState(null);
  const [jumpUser, setJumpUser] = useState(null);
  const timer = useRef(null);

  const token = (() => {
    try {
      return localStorage.getItem("access_token");
    } catch {
      return null;
    }
  })();
  const role = (() => {
    try {
      return localStorage.getItem("user_role");
    } catch {
      return null;
    }
  })();
  const selfId = (() => {
    try {
      return localStorage.getItem("user_id");
    } catch {
      return null;
    }
  })();
  const name = (() => {
    try {
      return clean(localStorage.getItem("full_name"));
    } catch {
      return "";
    }
  })();
  const allowed = !!token && role === "admin";

  // convenience redirect only — the server is what really protects the data
  useEffect(() => {
    if (!allowed) navigate(token ? "/" : "/login", { replace: true });
  }, [allowed, token, navigate]);

  const toast = useCallback((msg, isError = false) => {
    setToastMsg({ msg, isError });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToastMsg(null), 3200);
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);

  if (!allowed) return null;

  const openUser = (id) => {
    setJumpUser(id);
    setTab("users");
  };

  return (
    <div className="adm">
      <div className="adm-topbar">
        <Navbar />
      </div>
      <div className="adm-shell">
        <aside className="adm-side">
          <div className="adm-me">
            <Avatar name={name || "Admin"} size={42} />
            <div>
              <b>{name || "Admin"}</b>
              <span>Administrator</span>
            </div>
          </div>
          <nav aria-label="Admin sections">
            {TABS.map(([key, label, path]) => (
              <button
                key={key}
                className={`adm-tab ${tab === key ? "active" : ""}`}
                onClick={() => setTab(key)}
                aria-current={tab === key ? "page" : undefined}
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d={path} />
                </svg>
                {label}
              </button>
            ))}
          </nav>
        </aside>

        <main className="adm-main">
          <h1>{TABS.find((x) => x[0] === tab)[1]}</h1>
          <div key={tab} className="adm-fade">
            {tab === "overview" && <Overview />}
            {tab === "users" && (
              <Users
                selfId={selfId}
                toast={toast}
                openUser={jumpUser}
                clearOpen={() => setJumpUser(null)}
              />
            )}
            {tab === "courses" && <Courses toast={toast} />}
            {tab === "instructors" && <Instructors onOpenUser={openUser} />}
            {tab === "enrollments" && <Enrollments toast={toast} />}
          </div>
        </main>
      </div>

      {toastMsg && (
        <div
          className={`adm-toast ${toastMsg.isError ? "err" : ""}`}
          role="status"
        >
          {toastMsg.msg}
        </div>
      )}
    </div>
  );
}
