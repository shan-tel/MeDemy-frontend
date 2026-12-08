import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Navbar from "./Navbar.jsx";
import Footer from "./Footer.jsx";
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
    const e = new Error("Could not connect to the server.");
    e.network = true;
    throw e;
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

export default function CourseDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const role = store("user_role") || "";
  const loggedIn = !!store("access_token");
  const isStudent = role === "student";
  const canPreview = ["teacher", "instructor", "admin"].includes(role);

  const [course, setCourse] = useState(null);
  const [state, setState] = useState("loading"); // loading | ok | missing | error
  const [progress, setProgress] = useState({
    enrolled: false,
    completed_sections: [],
    best_percentage: 0,
    passed: false,
  });
  const [notice, setNotice] = useState("");
  const [enrolling, setEnrolling] = useState(false);
  const [openSec, setOpenSec] = useState(0);
  const [secAnswers, setSecAnswers] = useState({});
  const [finalAnswers, setFinalAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [busySection, setBusySection] = useState(null);
  const [imgBad, setImgBad] = useState(false);

  const load = useCallback(async () => {
    setState("loading");
    try {
      const c = await call(`/courses/${id}`);
      setCourse(c);
      setState("ok");
      if (loggedIn) {
        try {
          setProgress(await call(`/courses/${id}/progress`));
        } catch {
          /* not logged in anymore */
        }
      }
    } catch (e) {
      setState(e.status === 404 ? "missing" : "error");
    }
  }, [id, loggedIn]);
  useEffect(() => {
    load();
  }, [load]);

  const sections = course?.sections || [];
  const finalQuiz = course?.course_quiz || [];
  const enrolled = progress.enrolled;
  const canRead = enrolled || canPreview;
  const canTake = enrolled && isStudent;
  const done = useMemo(
    () => new Set(progress.completed_sections || []),
    [progress],
  );
  const pct = sections.length
    ? Math.round((Math.min(done.size, sections.length) / sections.length) * 100)
    : 0;
  const totalQuestions = useMemo(
    () =>
      sections.reduce((n, s) => n + (s.quiz?.length || 0), 0) +
      finalQuiz.length,
    [sections, finalQuiz],
  );
  const answered =
    Object.keys(secAnswers).length + Object.keys(finalAnswers).length;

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
    } catch (e) {
      if (/already enrolled/i.test(e.message))
        setProgress((p) => ({ ...p, enrolled: true }));
      else setNotice(e.message);
    } finally {
      setEnrolling(false);
    }
  };

  const markComplete = async (index) => {
    setBusySection(index);
    setNotice("");
    try {
      const d = await call(`/courses/${id}/sections/${index}/complete`, {
        method: "POST",
      });
      setProgress((p) => ({ ...p, completed_sections: d.completed_sections }));
      if (index + 1 < sections.length) setOpenSec(index + 1);
    } catch (e) {
      setNotice(e.message);
    } finally {
      setBusySection(null);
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
      }));
      setTimeout(
        () =>
          document
            .getElementById("cd-result")
            ?.scrollIntoView({ behavior: "smooth", block: "center" }),
        50,
      );
    } catch (e) {
      setNotice(e.message);
    } finally {
      setSubmitting(false);
    }
  };

  const retry = () => {
    setSecAnswers({});
    setFinalAnswers({});
    setResult(null);
  };

  const inst = course?.instructor;
  const status = progress.passed
    ? "Passed"
    : done.size > 0
      ? "In progress"
      : "Not started";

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
        <div className="cd-body">
          <main>
            {notice && (
              <div className="cd-alert" role="alert">
                {notice}
              </div>
            )}
            {canPreview && !enrolled && (
              <div className="cd-note">
                Preview mode: you can read this course, but only students can
                take the quizzes.
              </div>
            )}

            <h2 className="cd-h2">Curriculum</h2>
            {sections.length === 0 && (
              <div className="cd-card cd-empty">
                This course has no sections yet.
              </div>
            )}
            <div className="cd-sections">
              {sections.map((s, i) => {
                const open = openSec === i && canRead;
                const isDone = done.has(i);
                return (
                  <section
                    key={i}
                    className={`cd-card cd-sec ${open ? "open" : ""} ${isDone ? "done" : ""}`}
                  >
                    <button
                      className="cd-sec-head"
                      onClick={() => canRead && setOpenSec(open ? -1 : i)}
                      aria-expanded={open}
                      disabled={!canRead}
                    >
                      <span className="cd-sec-num">{isDone ? "✓" : i + 1}</span>
                      <span className="cd-sec-title">
                        {s.title || `Section ${i + 1}`}
                      </span>
                      <span className="cd-sec-meta">
                        {s.quiz?.length
                          ? `${s.quiz.length} question${s.quiz.length === 1 ? "" : "s"}`
                          : ""}
                        {!canRead && " · Enroll to unlock"}
                      </span>
                      <span className="cd-chev" aria-hidden="true">
                        {canRead ? (open ? "−" : "+") : "🔒"}
                      </span>
                    </button>
                    {open && (
                      <div className="cd-sec-body">
                        <div className="cd-content">
                          {s.content || "No content for this section."}
                        </div>
                        {s.quiz?.length > 0 && (
                          <div className="cd-quiz">
                            <h4>Section quiz</h4>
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
                                  onPick={(v) =>
                                    setSecAnswers((a) => ({ ...a, [key]: v }))
                                  }
                                />
                              );
                            })}
                          </div>
                        )}
                        {canTake && (
                          <button
                            className="cd-btn"
                            disabled={isDone || busySection === i}
                            onClick={() => markComplete(i)}
                          >
                            {isDone
                              ? "Completed ✓"
                              : busySection === i
                                ? "Saving…"
                                : "Mark section complete"}
                          </button>
                        )}
                      </div>
                    )}
                  </section>
                );
              })}
            </div>

            {finalQuiz.length > 0 && canRead && (
              <>
                <h2 className="cd-h2">Final quiz</h2>
                <div className="cd-card cd-quiz">
                  {finalQuiz.map((q, qi) => (
                    <Question
                      key={qi}
                      q={q}
                      qKey={`f${qi}`}
                      index={qi + 1}
                      value={finalAnswers[qi]}
                      locked={!canTake || !!result}
                      result={result?.final_results?.[String(qi)]}
                      onPick={(v) =>
                        setFinalAnswers((a) => ({ ...a, [qi]: v }))
                      }
                    />
                  ))}
                </div>
              </>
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
                id="cd-result"
                className={`cd-card cd-result ${result.passed ? "pass" : "fail"}`}
                role="status"
              >
                <div className="cd-score">{result.percentage}%</div>
                <div>
                  <h3>{result.passed ? "You passed!" : "Not passed yet"}</h3>
                  <p>
                    You earned {result.earned_marks} of {result.total_marks}{" "}
                    marks. The pass mark is {result.pass_mark}%.
                    {result.passed
                      ? ""
                      : " Review the answers above and try again."}
                  </p>
                  <button className="cd-btn" onClick={retry}>
                    Try again
                  </button>
                </div>
              </div>
            )}
          </main>

          <aside className="cd-side">
            <div className="cd-card cd-side-card">
              {!enrolled && !canPreview && (
                <>
                  <h3>Start learning</h3>
                  <p className="cd-muted">
                    Enroll to unlock every section and quiz.
                  </p>
                  <button
                    className="cd-btn big full"
                    onClick={enroll}
                    disabled={enrolling}
                  >
                    {enrolling
                      ? "Enrolling…"
                      : loggedIn
                        ? "Enroll in this course"
                        : "Log in to enroll"}
                  </button>
                </>
              )}
              {!enrolled && canPreview && (
                <>
                  <h3>Preview</h3>
                  <p className="cd-muted">
                    Instructors and admins can read courses but not enroll.
                  </p>
                </>
              )}
              {enrolled && (
                <>
                  <h3>Your progress</h3>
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
                    {Math.min(done.size, sections.length)} of {sections.length}{" "}
                    sections completed
                  </p>
                  <dl>
                    <div>
                      <dt>Status</dt>
                      <dd className={`cd-pill ${progress.passed ? "ok" : ""}`}>
                        {status}
                      </dd>
                    </div>
                    <div>
                      <dt>Best score</dt>
                      <dd>
                        {progress.best_percentage
                          ? `${progress.best_percentage}%`
                          : "—"}
                      </dd>
                    </div>
                    <div>
                      <dt>Pass mark</dt>
                      <dd>{course.pass_mark}%</dd>
                    </div>
                  </dl>
                  {isStudent && (
                    <Link to="/student-dashboard" className="cd-btn full ghost">
                      Go to my dashboard
                    </Link>
                  )}
                </>
              )}
            </div>
          </aside>
        </div>
      )}
      <Footer />
    </div>
  );
}
