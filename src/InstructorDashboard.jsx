import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { useNavigate, Link } from "react-router-dom";
import Navbar from "./Navbar";
import Footer from "./Footer";
import LessonContent from "./LessonContent.jsx";
import "./InstructorDashboard.css";

const API = "http://127.0.0.1:8000";

/* ------------------------------------------------------------------ */
/* Small helpers                                                       */
/* ------------------------------------------------------------------ */

let uidCounter = 0;
const uid = () =>
  `${Date.now().toString(36)}-${(uidCounter++).toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 6)}`;

// The literal text "undefined" can end up in localStorage when a login saves a missing value
const cleanText = (v) => {
  if (v === null || v === undefined) return "";
  const t = String(v).trim();
  return t && !["undefined", "null", "none", "nan"].includes(t.toLowerCase())
    ? t
    : "";
};

const getInitials = (name) => {
  const parts = cleanText(name).split(/\s+/).filter(Boolean);
  if (!parts.length) return "IN";
  return parts
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();
};

const ls = {
  get(k) {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(k, v);
    } catch {
      /* storage full or blocked: ignore */
    }
  },
  remove(k) {
    try {
      localStorage.removeItem(k);
    } catch {
      /* ignore */
    }
  },
};

// FastAPI sends `detail` as a string, or as a list of objects for validation errors
const detailToText = (detail, fallback) => {
  if (!detail) return fallback;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    const msgs = detail
      .map((d) => (typeof d === "string" ? d : d?.msg))
      .filter(Boolean);
    return msgs.length ? msgs.join(" · ") : fallback;
  }
  return fallback;
};

// A route that doesn't exist on the server yet
const isMissingRoute = (status, detail) =>
  status === 405 || (status === 404 && detail === "Not Found");

const createEmptyQuestion = () => ({
  _id: uid(),
  question_text: "",
  options: ["", "", "", ""],
  correct_answer: 0,
  marks: 5,
});

const createEmptySection = () => ({
  _id: uid(),
  title: "",
  content: "",
  quiz: [],
});

const cloneQuestion = (q) => ({ ...q, _id: uid(), options: [...q.options] });
const cloneSection = (s) => ({
  ...s,
  _id: uid(),
  quiz: s.quiz.map(cloneQuestion),
});

// Make data from the server / a saved draft safe to edit
const normalizeQuestion = (q) => {
  const correct = Number(q?.correct_answer);
  return {
    _id: uid(),
    question_text: q?.question_text ?? "",
    options: Array.from({ length: 4 }, (_, i) => q?.options?.[i] ?? ""),
    correct_answer:
      Number.isInteger(correct) && correct >= 0 && correct <= 3 ? correct : 0,
    marks: Number(q?.marks) || 5,
  };
};
const normalizeSection = (s) => ({
  _id: uid(),
  title: s?.title ?? "",
  content: s?.content ?? "",
  quiz: (s?.quiz ?? []).map(normalizeQuestion),
});

// Exactly the shape the backend already receives (no internal _id)
const cleanQuestion = (q) => ({
  question_text: q.question_text,
  options: q.options,
  correct_answer: q.correct_answer,
  marks: q.marks,
});
const cleanSection = (s) => ({
  title: s.title,
  content: s.content,
  quiz: s.quiz.map(cleanQuestion),
});

const moveItem = (arr, i, dir) => {
  const j = i + dir;
  if (j < 0 || j >= arr.length) return arr;
  const copy = [...arr];
  [copy[i], copy[j]] = [copy[j], copy[i]];
  return copy;
};
const insertAfter = (arr, i, item) => [
  ...arr.slice(0, i + 1),
  item,
  ...arr.slice(i + 1),
];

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

/* ---------- Draft (autosave) ---------- */

const draftKey = (userId) => `idb_draft_${userId || "anon"}`;

const draftHasContent = (d) =>
  Boolean(
    d &&
    (d.title?.trim() ||
      d.description?.trim() ||
      d.coverImage ||
      d.courseQuiz?.length > 0 ||
      d.sections?.some(
        (s) => s.title?.trim() || s.content?.trim() || s.quiz?.length > 0,
      )),
  );

const loadDraft = (userId) => {
  try {
    const raw = localStorage.getItem(draftKey(userId));
    if (!raw) return null;
    const d = JSON.parse(raw);
    return draftHasContent(d) ? d : null;
  } catch {
    return null;
  }
};

const writeDraft = (userId, d) => {
  const key = draftKey(userId);
  try {
    if (!draftHasContent(d)) {
      localStorage.removeItem(key);
      return false;
    }
    try {
      localStorage.setItem(key, JSON.stringify(d));
    } catch {
      // probably the cover image is too big for browser storage: keep the text
      localStorage.setItem(key, JSON.stringify({ ...d, coverImage: "" }));
    }
    return true;
  } catch {
    return false;
  }
};

/* ---------- Validation ---------- */

const validateCourse = ({
  title,
  description,
  passMark,
  sections,
  courseQuiz,
}) => {
  const issues = []; // shown in the summary: { key, msg, step }
  const invalid = new Set(); // every field key to highlight
  const warnings = [];
  const add = (key, msg, step) => {
    invalid.add(key);
    issues.push({ key, msg, step });
  };

  if (!title.trim()) add("title", "Course title is required.", 0);
  if (!description.trim())
    add("description", "Course description is required.", 0);
  const pm = Number(passMark);
  if (
    String(passMark).trim() === "" ||
    Number.isNaN(pm) ||
    pm < 0 ||
    pm > 100
  ) {
    add("passMark", "Pass mark must be a number between 0 and 100.", 0);
  }

  const checkQuestion = (q, prefix, label, step) => {
    const problems = [];
    let firstKey = null;
    const flag = (key, problem) => {
      invalid.add(key);
      firstKey = firstKey || key;
      if (!problems.includes(problem)) problems.push(problem);
    };
    if (!q.question_text.trim()) flag(`${prefix}.text`, "question text");
    q.options.forEach((o, k) => {
      if (!o.trim()) flag(`${prefix}.opt${k}`, `Option ${"ABCD"[k]}`);
    });
    if (!(Number(q.marks) >= 1)) flag(`${prefix}.marks`, "marks (at least 1)");
    if (problems.length) {
      issues.push({
        key: firstKey,
        msg: `${label} needs ${problems.join(", ")}.`,
        step,
      });
    }
  };

  sections.forEach((s, si) => {
    if (!s.title.trim()) warnings.push(`Section ${si + 1} has no title.`);
    s.quiz.forEach((q, qi) =>
      checkQuestion(
        q,
        `s${si}.q${qi}`,
        `Section ${si + 1}, Question ${qi + 1}`,
        1,
      ),
    );
  });
  courseQuiz.forEach((q, qi) =>
    checkQuestion(q, `f${qi}`, `Final Question ${qi + 1}`, 2),
  );

  return { issues, invalid, warnings };
};

/* ------------------------------------------------------------------ */
/* Icons + Avatar                                                      */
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
  chevronDown: "m6 9 6 6 6-6",
  up: "m6 15 6-6 6 6",
  down: "m6 9 6 6 6-6",
  copy: "M9 9h10a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V10a1 1 0 0 1 1-1ZM5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1",
  edit: "M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5Z",
  arrow: "M5 12h14M13 6l6 6-6 6",
  image: "M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M9 9.5h.01",
  camera:
    "M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1ZM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z",
  search: "M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16ZM21 21l-4.3-4.3",
  external:
    "M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5",
  award: "M12 14a6 6 0 1 0 0-12 6 6 0 0 0 0 12ZM8.5 13.5 7 22l5-3 5 3-1.5-8.5",
  alert:
    "M12 8v5M12 17h.01M10.3 3.9 2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z",
  sparkle: "M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z",
  save: "M5 4h11l3 3v13H5V4ZM8 4v5h7V4M8 20v-6h8v6",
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

// Profile photo, or initials when there is no photo (or it fails to load)
function Avatar({ name, src, size = 38, radius = 11 }) {
  const [broken, setBroken] = useState(false);
  useEffect(() => setBroken(false), [src]);
  return (
    <div
      className="idb-avatar"
      style={{
        width: size,
        height: size,
        borderRadius: radius,
        fontSize: Math.round(size * 0.4),
      }}
    >
      {src && !broken ? (
        <img src={src} alt="" onError={() => setBroken(true)} />
      ) : (
        getInitials(name)
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

const BUILDER_STEPS = [
  "Course details",
  "Sections & quizzes",
  "Final exam & publish",
];
const LAST_STEP = BUILDER_STEPS.length - 1;

export default function InstructorDashboard() {
  const navigate = useNavigate();

  const token = ls.get("access_token");
  const role = ls.get("user_role");
  const userId = ls.get("user_id");

  // Navigation
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("overview"); // overview | courses | enrollments | create | settings
  const [builderStep, setBuilderStep] = useState(0);

  // Data
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState(null); // { text, type: "success" | "error" }
  const [search, setSearch] = useState("");

  // Profile (name, title, photo)
  const [profile, setProfile] = useState(() => ({
    full_name: cleanText(ls.get("full_name")),
    official_title: cleanText(ls.get("official_title")),
    profile_picture: cleanText(ls.get("profile_picture")),
  }));
  const [profileReady, setProfileReady] = useState(false);
  const [pfTitle, setPfTitle] = useState(() =>
    cleanText(ls.get("official_title")),
  );
  const [pfFile, setPfFile] = useState(null);
  const [pfPreview, setPfPreview] = useState("");
  const [pfSaving, setPfSaving] = useState(false);
  const [pfError, setPfError] = useState("");
  const pfTitleTouched = useRef(false);

  // Course builder (restored from an autosaved draft when there is one)
  const [draft] = useState(() => loadDraft(userId));
  const [title, setTitle] = useState(draft?.title || "");
  const [description, setDescription] = useState(draft?.description || "");
  const [coverImage, setCoverImage] = useState(draft?.coverImage || "");
  const [passMark, setPassMark] = useState(draft?.passMark ?? 50);
  const [sections, setSections] = useState(() =>
    draft?.sections?.length
      ? draft.sections.map(normalizeSection)
      : [createEmptySection()],
  );
  const [courseQuiz, setCourseQuiz] = useState(() =>
    (draft?.courseQuiz || []).map(normalizeQuestion),
  );
  const [draftRestored, setDraftRestored] = useState(Boolean(draft));
  const [draftSaved, setDraftSaved] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editLoadingId, setEditLoadingId] = useState(null);
  const [showErrors, setShowErrors] = useState(false);

  // Delete dialog + student lists
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [expandedCourse, setExpandedCourse] = useState(null);
  const [studentsByCourse, setStudentsByCourse] = useState({});
  const [previewSec, setPreviewSec] = useState({}); // which section editors are showing the Preview tab
  const cancelDeleteRef = useRef(null);

  const notify = useCallback(
    (text, type = "success") => setToast({ text, type }),
    [],
  );

  /* ---------- Load courses (same endpoint as before) ---------- */
  useEffect(() => {
    if (!token || (role !== "instructor" && role !== "teacher")) {
      navigate("/login");
      return;
    }

    const fetchMyCourses = async () => {
      try {
        const response = await fetch(`${API}/courses/instructor-courses`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (response.status === 401 || response.status === 403) {
          localStorage.clear();
          navigate("/login");
          return;
        }
        if (response.ok) {
          const data = await response.json();
          setCourses(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        console.error("Error fetching courses:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchMyCourses();
  }, [token, role, navigate]);

  /* ---------- Load the instructor's real name / title / photo ---------- */
  const loadProfile = useCallback(async () => {
    if (!token || !userId) {
      setProfileReady(true);
      return null;
    }
    try {
      const res = await fetch(`${API}/users/${userId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error(`profile ${res.status}`);
      const data = await res.json();
      const next = {
        full_name: cleanText(data.full_name),
        official_title: cleanText(data.official_title),
        profile_picture: cleanText(data.profile_picture),
      };

      // The user endpoint doesn't expose title/photo yet: use the public instructors catalog
      if (!("official_title" in data) && !("profile_picture" in data)) {
        try {
          const r2 = await fetch(`${API}/users/instructors`);
          if (r2.ok) {
            const list = await r2.json();
            const me = Array.isArray(list)
              ? list.find((p) => String(p.id) === String(userId))
              : null;
            if (me) {
              const t = cleanText(me.official_title);
              // the catalog fills in "Instructor" when no title has been saved
              next.official_title = t.toLowerCase() === "instructor" ? "" : t;
              next.profile_picture = cleanText(me.profile_picture);
              if (!next.full_name) next.full_name = cleanText(me.full_name);
            }
          }
        } catch {
          /* keep what we have */
        }
      }

      setProfile(next);

      // Remember it for the navbar avatar and for next time
      if (next.full_name) ls.set("full_name", next.full_name);
      else if (!cleanText(ls.get("full_name"))) ls.remove("full_name");
      if (next.official_title) ls.set("official_title", next.official_title);
      else ls.remove("official_title");
      if (/^https?:\/\//.test(next.profile_picture))
        ls.set("profile_picture", next.profile_picture);
      else ls.remove("profile_picture");
      window.dispatchEvent(new Event("medemy-profile-updated"));
      return next;
    } catch (err) {
      console.error("Error loading profile:", err);
      return null;
    } finally {
      setProfileReady(true);
    }
  }, [token, userId]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  // Fill the title box once with the saved title (unless the user already typed)
  useEffect(() => {
    if (profileReady && !pfTitleTouched.current)
      setPfTitle(profile.official_title);
  }, [profileReady, profile.official_title]);

  // Preview URL for a freshly chosen photo
  useEffect(() => {
    if (!pfFile) {
      setPfPreview("");
      return;
    }
    const url = URL.createObjectURL(pfFile);
    setPfPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [pfFile]);

  /* ---------- Toast auto-dismiss ---------- */
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(
      () => setToast(null),
      toast.type === "error" ? 6500 : 4500,
    );
    return () => clearTimeout(t);
  }, [toast]);

  /* ---------- Lock page scroll behind drawers / dialogs ---------- */
  useEffect(() => {
    document.body.style.overflow =
      mobileNavOpen || deleteTarget ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileNavOpen, deleteTarget]);

  /* ---------- Delete dialog: Escape + initial focus ---------- */
  useEffect(() => {
    if (!deleteTarget) return;
    cancelDeleteRef.current?.focus();
    const onKey = (e) =>
      e.key === "Escape" && !deleting && setDeleteTarget(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [deleteTarget, deleting]);

  /* ---------- Autosave the new-course draft ---------- */
  useEffect(() => {
    if (editingId) return undefined; // editing an existing course is not a draft
    const t = setTimeout(() => {
      const saved = writeDraft(userId, {
        title,
        description,
        coverImage,
        passMark,
        sections,
        courseQuiz,
      });
      setDraftSaved(saved);
    }, 500);
    return () => clearTimeout(t);
  }, [
    userId,
    editingId,
    title,
    description,
    coverImage,
    passMark,
    sections,
    courseQuiz,
  ]);

  /* ---------- Warn before leaving the page while editing a course ---------- */
  useEffect(() => {
    if (!editingId || activeTab !== "create") return undefined;
    const onBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [editingId, activeTab]);

  /* ---------- Computed ---------- */
  const displayName = profile.full_name || "Instructor";
  const firstName = displayName.split(" ")[0];
  const photo = profile.profile_picture;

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

  const profileDone = profileReady && Boolean(profile.official_title);
  const setupDone = [profileDone, courses.length > 0, totalStudents > 0].filter(
    Boolean,
  ).length;
  const setupPct = Math.round((setupDone / 3) * 100);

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

  const validation = useMemo(
    () =>
      validateCourse({ title, description, passMark, sections, courseQuiz }),
    [title, description, passMark, sections, courseQuiz],
  );
  const bad = (key) =>
    showErrors && validation.invalid.has(key) ? "idb-invalid" : "";

  /* ---------- Builder state helpers ---------- */
  const applyBuilderState = (d) => {
    setTitle(d?.title || "");
    setDescription(d?.description || "");
    setCoverImage(d?.coverImage || "");
    setPassMark(d?.passMark ?? 50);
    setSections(
      d?.sections?.length
        ? d.sections.map(normalizeSection)
        : [createEmptySection()],
    );
    setCourseQuiz((d?.courseQuiz || []).map(normalizeQuestion));
    setBuilderStep(0);
    setShowErrors(false);
    setError("");
  };

  // Leave edit mode (or start fresh) and bring back the unsaved new-course draft, if any
  const startNew = () => {
    const d = loadDraft(userId);
    setEditingId(null);
    applyBuilderState(d);
    setDraftRestored(Boolean(d));
  };

  const discardDraft = () => {
    ls.remove(draftKey(userId));
    applyBuilderState(null);
    setDraftRestored(false);
    setDraftSaved(false);
  };

  const scrollTop = () => window.scrollTo({ top: 0, behavior: "smooth" });

  const goTab = (id) => {
    if (id === "create" && editingId) startNew();
    setActiveTab(id);
    setError("");
    setToast(null);
    setMobileNavOpen(false);
    scrollTop();
  };

  const cancelBuilder = () => {
    if (editingId) startNew();
    goTab("courses");
  };

  const jumpToIssue = (issue) => {
    setBuilderStep(issue.step);
    setTimeout(() => {
      const el = document.querySelector(`[data-err="${issue.key}"]`);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
        el.focus?.({ preventScroll: true });
      }
    }, 80);
  };

  const goNextStep = () => {
    if (builderStep === 0) {
      const stepIssues = validation.issues.filter((i) => i.step === 0);
      if (stepIssues.length) {
        setShowErrors(true);
        setError("");
        jumpToIssue(stepIssues[0]);
        return;
      }
    }
    setError("");
    setBuilderStep((s) => Math.min(s + 1, LAST_STEP));
    scrollTop();
  };
  const goPrevStep = () => {
    setError("");
    setBuilderStep((s) => Math.max(s - 1, 0));
    scrollTop();
  };

  /* ---------- Cover image ---------- */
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

  /* ---------- Sections ---------- */
  const addSection = () =>
    setSections((prev) => [...prev, createEmptySection()]);
  const removeSection = (sIdx) =>
    setSections((prev) => prev.filter((_, idx) => idx !== sIdx));
  const moveSection = (sIdx, dir) =>
    setSections((prev) => moveItem(prev, sIdx, dir));
  const duplicateSection = (sIdx) =>
    setSections((prev) => insertAfter(prev, sIdx, cloneSection(prev[sIdx])));
  const updateSectionField = (sIdx, field, value) =>
    setSections((prev) =>
      prev.map((s, i) => (i === sIdx ? { ...s, [field]: value } : s)),
    );

  const mapSectionQuiz = (sIdx, fn) =>
    setSections((prev) =>
      prev.map((s, i) => (i === sIdx ? { ...s, quiz: fn(s.quiz) } : s)),
    );
  const addSectionQuestion = (sIdx) =>
    mapSectionQuiz(sIdx, (quiz) => [...quiz, createEmptyQuestion()]);
  const removeSectionQuestion = (sIdx, qIdx) =>
    mapSectionQuiz(sIdx, (quiz) => quiz.filter((_, idx) => idx !== qIdx));
  const moveSectionQuestion = (sIdx, qIdx, dir) =>
    mapSectionQuiz(sIdx, (quiz) => moveItem(quiz, qIdx, dir));
  const duplicateSectionQuestion = (sIdx, qIdx) =>
    mapSectionQuiz(sIdx, (quiz) =>
      insertAfter(quiz, qIdx, cloneQuestion(quiz[qIdx])),
    );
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

  /* ---------- Final quiz ---------- */
  const addCourseQuestion = () =>
    setCourseQuiz((prev) => [...prev, createEmptyQuestion()]);
  const removeCourseQuestion = (qIdx) =>
    setCourseQuiz((prev) => prev.filter((_, idx) => idx !== qIdx));
  const moveCourseQuestion = (qIdx, dir) =>
    setCourseQuiz((prev) => moveItem(prev, qIdx, dir));
  const duplicateCourseQuestion = (qIdx) =>
    setCourseQuiz((prev) => insertAfter(prev, qIdx, cloneQuestion(prev[qIdx])));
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

  /* ---------- Publish / save changes ---------- */
  const handleCreateCourse = async (e) => {
    e.preventDefault();

    // Pressing Enter in an earlier step moves forward instead of publishing
    if (builderStep < LAST_STEP) {
      goNextStep();
      return;
    }

    setError("");
    setToast(null);

    if (validation.issues.length) {
      setShowErrors(true);
      jumpToIssue(validation.issues[0]);
      return;
    }

    const payload = {
      title,
      description,
      image_url: coverImage || null,
      pass_mark: Number(passMark),
      total_marks: totalMarks,
      sections: sections.map(cleanSection),
      course_quiz: courseQuiz.map(cleanQuestion),
    };

    const isEdit = Boolean(editingId);
    setSubmitting(true);
    try {
      const response = await fetch(
        isEdit ? `${API}/courses/${editingId}` : `${API}/courses/full`,
        {
          method: isEdit ? "PUT" : "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(payload),
        },
      );

      const data = await response.json().catch(() => ({}));

      if (response.ok) {
        if (isEdit) {
          setCourses((prev) =>
            prev.map((c) =>
              c.id === editingId
                ? {
                    ...c,
                    title: data.title ?? title,
                    description: data.description ?? description,
                    image_url: data.image_url ?? (coverImage || null),
                    pass_mark: data.pass_mark ?? Number(passMark),
                    total_marks: data.total_marks ?? totalMarks,
                    sections_count: data.sections_count ?? sections.length,
                  }
                : c,
            ),
          );
          startNew(); // back to the new-course draft (if there was one)
          notify("Course updated successfully.");
        } else {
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
          ls.remove(draftKey(userId));
          applyBuilderState(null);
          setDraftRestored(false);
          setDraftSaved(false);
          notify("Course published successfully.");
        }
        setActiveTab("courses");
        scrollTop();
      } else if (isMissingRoute(response.status, data.detail)) {
        setError(
          "Saving changes isn't available on the server yet. Add the new course routes first.",
        );
      } else {
        setError(
          detailToText(
            data.detail,
            isEdit ? "Failed to save changes." : "Failed to publish course.",
          ),
        );
      }
    } catch (err) {
      console.error("Error saving course:", err);
      setError("Could not connect to the server.");
    } finally {
      setSubmitting(false);
    }
  };

  /* ---------- Edit an existing course ---------- */
  const openEdit = async (course) => {
    setError("");
    setToast(null);
    setEditLoadingId(course.id);
    try {
      const res = await fetch(`${API}/courses/${course.id}/edit`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify(
          isMissingRoute(res.status, data.detail)
            ? "Editing isn't available on the server yet. Add the new course routes first."
            : detailToText(
                data.detail,
                "Could not load this course for editing.",
              ),
          "error",
        );
        return;
      }
      // keep any unsaved new-course draft safe while we edit this one
      if (!editingId) {
        writeDraft(userId, {
          title,
          description,
          coverImage,
          passMark,
          sections,
          courseQuiz,
        });
      }
      setEditingId(course.id);
      applyBuilderState({
        title: data.title,
        description: data.description,
        coverImage: data.image_url || "",
        passMark: data.pass_mark ?? 50,
        sections: data.sections,
        courseQuiz: data.course_quiz,
      });
      setDraftRestored(false);
      setActiveTab("create");
      scrollTop();
    } catch (err) {
      console.error("Error loading course for edit:", err);
      notify("Could not connect to the server.", "error");
    } finally {
      setEditLoadingId(null);
    }
  };

  /* ---------- Delete a course ---------- */
  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError("");
    try {
      const res = await fetch(`${API}/courses/${deleteTarget.id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const id = deleteTarget.id;
        setCourses((prev) => prev.filter((c) => c.id !== id));
        setStudentsByCourse((prev) => {
          const copy = { ...prev };
          delete copy[id];
          return copy;
        });
        if (expandedCourse === id) setExpandedCourse(null);
        if (editingId === id) startNew();
        setDeleteTarget(null);
        notify("Course deleted.");
      } else {
        const data = await res.json().catch(() => ({}));
        setDeleteError(
          isMissingRoute(res.status, data.detail)
            ? "Deleting isn't available on the server yet. Add the new course routes first."
            : detailToText(data.detail, "Could not delete this course."),
        );
      }
    } catch {
      setDeleteError("Could not connect to the server.");
    } finally {
      setDeleting(false);
    }
  };

  /* ---------- Students of a course ---------- */
  const loadStudents = async (courseId) => {
    setStudentsByCourse((prev) => ({ ...prev, [courseId]: { loading: true } }));
    try {
      const res = await fetch(`${API}/courses/${courseId}/students`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && Array.isArray(data)) {
        setStudentsByCourse((prev) => ({
          ...prev,
          [courseId]: { list: data },
        }));
      } else {
        setStudentsByCourse((prev) => ({
          ...prev,
          [courseId]: {
            error: isMissingRoute(res.status, data.detail)
              ? "The student list isn't available on the server yet."
              : detailToText(data.detail, "Could not load students."),
          },
        }));
      }
    } catch {
      setStudentsByCourse((prev) => ({
        ...prev,
        [courseId]: { error: "Could not connect to the server." },
      }));
    }
  };

  const toggleStudents = (course) => {
    if (expandedCourse === course.id) {
      setExpandedCourse(null);
      return;
    }
    setExpandedCourse(course.id);
    const cached = studentsByCourse[course.id];
    if (!cached || cached.error) loadStudents(course.id);
  };

  /* ---------- Profile ---------- */
  const handlePhotoSelect = (e) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // allow choosing the same file again
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setPfError("Please choose an image file (PNG, JPG, WebP).");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setPfError(
        "That image is larger than 8 MB. Please choose a smaller one.",
      );
      return;
    }
    setPfError("");
    setPfFile(file);
  };

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setPfError("");
    if (!pfTitle.trim()) {
      setPfError("Please enter your official title.");
      return;
    }
    if (!userId) {
      setPfError("Your session looks incomplete. Please log in again.");
      return;
    }

    // Same request the old onboarding page was meant to send: multipart form
    const formData = new FormData();
    formData.append("official_title", pfTitle.trim());
    if (pfFile) formData.append("profile_picture", pfFile);

    setPfSaving(true);
    try {
      const res = await fetch(`${API}/users/${userId}/onboarding`, {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}` }, // no Content-Type: the browser sets the form boundary
        body: formData,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setPfError(detailToText(data.detail, "Could not save your profile."));
        return;
      }

      const previousPhoto = profile.profile_picture;
      const uploaded = pfFile;
      const localPreview = pfPreview;
      setProfile((p) => ({ ...p, official_title: pfTitle.trim() }));
      const fresh = await loadProfile();
      // If the server couldn't tell us the new photo URL yet, show the picture we just chose
      if (
        uploaded &&
        fresh &&
        fresh.profile_picture === previousPhoto &&
        localPreview
      ) {
        const keep = URL.createObjectURL(uploaded);
        setProfile((p) => ({ ...p, profile_picture: keep }));
      }
      pfTitleTouched.current = false;
      setPfFile(null);
      notify("Profile saved.");
    } catch (err) {
      console.error("Error saving profile:", err);
      setPfError("Could not connect to the server.");
    } finally {
      setPfSaving(false);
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
  const circumference = 2 * Math.PI * 50;

  /* ---------- Reusable renderers ---------- */

  const renderQuestion = ({
    q,
    qIdx,
    count,
    prefix,
    label,
    placeholder,
    onRemove,
    onMove,
    onDuplicate,
    onText,
    onOption,
    onCorrect,
    onMarks,
  }) => (
    <div className="idb-q" key={q._id}>
      <div className="idb-q-head">
        <span>
          {label} {qIdx + 1}
        </span>
        <div className="idb-tools">
          <button
            type="button"
            className="idb-iconbtn"
            title="Move up"
            aria-label={`Move ${label} ${qIdx + 1} up`}
            onClick={() => onMove(-1)}
            disabled={qIdx === 0}
          >
            <Icon name="up" size={15} />
          </button>
          <button
            type="button"
            className="idb-iconbtn"
            title="Move down"
            aria-label={`Move ${label} ${qIdx + 1} down`}
            onClick={() => onMove(1)}
            disabled={qIdx === count - 1}
          >
            <Icon name="down" size={15} />
          </button>
          <button
            type="button"
            className="idb-iconbtn"
            title="Duplicate"
            aria-label={`Duplicate ${label} ${qIdx + 1}`}
            onClick={onDuplicate}
          >
            <Icon name="copy" size={15} />
          </button>
          <button
            type="button"
            className="idb-iconbtn danger"
            title="Delete"
            aria-label={`Delete ${label} ${qIdx + 1}`}
            onClick={onRemove}
          >
            <Icon name="trash" size={15} />
          </button>
        </div>
      </div>
      <input
        type="text"
        data-err={`${prefix}.text`}
        className={`idb-input ${bad(`${prefix}.text`)}`}
        placeholder={placeholder}
        value={q.question_text}
        onChange={(e) => onText(e.target.value)}
      />
      <div className="idb-options">
        {q.options.map((opt, oIdx) => {
          const correct = q.correct_answer === oIdx;
          return (
            <div
              key={oIdx}
              className={`idb-opt ${correct ? "correct" : ""} ${bad(`${prefix}.opt${oIdx}`)}`}
            >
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
                data-err={`${prefix}.opt${oIdx}`}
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
            data-err={`${prefix}.marks`}
            className={`idb-input ${bad(`${prefix}.marks`)}`}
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

  const showIssueSummary = showErrors && validation.issues.length > 0;

  return (
    <div className="idb">
      {/* Navy strip so the white navbar text is readable on this light page */}
      <div className="idb-topbar">
        <Navbar />
      </div>

      {toast && (
        <div
          className={`idb-toast ${toast.type}`}
          role={toast.type === "error" ? "alert" : "status"}
        >
          <span className="idb-toast-icon">
            <Icon
              name={toast.type === "error" ? "alert" : "check"}
              size={14}
              stroke={toast.type === "error" ? 2.2 : 3}
            />
          </span>
          {toast.text}
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss"
          >
            <Icon name="x" size={16} />
          </button>
        </div>
      )}

      {/* Delete confirmation dialog */}
      {deleteTarget && (
        <div
          className="idb-modal-backdrop"
          onMouseDown={(e) =>
            e.target === e.currentTarget && !deleting && setDeleteTarget(null)
          }
        >
          <div
            className="idb-modal"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="idb-del-title"
          >
            <div className="idb-modal-icon">
              <Icon name="trash" size={22} />
            </div>
            <h3 id="idb-del-title">Delete this course?</h3>
            <p>
              <b>{deleteTarget.title}</b> will be permanently removed
              {Number(deleteTarget.enrolled_count) > 0
                ? `, along with its ${deleteTarget.enrolled_count} student enrollment${Number(deleteTarget.enrolled_count) === 1 ? "" : "s"}`
                : ""}
              . This can&apos;t be undone.
            </p>
            {deleteError && (
              <div className="idb-alert" style={{ marginBottom: 14 }}>
                <Icon name="alert" size={16} /> {deleteError}
              </div>
            )}
            <div className="idb-modal-actions">
              <button
                type="button"
                ref={cancelDeleteRef}
                className="idb-btn secondary"
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
              >
                Cancel
              </button>
              <button
                type="button"
                className="idb-btn destructive"
                onClick={confirmDelete}
                disabled={deleting}
              >
                {deleting ? (
                  <>
                    <span className="idb-spinner" /> Deleting...
                  </>
                ) : (
                  "Delete course"
                )}
              </button>
            </div>
          </div>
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
              <Avatar name={displayName} src={photo} />
              <div
                className="idb-profile-meta"
                style={{ minWidth: 0, flex: 1 }}
              >
                <div className="idb-profile-name">{displayName}</div>
                <div className="idb-profile-sub">
                  {profile.official_title || "Instructor"}
                </div>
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
                  <h1>Welcome back, {firstName} 👋</h1>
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
                      {setupDone} of 3 steps done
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
                    <div className={`idb-step ${profileDone ? "done" : ""}`}>
                      <div className="idb-step-dot">
                        {profileDone ? (
                          <Icon name="check" size={15} stroke={3} />
                        ) : (
                          1
                        )}
                      </div>
                      <div className="idb-step-body">
                        <div className="idb-step-title">
                          Complete your instructor profile
                        </div>
                        <div className="idb-step-desc">
                          Add your official title and profile picture so
                          students recognize you.
                        </div>
                      </div>
                      <button
                        type="button"
                        className="idb-btn secondary sm"
                        onClick={() => goTab("settings")}
                      >
                        {profileDone ? "Edit Profile" : "Complete Profile"}
                      </button>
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
                            <stop offset="0%" stopColor="#2563eb" />
                            <stop offset="100%" stopColor="#60a5fa" />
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
                        Complete your profile, publish a course and get your
                        first student to reach 100%.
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
                          <span style={{ color: "var(--accent)" }}>
                            {course.enrolled_count || 0} Enrolled
                          </span>
                        </div>
                        <div className="idb-course-actions">
                          <button
                            type="button"
                            className="idb-btn secondary sm"
                            onClick={() => openEdit(course)}
                            disabled={editLoadingId === course.id}
                          >
                            {editLoadingId === course.id ? (
                              <span className="idb-spinner dark" />
                            ) : (
                              <Icon name="edit" size={14} />
                            )}
                            Edit
                          </button>
                          <button
                            type="button"
                            className="idb-btn danger-ghost"
                            onClick={() => {
                              setDeleteError("");
                              setDeleteTarget(course);
                            }}
                          >
                            <Icon name="trash" size={14} /> Delete
                          </button>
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
                    Click a course to see the students who enrolled.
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
                        {courses.flatMap((course, i) => {
                          const open = expandedCourse === course.id;
                          const info = studentsByCourse[course.id];
                          const rows = [
                            <tr
                              key={course.id}
                              className={`clickable ${open ? "open" : ""}`}
                              style={{ animationDelay: `${i * 40}ms` }}
                              onClick={() => toggleStudents(course)}
                            >
                              <td className="strong">
                                <button
                                  type="button"
                                  className="idb-rowbtn"
                                  aria-expanded={open}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    toggleStudents(course);
                                  }}
                                >
                                  <span
                                    className={`idb-chev ${open ? "open" : ""}`}
                                  >
                                    <Icon
                                      name="chevron"
                                      size={16}
                                      stroke={2.2}
                                    />
                                  </span>
                                  {course.title}
                                </button>
                              </td>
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
                            </tr>,
                          ];
                          if (open) {
                            rows.push(
                              <tr
                                key={`${course.id}-students`}
                                className="idb-expand-row"
                              >
                                <td colSpan={4}>
                                  {!info || info.loading ? (
                                    <div style={{ display: "flex", gap: 10 }}>
                                      <div
                                        className="idb-skel"
                                        style={{ height: 40, width: 180 }}
                                      />
                                      <div
                                        className="idb-skel"
                                        style={{ height: 40, width: 180 }}
                                      />
                                    </div>
                                  ) : info.error ? (
                                    <div className="idb-inline-msg">
                                      <Icon name="alert" size={16} />{" "}
                                      {info.error}
                                      <button
                                        type="button"
                                        className="idb-btn secondary sm"
                                        onClick={() => loadStudents(course.id)}
                                      >
                                        Try again
                                      </button>
                                    </div>
                                  ) : info.list.length === 0 ? (
                                    <div className="idb-inline-msg muted">
                                      No students have enrolled in this course
                                      yet.
                                    </div>
                                  ) : (
                                    <ul className="idb-student-list">
                                      {info.list.map((s, k) => (
                                        <li
                                          key={s.id ?? k}
                                          className="idb-student"
                                        >
                                          <Avatar
                                            name={s.full_name || s.username}
                                            src={cleanText(s.profile_picture)}
                                            size={34}
                                            radius={10}
                                          />
                                          <div>
                                            <strong>
                                              {s.full_name ||
                                                s.username ||
                                                "Student"}
                                            </strong>
                                            {s.username && (
                                              <span>@{s.username}</span>
                                            )}
                                            {typeof s.percent === "number" && (
                                              <>
                                                <div
                                                  className="idb-sprog"
                                                  aria-hidden="true"
                                                >
                                                  <i
                                                    style={{
                                                      width: `${s.percent}%`,
                                                    }}
                                                  />
                                                </div>
                                                <span>
                                                  {s.completed_count}/
                                                  {s.sections_count} sections
                                                  {s.best_percentage
                                                    ? ` · best ${s.best_percentage}%`
                                                    : ""}
                                                  {s.status === "completed"
                                                    ? " · Completed"
                                                    : ""}
                                                </span>
                                              </>
                                            )}
                                          </div>
                                        </li>
                                      ))}
                                    </ul>
                                  )}
                                </td>
                              </tr>,
                            );
                          }
                          return rows;
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ---------------- CREATE / EDIT COURSE ---------------- */}
          {activeTab === "create" && (
            <form
              key="create"
              onSubmit={handleCreateCourse}
              className="idb-page"
              noValidate
            >
              <div className="idb-head" style={{ marginBottom: 20 }}>
                <div>
                  <h1 className="idb-h1">
                    {editingId ? "Edit Course" : "Create a New Course"}
                  </h1>
                  <p className="idb-sub">
                    {editingId
                      ? "Update your course details, sections, quizzes and marking scheme."
                      : "Add your course details, cover image, sections, quizzes, and marking scheme."}
                  </p>
                </div>
                {!editingId && draftSaved && (
                  <span
                    className="idb-pill green"
                    title="Your work is saved in this browser"
                  >
                    <Icon name="save" size={13} /> Draft autosaved
                  </span>
                )}
              </div>

              {editingId && (
                <div className="idb-banner info">
                  <Icon name="edit" size={16} />
                  <span>
                    You&apos;re editing a published course. Changes go live when
                    you save.
                  </span>
                  <button
                    type="button"
                    className="idb-btn ghost sm"
                    onClick={cancelBuilder}
                  >
                    Cancel editing
                  </button>
                </div>
              )}

              {!editingId && draftRestored && (
                <div className="idb-banner">
                  <Icon name="sparkle" size={16} />
                  <span>We restored your unsaved draft from last time.</span>
                  <button
                    type="button"
                    className="idb-btn ghost sm"
                    onClick={discardDraft}
                  >
                    Discard draft
                  </button>
                  <button
                    type="button"
                    className="idb-iconbtn"
                    aria-label="Dismiss"
                    onClick={() => setDraftRestored(false)}
                  >
                    <Icon name="x" size={14} />
                  </button>
                </div>
              )}

              {/* Stepper */}
              <div className="idb-stepper">
                {BUILDER_STEPS.map((label, i) => (
                  <div key={label} style={{ display: "contents" }}>
                    <button
                      type="button"
                      className={`idb-stepper-item ${builderStep === i ? "active" : ""} ${builderStep > i ? "done" : ""}`}
                      onClick={() => {
                        if (i <= builderStep) setBuilderStep(i);
                        else if (validation.issues.some((x) => x.step === 0)) {
                          setShowErrors(true);
                          jumpToIssue(
                            validation.issues.find((x) => x.step === 0),
                          );
                        } else setBuilderStep(i);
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

              {showIssueSummary && (
                <div className="idb-issues" role="alert">
                  <div className="idb-issues-title">
                    <Icon name="alert" size={16} />
                    {validation.issues.length === 1
                      ? "1 thing needs fixing before you can publish"
                      : `${validation.issues.length} things need fixing before you can publish`}
                  </div>
                  <ul>
                    {validation.issues.slice(0, 6).map((issue) => (
                      <li key={`${issue.key}-${issue.msg}`}>
                        <button
                          type="button"
                          onClick={() => jumpToIssue(issue)}
                        >
                          {issue.msg}
                        </button>
                      </li>
                    ))}
                    {validation.issues.length > 6 && (
                      <li className="more">
                        + {validation.issues.length - 6} more
                      </li>
                    )}
                  </ul>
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
                          <label
                            className="idb-label"
                            htmlFor="idb-course-title"
                          >
                            Course title
                          </label>
                          <input
                            id="idb-course-title"
                            type="text"
                            data-err="title"
                            className={`idb-input ${bad("title")}`}
                            placeholder="e.g., Full-Stack FastAPI & React"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                          />
                        </div>

                        <div className="idb-field">
                          <label
                            className="idb-label"
                            htmlFor="idb-course-desc"
                          >
                            Description &amp; learning outcomes
                          </label>
                          <textarea
                            id="idb-course-desc"
                            data-err="description"
                            className={`idb-textarea ${bad("description")}`}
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
                          <label className="idb-label" htmlFor="idb-pass-mark">
                            Pass mark (%)
                          </label>
                          <input
                            id="idb-pass-mark"
                            type="number"
                            min="0"
                            max="100"
                            data-err="passMark"
                            className={`idb-input ${bad("passMark")}`}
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
                        <div className="idb-section" key={section._id}>
                          <div className="idb-section-head">
                            <span className="idb-section-num">
                              <i>{sIdx + 1}</i> Section {sIdx + 1}
                            </span>
                            <div className="idb-tools">
                              <button
                                type="button"
                                className="idb-iconbtn"
                                title="Move up"
                                aria-label={`Move section ${sIdx + 1} up`}
                                onClick={() => moveSection(sIdx, -1)}
                                disabled={sIdx === 0}
                              >
                                <Icon name="up" size={15} />
                              </button>
                              <button
                                type="button"
                                className="idb-iconbtn"
                                title="Move down"
                                aria-label={`Move section ${sIdx + 1} down`}
                                onClick={() => moveSection(sIdx, 1)}
                                disabled={sIdx === sections.length - 1}
                              >
                                <Icon name="down" size={15} />
                              </button>
                              <button
                                type="button"
                                className="idb-iconbtn"
                                title="Duplicate section"
                                aria-label={`Duplicate section ${sIdx + 1}`}
                                onClick={() => duplicateSection(sIdx)}
                              >
                                <Icon name="copy" size={15} />
                              </button>
                              {sections.length > 1 && (
                                <button
                                  type="button"
                                  className="idb-iconbtn danger"
                                  title="Remove section"
                                  aria-label={`Remove section ${sIdx + 1}`}
                                  onClick={() => removeSection(sIdx)}
                                >
                                  <Icon name="trash" size={15} />
                                </button>
                              )}
                            </div>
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
                            <div className="idb-md">
                              <div className="idb-md-tabs" role="tablist">
                                <button
                                  type="button"
                                  role="tab"
                                  aria-selected={!previewSec[sIdx]}
                                  className={!previewSec[sIdx] ? "active" : ""}
                                  onClick={() =>
                                    setPreviewSec((p) => ({
                                      ...p,
                                      [sIdx]: false,
                                    }))
                                  }
                                >
                                  Write
                                </button>
                                <button
                                  type="button"
                                  role="tab"
                                  aria-selected={!!previewSec[sIdx]}
                                  className={previewSec[sIdx] ? "active" : ""}
                                  onClick={() =>
                                    setPreviewSec((p) => ({
                                      ...p,
                                      [sIdx]: true,
                                    }))
                                  }
                                >
                                  Preview
                                </button>
                                <span>
                                  Formatting: <code>#</code> heading,{" "}
                                  <code>**bold**</code>, <code>- </code> list,{" "}
                                  <code>```</code> code. Paste a YouTube link on
                                  its own line to embed the video.
                                </span>
                              </div>
                              {previewSec[sIdx] ? (
                                <div className="idb-md-preview">
                                  <LessonContent text={section.content} />
                                </div>
                              ) : (
                                <textarea
                                  className="idb-textarea"
                                  placeholder="Lesson content. You can use Markdown for headings, lists, links and code..."
                                  rows={8}
                                  value={section.content}
                                  onChange={(e) =>
                                    updateSectionField(
                                      sIdx,
                                      "content",
                                      e.target.value,
                                    )
                                  }
                                />
                              )}
                            </div>
                          </div>

                          <div className="idb-quiz-box">
                            <div className="idb-quiz-head">
                              <span
                                style={{
                                  fontSize: 13,
                                  fontWeight: 700,
                                  color: "#334155",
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
                                count: section.quiz.length,
                                prefix: `s${sIdx}.q${qIdx}`,
                                label: "Question",
                                placeholder: "Question text...",
                                onRemove: () =>
                                  removeSectionQuestion(sIdx, qIdx),
                                onMove: (dir) =>
                                  moveSectionQuestion(sIdx, qIdx, dir),
                                onDuplicate: () =>
                                  duplicateSectionQuestion(sIdx, qIdx),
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
                              count: courseQuiz.length,
                              prefix: `f${qIdx}`,
                              label: "Final Question",
                              placeholder: "Final exam question...",
                              onRemove: () => removeCourseQuestion(qIdx),
                              onMove: (dir) => moveCourseQuestion(qIdx, dir),
                              onDuplicate: () => duplicateCourseQuestion(qIdx),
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
                        <h2 className="idb-card-title">
                          {editingId ? "Ready to save?" : "Ready to publish?"}
                        </h2>
                        <p className="idb-card-desc">
                          A quick check before your course goes live.
                        </p>

                        <div
                          className={`idb-review-item ${title.trim() && description.trim() ? "done" : "warn"}`}
                        >
                          <div className="idb-step-dot">
                            <Icon
                              name={
                                title.trim() && description.trim()
                                  ? "check"
                                  : "alert"
                              }
                              size={13}
                              stroke={2.6}
                            />
                          </div>
                          <div>
                            <div style={{ fontWeight: 600, fontSize: 14 }}>
                              Title &amp; description
                            </div>
                            <div className="idb-hint-text">
                              {title.trim() && description.trim()
                                ? title.trim()
                                : "Missing — go back to step 1"}
                            </div>
                          </div>
                        </div>
                        <div
                          className={`idb-review-item ${validation.warnings.length === 0 ? "done" : "warn"}`}
                        >
                          <div className="idb-step-dot">
                            <Icon
                              name={
                                validation.warnings.length === 0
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
                              {validation.warnings.length === 0
                                ? "Looks good"
                                : validation.warnings.join(" ")}
                            </div>
                          </div>
                        </div>
                        <div
                          className={`idb-review-item ${validation.issues.filter((i) => i.step > 0).length === 0 ? "done" : "warn"}`}
                        >
                          <div className="idb-step-dot">
                            <Icon
                              name={
                                validation.issues.filter((i) => i.step > 0)
                                  .length === 0
                                  ? "check"
                                  : "alert"
                              }
                              size={13}
                              stroke={2.6}
                            />
                          </div>
                          <div>
                            <div style={{ fontWeight: 600, fontSize: 14 }}>
                              Quiz questions
                            </div>
                            <div className="idb-hint-text">
                              {validation.issues.filter((i) => i.step > 0)
                                .length === 0
                                ? `${sectionQuestionCount + courseQuiz.length} question(s) complete`
                                : `${validation.issues.filter((i) => i.step > 0).length} question(s) need attention`}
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
                      onClick={builderStep === 0 ? cancelBuilder : goPrevStep}
                    >
                      {builderStep === 0 ? "Cancel" : "Back"}
                    </button>

                    {builderStep < LAST_STEP ? (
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
                            <span className="idb-spinner" />{" "}
                            {editingId ? "Saving..." : "Publishing Course..."}
                          </>
                        ) : (
                          <>
                            <Icon
                              name={editingId ? "save" : "sparkle"}
                              size={16}
                            />{" "}
                            {editingId
                              ? "Save Changes"
                              : "Publish Complete Course"}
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
                    Manage your public instructor profile and your session.
                  </p>
                </div>
              </div>

              <form
                className="idb-card"
                onSubmit={handleProfileSave}
                style={{ marginBottom: 20 }}
              >
                <h2 className="idb-card-title">Instructor profile</h2>
                <p className="idb-card-desc">
                  This is what students see on your public profile and course
                  pages.
                </p>

                <div className="idb-pf-row">
                  <Avatar
                    name={displayName}
                    src={pfPreview || photo}
                    size={96}
                    radius={28}
                  />
                  <div>
                    <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                      <label
                        className="idb-btn secondary"
                        style={{ cursor: "pointer" }}
                      >
                        <Icon name="camera" size={16} />{" "}
                        {photo || pfPreview ? "Change photo" : "Upload photo"}
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handlePhotoSelect}
                          hidden
                        />
                      </label>
                      {pfFile && (
                        <button
                          type="button"
                          className="idb-btn ghost"
                          onClick={() => setPfFile(null)}
                        >
                          Undo
                        </button>
                      )}
                    </div>
                    <div className="idb-hint-text" style={{ marginTop: 8 }}>
                      PNG, JPG or WebP · up to 8 MB
                      {pfFile ? ` · ${pfFile.name}` : ""}
                    </div>
                  </div>
                </div>

                <div className="idb-field" style={{ marginTop: 22 }}>
                  <label className="idb-label" htmlFor="idb-pf-title">
                    Official title
                  </label>
                  <input
                    id="idb-pf-title"
                    type="text"
                    className={`idb-input ${pfError && !pfTitle.trim() ? "idb-invalid" : ""}`}
                    placeholder="e.g. Senior Frontend Engineer"
                    maxLength={100}
                    value={pfTitle}
                    onChange={(e) => {
                      pfTitleTouched.current = true;
                      setPfTitle(e.target.value);
                    }}
                  />
                </div>

                <div className="idb-field" style={{ marginTop: 16 }}>
                  <label className="idb-label">Name</label>
                  <div className="idb-readonly">{displayName}</div>
                </div>

                {pfError && (
                  <div className="idb-alert" style={{ marginTop: 18 }}>
                    <Icon name="alert" size={16} /> {pfError}
                  </div>
                )}

                <div className="idb-footer-bar" style={{ marginTop: 22 }}>
                  {userId ? (
                    <Link
                      to={`/instructors/${userId}`}
                      className="idb-btn ghost"
                    >
                      View public profile <Icon name="external" size={14} />
                    </Link>
                  ) : (
                    <span />
                  )}
                  <button
                    type="submit"
                    className="idb-btn primary"
                    disabled={pfSaving}
                  >
                    {pfSaving ? (
                      <>
                        <span className="idb-spinner" /> Saving...
                      </>
                    ) : (
                      <>
                        <Icon name="save" size={16} /> Save profile
                      </>
                    )}
                  </button>
                </div>
              </form>

              <div className="idb-card">
                <div className="idb-row">
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 15 }}>Account</div>
                    <div style={{ fontSize: 13, color: "var(--muted)" }}>
                      Role: Instructor
                    </div>
                  </div>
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
