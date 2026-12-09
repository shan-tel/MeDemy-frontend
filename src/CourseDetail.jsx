import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Navbar from "./Navbar.jsx";
import Footer from "./Footer.jsx";
import LessonContent from "./LessonContent.jsx";
import "./CourseDetail.css";

const API = "http://127.0.0.1:8000";
const LETTERS = ["A", "B", "C", "D", "E", "F"];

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
    .toUpperCase() || "IN";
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
const store = (k) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};

async function call(path, { method = "GET", body } = {}) {
  const token = store("access_token");
  let res;
  try {
    res = await fetch(`${API}${path}`, {
      method,
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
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
    const e = new Error(detailToText(data?.detail, "Something went wrong."));
    e.status = res.status;
    throw e;
  }
  return data;
}

// not_started -> in_progress -> ready (all sections done) -> completed (all done AND passed)
const courseStatus = (total, doneCount, passed, best) => {
  const allDone = doneCount >= total;
  if (passed && allDone) return "completed";
  if (allDone) return "ready";
  if (doneCount > 0 || (best || 0) > 0) return "in_progress";
  return "not_started";
};
const STATUS_LABEL = {
  not_started: "Not started",
  in_progress: "In progress",
  ready: "Ready for final quiz",
  completed: "Completed",
};

const EMPTY_PROGRESS = {
  enrolled: false,
  completed_sections: [],
  best_percentage: 0,
  passed: false,
  completed_at: null,
};

function Question({ q, qKey, index, value, onPick, locked, result }) {
  return (
    <div
      className={`cd-q ${result ? (result.is_correct ? "right" : "wrong") : ""}`}
    >
      <p className="cd-q-text">
        <span>{index}.</span> {q.question_text}{" "}
        <em>
          {q.marks} mark{q.marks === 1 ? "" : "s"}
        </em>
      </p>
      <div className="cd-opts" role="radiogroup" aria-label={q.question_text}>
        {(q.options || []).map((opt, i) => {
          const picked = value === i;
          const isRight = result && result.correct_answer === i;
          return (
            <label
              key={i}
              className={`cd-opt ${picked ? "picked" : ""} ${isRight ? "is-right" : ""} ${result && picked && !result.is_correct ? "is-wrong" : ""}`}
            >
              <input
                type="radio"
                name={qKey}
                checked={picked}
                disabled={locked}
                onChange={() => onPick(i)}
              />
              <b>{LETTERS[i]}</b>
              <span>{opt}</span>
            </label>
          );
        })}
      </div>
      {result && (
        <p className="cd-q-feedback">
          {result.is_correct
            ? `Correct, +${result.marks_earned}`
            : `Not quite. Correct answer: ${LETTERS[result.correct_answer]}`}
        </p>
      )}
    </div>
  );
}

function ConfirmModal({
  title,
  text,
  confirmLabel,
  busy,
  onCancel,
  onConfirm,
}) {
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onCancel();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel]);
  return (
    <div className="cd-modal-back" onClick={onCancel}>
      <div
        className="cd-modal"
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
      >
        <h3>{title}</h3>
        <p>{text}</p>
        <div className="cd-modal-actions">
          <button className="cd-btn ghost" onClick={onCancel} disabled={busy}>
            Cancel
          </button>
          <button className="cd-btn danger" onClick={onConfirm} disabled={busy}>
            {busy ? "Working…" : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function CourseDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const role = store("user_role") || "";
  const loggedIn = !!store("access_token");
  const isStudent = role === "student";
  const canPreview = ["teacher", "instructor", "admin"].includes(role);

  const [course, setCourse] = useState(null);
  const [state, setState] = useState("loading"); // loading | ok | missing | error
  const [progress, setProgress] = useState(EMPTY_PROGRESS);
  const [step, setStep] = useState(null); // null = overview | number = lesson index | "quiz" = final assessment
  const [notice, setNotice] = useState("");
  const [enrolling, setEnrolling] = useState(false);
  const [busySection, setBusySection] = useState(false);
  const [secAnswers, setSecAnswers] = useState({});
  const [finalAnswers, setFinalAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [retake, setRetake] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [outlineOpen, setOutlineOpen] = useState(false);
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [imgBad, setImgBad] = useState(false);
  const paneRef = useRef(null);
  const mounted = useRef(false);

  const load = useCallback(async () => {
    setState("loading");
    try {
      const c = await call(`/courses/${id}`);
      let pr = EMPTY_PROGRESS;
      if (loggedIn) {
        try {
          pr = {
            ...EMPTY_PROGRESS,
            ...(await call(`/courses/${id}/progress`)),
          };
        } catch {
          /* treated as not enrolled */
        }
      }
      const total = (c.sections || []).length;
      const doneSet = new Set(
        (pr.completed_sections || []).filter((i) => i < total),
      );
      let start = null;
      if (pr.enrolled) {
        // resume at the first section that isn't finished yet
        const first = Array.from({ length: total }, (_, i) => i).find(
          (i) => !doneSet.has(i),
        );
        start = first === undefined ? "quiz" : first;
      } else if (canPreview && total > 0) {
        start = 0;
      }
      setCourse(c);
      setProgress(pr);
      setStep(start);
      setState("ok");
    } catch (e) {
      setState(e.status === 404 ? "missing" : "error");
    }
  }, [id, loggedIn, canPreview]);
  useEffect(() => {
    load();
  }, [load]);

  const sections = useMemo(() => course?.sections || [], [course]);
  const finalQuiz = useMemo(() => course?.course_quiz || [], [course]);
  const enrolled = progress.enrolled;
  const canTake = enrolled && isStudent;
  const hasAccess = enrolled || canPreview;
  const done = useMemo(
    () =>
      new Set(
        (progress.completed_sections || []).filter((i) => i < sections.length),
      ),
    [progress, sections],
  );
  const allDone = done.size >= sections.length;
  const status = courseStatus(
    sections.length,
    done.size,
    progress.passed,
    progress.best_percentage,
  );
  const completed = enrolled && status === "completed";
  const pct = completed
    ? 100
    : sections.length
      ? Math.round((done.size / sections.length) * 100)
      : 0;
  const firstIncomplete = sections.findIndex((_, i) => !done.has(i));
  const sectionQCount = useMemo(
    () => sections.reduce((n, s) => n + (s.quiz?.length || 0), 0),
    [sections],
  );
  const totalQuestions = sectionQCount + finalQuiz.length;
  const answered =
    Object.keys(secAnswers).length + Object.keys(finalAnswers).length;

  const go = useCallback((s) => {
    setStep(s);
    setOutlineOpen(false);
    setNotice("");
  }, []);

  // bring the lesson pane into view when the step changes (not on first paint)
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    paneRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [step]);

  const enroll = async () => {
    if (!loggedIn)
      return navigate("/login", {
        state: { message: "Please log in to enroll in a course." },
      });
    setEnrolling(true);
    setNotice("");
    try {
      await call(`/courses/${id}/enroll`, { method: "POST" });
      setProgress((p) => ({ ...p, enrolled: true }));
      go(sections.length ? 0 : "quiz");
    } catch (e) {
      if (/already enrolled/i.test(e.message)) {
        setProgress((p) => ({ ...p, enrolled: true }));
        go(sections.length ? 0 : "quiz");
      } else setNotice(e.message);
    } finally {
      setEnrolling(false);
    }
  };

  const leave = async () => {
    setLeaving(true);
    try {
      await call(`/courses/${id}/enroll`, { method: "DELETE" });
      setProgress(EMPTY_PROGRESS);
      setSecAnswers({});
      setFinalAnswers({});
      setResult(null);
      setRetake(false);
      setLeaveOpen(false);
      setStep(null);
    } catch (e) {
      setLeaveOpen(false);
      setNotice(e.message);
    } finally {
      setLeaving(false);
    }
  };

  const nextAfter = (i) => (i + 1 < sections.length ? i + 1 : "quiz");

  const markComplete = async (i) => {
    setBusySection(true);
    setNotice("");
    try {
      const d = await call(`/courses/${id}/sections/${i}/complete`, {
        method: "POST",
      });
      setProgress((p) => ({ ...p, completed_sections: d.completed_sections }));
      // after the last unfinished section, go straight to the final assessment
      const finished = new Set(d.completed_sections);
      const next = sections.findIndex((_, k) => !finished.has(k));
      go(next === -1 ? "quiz" : i + 1 < sections.length ? i + 1 : next);
    } catch (e) {
      setNotice(e.message);
    } finally {
      setBusySection(false);
    }
  };

  const submit = async () => {
    setSubmitting(true);
    setNotice("");
    try {
      const d = await call(`/courses/${id}/grade`, {
        method: "POST",
        body: { section_answers: secAnswers, final_answers: finalAnswers },
      });
      setResult(d);
      setProgress((p) => ({
        ...p,
        best_percentage: Math.max(p.best_percentage || 0, d.percentage),
        passed: p.passed || d.passed,
        completed_at:
          p.completed_at || (d.passed ? new Date().toISOString() : null),
      }));
    } catch (e) {
      setNotice(e.message);
    } finally {
      setSubmitting(false);
    }
  };

  const tryAgain = () => {
    setSecAnswers({});
    setFinalAnswers({});
    setResult(null);
    setRetake(true);
    go(sections.length ? 0 : "quiz");
  };

  const inst = course?.instructor;

  /* ---------------- pieces ---------------- */
  const renderLesson = (i) => {
    const s = sections[i];
    const isDone = done.has(i);
    return (
      <article className="cd-card cd-lesson" key={`l${i}`}>
        <p className="cd-eyebrow">
          Section {i + 1} of {sections.length}
          {isDone ? " · Completed" : ""}
        </p>
        <h2>{s.title || `Section ${i + 1}`}</h2>
        <LessonContent text={s.content} />
        {s.quiz?.length > 0 && (
          <div className="cd-quiz">
            <h4>
              Section quiz{" "}
              <small>
                {canTake
                  ? "Answered here, graded with the final submission"
                  : "Preview"}
              </small>
            </h4>
            {s.quiz.map((q, qi) => {
              const key = `${i}-${qi}`;
              return (
                <Question
                  key={key}
                  q={q}
                  qKey={`s${key}`}
                  index={qi + 1}
                  value={secAnswers[key]}
                  locked={!canTake || !!result}
                  result={result?.section_results?.[key]}
                  onPick={(v) => setSecAnswers((a) => ({ ...a, [key]: v }))}
                />
              );
            })}
          </div>
        )}
        <div className="cd-lesson-nav">
          <button
            className="cd-btn ghost"
            disabled={i === 0}
            onClick={() => go(i - 1)}
          >
            ← Previous
          </button>
          {canTake && !isDone ? (
            <button
              className="cd-btn"
              disabled={busySection}
              onClick={() => markComplete(i)}
            >
              {busySection
                ? "Saving…"
                : i + 1 === sections.length
                  ? "Mark complete & finish sections"
                  : "Mark complete & continue"}
            </button>
          ) : (
            <button className="cd-btn" onClick={() => go(nextAfter(i))}>
              {i + 1 === sections.length
                ? "Go to final assessment →"
                : "Next section →"}
            </button>
          )}
        </div>
      </article>
    );
  };

  const completedCard = (
    <div className="cd-card cd-complete" role="status">
      <div className="cd-medal" aria-hidden="true">
        ✓
      </div>
      <div>
        <h3>Course completed</h3>
        <p>
          You finished every section and passed with a best score of{" "}
          {progress.best_percentage}%. Well done!
        </p>
        <div className="cd-complete-actions">
          <Link to={`/courses/${id}/certificate`} className="cd-btn">
            View certificate
          </Link>
          <Link to="/student-dashboard" className="cd-btn ghost">
            Back to my dashboard
          </Link>
        </div>
      </div>
    </div>
  );

  const renderQuiz = () => {
    // a student can't reach the final assessment before finishing every section
    if (canTake && !allDone) {
      const left = sections.length - done.size;
      return (
        <div className="cd-card cd-locked" key="q-locked">
          <div className="cd-lock" aria-hidden="true">
            🔒
          </div>
          <h2>Final assessment</h2>
          <p>
            Finish every section to unlock it. You have <b>{left}</b> of{" "}
            {sections.length} sections left.
          </p>
          <button className="cd-btn" onClick={() => go(firstIncomplete)}>
            Go to the next unfinished section
          </button>
        </div>
      );
    }
    if (completed && !result && !retake) {
      return (
        <div key="q-done">
          {completedCard}
          {canTake && (
            <button className="cd-linkbtn" onClick={() => setRetake(true)}>
              Retake the assessment to improve your score
            </button>
          )}
        </div>
      );
    }
    return (
      <article className="cd-card cd-lesson" key="q">
        <p className="cd-eyebrow">Final assessment</p>
        <h2>Show what you've learned</h2>
        {canTake && (
          <p className="cd-muted">
            Pass mark: {course.pass_mark}%. This grades your section quizzes and
            the final quiz together.
          </p>
        )}
        {finalQuiz.length > 0 && (
          <div className="cd-quiz">
            <h4>Final quiz</h4>
            {finalQuiz.map((q, qi) => (
              <Question
                key={qi}
                q={q}
                qKey={`f${qi}`}
                index={qi + 1}
                value={finalAnswers[qi]}
                locked={!canTake || !!result}
                result={result?.final_results?.[String(qi)]}
                onPick={(v) => setFinalAnswers((a) => ({ ...a, [qi]: v }))}
              />
            ))}
          </div>
        )}
        {canTake && !result && (
          <div className="cd-submit">
            <p>
              {totalQuestions > 0
                ? `${answered} of ${totalQuestions} questions answered. Unanswered questions count as wrong.`
                : "This course has no quizzes. Finish it to record your result."}
            </p>
            <button
              className="cd-btn big"
              onClick={submit}
              disabled={submitting}
            >
              {submitting
                ? "Grading…"
                : totalQuestions > 0
                  ? "Submit answers"
                  : "Finish course"}
            </button>
          </div>
        )}
        {result && (
          <div
            className={`cd-result ${result.passed ? "pass" : "fail"}`}
            role="status"
          >
            <div className="cd-score" style={{ "--p": result.percentage }}>
              <span>{result.percentage}%</span>
            </div>
            <div>
              <h3>{result.passed ? "You passed!" : "Not passed yet"}</h3>
              <p>
                You earned {result.earned_marks} of {result.total_marks} marks.
                The pass mark is {result.pass_mark}%.
              </p>
              {result.passed ? (
                <Link to={`/courses/${id}/certificate`} className="cd-btn">
                  View certificate
                </Link>
              ) : (
                <button className="cd-btn" onClick={tryAgain}>
                  Review lessons and try again
                </button>
              )}
            </div>
          </div>
        )}
        <div className="cd-lesson-nav">
          <button
            className="cd-btn ghost"
            disabled={!sections.length}
            onClick={() => go(sections.length - 1)}
          >
            ← Previous
          </button>
          <span />
        </div>
      </article>
    );
  };

  return (
    <div className="cd">
      <div className="cd-hero">
        <Navbar />
        <div className="cd-hero-inner">
          <Link to="/courses" className="cd-back">
            ← All courses
          </Link>
          {state === "loading" && (
            <div className="cd-skel-hero" aria-busy="true" />
          )}
          {state === "missing" && <h1>This course could not be found.</h1>}
          {state === "error" && (
            <div className="cd-hero-msg">
              <h1>Could not load the course.</h1>
              <button className="cd-btn light" onClick={load}>
                Try again
              </button>
            </div>
          )}
          {state === "ok" && (
            <div className="cd-hero-grid">
              <div>
                <h1>{course.title}</h1>
                <p className="cd-lead">{course.description}</p>
                {inst && (
                  <Link to={`/instructors/${inst.id}`} className="cd-inst">
                    <span className="cd-avatar">
                      {inst.profile_picture ? (
                        <img src={inst.profile_picture} alt="" />
                      ) : (
                        initials(inst.full_name)
                      )}
                    </span>
                    <span>
                      <b>{clean(inst.full_name) || "Instructor"}</b>
                      <small>
                        {clean(inst.official_title) || "Instructor"}
                      </small>
                    </span>
                  </Link>
                )}
                <div className="cd-facts">
                  <span>
                    <b>{sections.length}</b> sections
                  </span>
                  <span>
                    <b>{course.total_marks}</b> total marks
                  </span>
                  <span>
                    <b>{course.pass_mark}%</b> to pass
                  </span>
                  <span>
                    <b>{course.enrolled_count}</b> enrolled
                  </span>
                </div>
              </div>
              <div
                className="cd-cover"
                style={
                  course.image_url && !imgBad
                    ? undefined
                    : { background: "rgba(255,255,255,.08)" }
                }
              >
                {course.image_url && !imgBad && (
                  <img
                    src={course.image_url}
                    alt=""
                    onError={() => setImgBad(true)}
                  />
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {state === "ok" && (
        <div className={`cd-body ${hasAccess ? "learn" : ""}`}>
          {hasAccess && (
            <aside className={`cd-outline ${outlineOpen ? "open" : ""}`}>
              <button
                className="cd-outline-toggle"
                onClick={() => setOutlineOpen((o) => !o)}
                aria-expanded={outlineOpen}
              >
                Course contents{" "}
                <span>
                  {done.size}/{sections.length} done {outlineOpen ? "▲" : "▼"}
                </span>
              </button>
              <div className="cd-out-body">
                {enrolled && (
                  <div className="cd-card cd-out-head">
                    <div className="cd-out-row">
                      <b>{pct}% complete</b>
                      <span className={`cd-pill ${status}`}>
                        {STATUS_LABEL[status]}
                      </span>
                    </div>
                    <div
                      className="cd-bar"
                      role="progressbar"
                      aria-valuenow={pct}
                      aria-valuemin={0}
                      aria-valuemax={100}
                    >
                      <i style={{ width: `${pct}%` }} />
                    </div>
                    <p className="cd-muted">
                      {done.size} of {sections.length} sections · best score{" "}
                      {progress.best_percentage
                        ? `${progress.best_percentage}%`
                        : "—"}
                    </p>
                  </div>
                )}
                <nav className="cd-card cd-steps" aria-label="Course contents">
                  {sections.map((s, i) => (
                    <button
                      key={i}
                      className={`cd-step ${step === i ? "current" : ""} ${done.has(i) ? "done" : ""}`}
                      onClick={() => go(i)}
                      aria-current={step === i ? "step" : undefined}
                    >
                      <span className="cd-step-dot">
                        {done.has(i) ? "✓" : i + 1}
                      </span>
                      <span className="cd-step-title">
                        {s.title || `Section ${i + 1}`}
                      </span>
                    </button>
                  ))}
                  <button
                    className={`cd-step ${step === "quiz" ? "current" : ""} ${completed ? "done" : ""}`}
                    onClick={() => go("quiz")}
                    aria-current={step === "quiz" ? "step" : undefined}
                  >
                    <span className="cd-step-dot">
                      {completed ? "✓" : canTake && !allDone ? "🔒" : "★"}
                    </span>
                    <span className="cd-step-title">Final assessment</span>
                  </button>
                </nav>
                {canTake && (
                  <button
                    className="cd-linkbtn muted"
                    onClick={() => setLeaveOpen(true)}
                  >
                    Leave this course
                  </button>
                )}
              </div>
            </aside>
          )}

          <main ref={paneRef} className="cd-main">
            {notice && (
              <div className="cd-alert" role="alert">
                {notice}
              </div>
            )}
            {canPreview && !enrolled && (
              <div className="cd-note">
                Preview mode: you can read this course, but only students can
                enroll, take quizzes and earn progress.
              </div>
            )}
            {completed && step !== "quiz" && (
              <div className="cd-banner">
                <span>
                  ✓ Course completed · best score {progress.best_percentage}%
                </span>
                <Link to={`/courses/${id}/certificate`}>View certificate</Link>
              </div>
            )}

            {step === null && !hasAccess && (
              <div className="cd-card cd-overview">
                <h2>What's inside</h2>
                {sections.length === 0 && (
                  <p className="cd-muted">This course has no sections yet.</p>
                )}
                <ol className="cd-toc">
                  {sections.map((s, i) => (
                    <li key={i}>
                      <span className="cd-step-dot">{i + 1}</span>
                      <span>{s.title || `Section ${i + 1}`}</span>
                      <small>
                        {s.quiz?.length
                          ? `${s.quiz.length} question${s.quiz.length === 1 ? "" : "s"}`
                          : "Lesson"}
                      </small>
                    </li>
                  ))}
                  {finalQuiz.length > 0 && (
                    <li>
                      <span className="cd-step-dot">★</span>
                      <span>Final quiz</span>
                      <small>
                        {finalQuiz.length} question
                        {finalQuiz.length === 1 ? "" : "s"}
                      </small>
                    </li>
                  )}
                </ol>
                <div className="cd-cta">
                  <p className="cd-muted">
                    Enroll to unlock every lesson, track your progress and earn
                    a certificate when you pass.
                  </p>
                  <button
                    className="cd-btn big"
                    onClick={enroll}
                    disabled={enrolling}
                  >
                    {enrolling
                      ? "Enrolling…"
                      : loggedIn
                        ? "Enroll in this course"
                        : "Log in to enroll"}
                  </button>
                </div>
              </div>
            )}
            {typeof step === "number" && sections[step] && renderLesson(step)}
            {step === "quiz" && hasAccess && renderQuiz()}
          </main>
        </div>
      )}

      {leaveOpen && (
        <ConfirmModal
          title="Leave this course?"
          text="You'll be unenrolled and your progress in this course will be deleted. You can enroll again later, but you'd start from the beginning."
          confirmLabel="Leave course"
          busy={leaving}
          onCancel={() => setLeaveOpen(false)}
          onConfirm={leave}
        />
      )}
      <Footer />
    </div>
  );
}
