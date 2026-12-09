import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  Check,
  X,
  CheckCircle2,
  Circle,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  RotateCcw,
  BookOpen,
  Users,
  Target,
  Trophy,
} from "lucide-react";
import Navbar from "./Navbar";
import Footer from "./Footer";

/* ───────────── helpers ───────────── */

// Lesson progress is kept in the browser so students resume where they left off.
const storageKey = (uid, cid) => `medemy_progress_${uid || "guest"}_${cid}`;

const readProgress = (uid, cid) => {
  try {
    const raw = localStorage.getItem(storageKey(uid, cid));
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
};

function Ring({
  value,
  size = 56,
  stroke = 6,
  color = "#5fb0ff",
  track = "rgba(255,255,255,0.2)",
  label,
  textColor = "#fff",
  fontSize = 13,
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - Math.min(Math.max(value, 0), 100) / 100);
  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      aria-hidden="true"
    >
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={track}
        strokeWidth={stroke}
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={color}
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={offset}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
        style={{
          transition: "stroke-dashoffset 0.8s cubic-bezier(.2,.7,.2,1)",
        }}
      />
      <text
        x="50%"
        y="50%"
        textAnchor="middle"
        dominantBaseline="central"
        fill={textColor}
        fontSize={fontSize}
        fontWeight="700"
        fontFamily="inherit"
      >
        {label}
      </text>
    </svg>
  );
}

function QuizQuestion({
  q,
  number,
  total,
  selectedOption,
  resultObj,
  onSelect,
  locked,
}) {
  const unanswered = resultObj && selectedOption === undefined;
  return (
    <div className="cp-question">
      <div className="cp-q-head">
        <div>
          <div className="cp-q-count">
            Question {number} of {total}
          </div>
          <div className="cp-q-text">{q.question_text}</div>
        </div>
        <span className="cp-pts">
          {q.marks} {q.marks === 1 ? "pt" : "pts"}
        </span>
      </div>

      <div
        role="radiogroup"
        aria-label={q.question_text}
        className="cp-options"
      >
        {(q.options || []).map((opt, oIdx) => {
          const isSelected = selectedOption === oIdx;
          const isCorrectChoice =
            resultObj && resultObj.correct_answer === oIdx;
          const isWrongSelected =
            resultObj && isSelected && !resultObj.is_correct;

          let state = isSelected ? "selected" : "";
          if (resultObj) {
            if (isCorrectChoice) state = "correct";
            else if (isWrongSelected) state = "wrong";
            else state = "dim";
          }

          return (
            <button
              key={oIdx}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => onSelect(oIdx)}
              disabled={locked}
              className={`cp-opt ${state}`}
            >
              <span className="cp-letter">
                {String.fromCharCode(65 + oIdx)}
              </span>
              <span className="cp-opt-text">{opt}</span>
              {resultObj && isCorrectChoice && (
                <span className="cp-tag ok">
                  <Check size={14} /> Correct
                </span>
              )}
              {resultObj && isWrongSelected && (
                <span className="cp-tag bad">
                  <X size={14} /> Your answer
                </span>
              )}
            </button>
          );
        })}
      </div>
      {unanswered && (
        <div className="cp-unanswered">You didn't answer this question.</div>
      )}
    </div>
  );
}

/* ───────────── component ───────────── */

export default function CoursePlayer() {
  const { id } = useParams();
  const navigate = useNavigate();

  const token = localStorage.getItem("access_token");
  const currentUserId = localStorage.getItem("user_id");
  const userRole = localStorage.getItem("user_role");

  const [course, setCourse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Enrollment state
  const [enrolled, setEnrolled] = useState(false);
  const [enrolling, setEnrolling] = useState(false);

  // Navigation inside the player: section index (0, 1, ...) or "final" or "results"
  const [activeView, setActiveView] = useState(0);

  // Quiz answers & grading
  const [sectionAnswers, setSectionAnswers] = useState({});
  const [finalAnswers, setFinalAnswers] = useState({});
  const [grading, setGrading] = useState(false);
  const [gradeResult, setGradeResult] = useState(null);

  // UI state
  const [completed, setCompleted] = useState([]);
  const [outlineOpen, setOutlineOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    const loadCourse = async () => {
      try {
        const res = await fetch(`http://127.0.0.1:8000/courses/${id}`);
        if (!res.ok) {
          throw new Error("Course not found.");
        }
        const data = await res.json();

        // Restore saved progress + last viewed lesson (set together with the course)
        const saved = readProgress(currentUserId, id);
        const secs = data.sections || [];
        const fq = data.course_quiz || [];
        let start = 0;
        if (secs.length === 0 && fq.length > 0) {
          start = "final";
        } else if (typeof saved.last === "number" && saved.last < secs.length) {
          start = saved.last;
        } else if (saved.last === "final" && fq.length > 0) {
          start = "final";
        }
        setCompleted(Array.isArray(saved.completed) ? saved.completed : []);
        setActiveView(start);
        setCourse(data);

        // Check enrollment if logged in
        if (token) {
          const enrollRes = await fetch(
            `http://127.0.0.1:8000/courses/${id}/enrollment-status`,
            {
              headers: { Authorization: `Bearer ${token}` },
            },
          );
          if (enrollRes.ok) {
            const enrollData = await enrollRes.json();
            setEnrolled(enrollData.enrolled);
          }
        }
      } catch (err) {
        console.error("Error loading course:", err);
        setError(err.message || "Could not load course.");
      } finally {
        setLoading(false);
      }
    };

    loadCourse();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, token]);

  // Save progress whenever it changes
  useEffect(() => {
    if (!course) return;
    try {
      localStorage.setItem(
        storageKey(currentUserId, id),
        JSON.stringify({ completed, last: activeView }),
      );
    } catch {
      /* storage unavailable: progress just won't persist */
    }
  }, [completed, activeView, course, currentUserId, id]);

  // Jump to the top whenever the lesson changes
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [activeView]);

  // Close the submit dialog with Escape
  useEffect(() => {
    if (!confirmOpen) return;
    const onKey = (e) => e.key === "Escape" && setConfirmOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [confirmOpen]);

  const isCourseOwner =
    course &&
    currentUserId &&
    String(course.instructor?.id) === String(currentUserId);
  const canAccessContent = enrolled || isCourseOwner;

  const handleEnroll = async () => {
    if (!token) {
      navigate("/login");
      return;
    }

    setEnrolling(true);
    setError("");
    try {
      const res = await fetch(`http://127.0.0.1:8000/courses/${id}/enroll`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.ok || res.status === 400) {
        setEnrolled(true);
        if (res.ok) {
          setCourse((prev) => ({
            ...prev,
            enrolled_count: (prev.enrolled_count || 0) + 1,
          }));
        }
      } else if (res.status === 401) {
        localStorage.clear();
        navigate("/login");
      } else {
        const data = await res.json();
        setError(data.detail || "Could not enroll in this course.");
      }
    } catch (err) {
      console.error("Enrollment error:", err);
      setError("Could not connect to the server.");
    } finally {
      setEnrolling(false);
    }
  };

  const selectSectionAnswer = (sIdx, qIdx, optionIdx) => {
    if (gradeResult) return;
    setSectionAnswers((prev) => ({
      ...prev,
      [`${sIdx}-${qIdx}`]: optionIdx,
    }));
  };

  const selectFinalAnswer = (qIdx, optionIdx) => {
    if (gradeResult) return;
    setFinalAnswers((prev) => ({
      ...prev,
      [String(qIdx)]: optionIdx,
    }));
  };

  const sections = course?.sections || [];
  const finalQuiz = course?.course_quiz || [];

  const totalQuestions = course
    ? sections.reduce((sum, sec) => sum + (sec.quiz?.length || 0), 0) +
      finalQuiz.length
    : 0;

  const answeredCount =
    Object.keys(sectionAnswers).length + Object.keys(finalAnswers).length;

  const handleSubmitForGrading = async () => {
    if (!token) {
      navigate("/login");
      return;
    }

    setConfirmOpen(false);
    setGrading(true);
    setError("");
    try {
      const res = await fetch(`http://127.0.0.1:8000/courses/${id}/grade`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          section_answers: sectionAnswers,
          final_answers: finalAnswers,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setGradeResult(data);
        setActiveView("results");
        if (finalQuiz.length > 0) markComplete("final");
      } else {
        setError(data.detail || "Failed to grade submission.");
      }
    } catch (err) {
      console.error("Grading error:", err);
      setError("Could not connect to the server to grade your quizzes.");
    } finally {
      setGrading(false);
    }
  };

  const handleRetake = () => {
    setSectionAnswers({});
    setFinalAnswers({});
    setGradeResult(null);
    setActiveView(course.sections?.length > 0 ? 0 : "final");
  };

  /* ───── new UX helpers (frontend only) ───── */

  const goTo = (view) => {
    setActiveView(view);
    setOutlineOpen(false);
  };

  const markComplete = (item) =>
    setCompleted((prev) => (prev.includes(item) ? prev : [...prev, item]));

  const toggleComplete = (item) =>
    setCompleted((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item],
    );

  // Ask for confirmation if some questions are still unanswered
  const requestSubmit = () => {
    if (!token) {
      navigate("/login");
      return;
    }
    if (answeredCount < totalQuestions) {
      setConfirmOpen(true);
    } else {
      handleSubmitForGrading();
    }
  };

  const totalItems = sections.length + (finalQuiz.length > 0 ? 1 : 0);
  const completedValid = completed.filter(
    (c) =>
      (typeof c === "number" && c < sections.length) ||
      (c === "final" && finalQuiz.length > 0),
  );
  const percent = totalItems
    ? Math.round((completedValid.length / totalItems) * 100)
    : 0;

  const sectionAnswered = (sIdx) =>
    Object.keys(sectionAnswers).filter((k) => k.startsWith(`${sIdx}-`)).length;

  const sectionCorrect = (sIdx) =>
    (sections[sIdx]?.quiz || []).filter(
      (_, qIdx) =>
        gradeResult?.section_results?.[`${sIdx}-${qIdx}`]?.is_correct,
    ).length;

  const finalCorrect = finalQuiz.filter(
    (_, qIdx) => gradeResult?.final_results?.[String(qIdx)]?.is_correct,
  ).length;

  const continueFrom = (sIdx) => {
    markComplete(sIdx);
    if (sIdx < sections.length - 1) {
      goTo(sIdx + 1);
    } else if (finalQuiz.length > 0) {
      goTo("final");
    } else if (totalQuestions > 0 && !gradeResult) {
      requestSubmit();
    }
  };

  /* ───────────── render ───────────── */

  return (
    <div className="cp-root">
      <style>{css}</style>
      <Navbar />

      {loading ? (
        <main className="cp-main">
          <div className="cp-skel" style={{ height: 120, marginBottom: 20 }} />
          <div className="cp-layout">
            <div className="cp-skel" style={{ height: 420 }} />
            <div className="cp-skel" style={{ height: 320 }} />
          </div>
        </main>
      ) : error && !course ? (
        <main className="cp-main">
          <div className="cp-card cp-center">
            <h2 style={{ margin: "0 0 8px" }}>We couldn't open this course</h2>
            <p
              style={{ margin: "0 0 20px", color: "#dc2626", fontWeight: 600 }}
            >
              {error}
            </p>
            <Link to="/courses" className="cp-btn cp-btn-primary">
              <ChevronLeft size={18} /> Back to courses
            </Link>
          </div>
        </main>
      ) : !canAccessContent ? (
        /* ───── ENROLLMENT GATE (not enrolled) ───── */
        <main className="cp-main">
          <Link to="/courses" className="cp-back-link">
            <ChevronLeft size={18} /> Back to courses
          </Link>

          <div className="cp-gate">
            <div className="cp-gate-main">
              <div className="cp-hero">
                <h1>{course.title}</h1>
                <p>{course.description}</p>

                <div className="cp-chips">
                  <span className="cp-chip">
                    <Users size={16} /> {course.enrolled_count || 0} students
                    enrolled
                  </span>
                  <span className="cp-chip">
                    <BookOpen size={16} /> {sections.length}{" "}
                    {sections.length === 1 ? "section" : "sections"}
                  </span>
                  <span className="cp-chip">
                    <Target size={16} /> {course.pass_mark}% to pass
                  </span>
                </div>

                <div className="cp-instructor">
                  <div className="cp-avatar">
                    {course.instructor?.full_name?.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <div className="cp-instructor-label">Created by</div>
                    <Link to={`/instructors/${course.instructor?.id}`}>
                      {course.instructor?.full_name}
                    </Link>
                  </div>
                </div>
              </div>

              <div className="cp-card">
                <h2 className="cp-h2">What's in this course</h2>
                {sections.length === 0 ? (
                  <p className="cp-muted">No sections listed yet.</p>
                ) : (
                  <div className="cp-curriculum">
                    {sections.map((sec, idx) => (
                      <div key={idx} className="cp-curr-row">
                        <span className="cp-curr-title">
                          {idx + 1}. {sec.title || `Section ${idx + 1}`}
                        </span>
                        <span className="cp-muted-sm">
                          {sec.quiz?.length || 0} quiz{" "}
                          {sec.quiz?.length === 1 ? "question" : "questions"}
                        </span>
                      </div>
                    ))}
                    {finalQuiz.length > 0 && (
                      <div className="cp-curr-row final">
                        <span className="cp-curr-title">Final course exam</span>
                        <span className="cp-muted-sm">
                          {finalQuiz.length} questions
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            <aside className="cp-gate-side">
              <div className="cp-card cp-enroll">
                <div
                  className="cp-enroll-img"
                  style={{
                    backgroundImage: course.image_url
                      ? `url(${course.image_url})`
                      : "linear-gradient(135deg, #dbeafe, #7cb4ff)",
                  }}
                />
                <div className="cp-enroll-body">
                  <h2 className="cp-h2">Ready to start learning?</h2>
                  <ul className="cp-includes">
                    <li>
                      <BookOpen size={16} /> {sections.length} sections with
                      notes and quizzes
                    </li>
                    {finalQuiz.length > 0 && (
                      <li>
                        <Trophy size={16} /> A final exam to test what you
                        learned
                      </li>
                    )}
                    <li>
                      <Target size={16} /> Pass mark of {course.pass_mark}%
                    </li>
                  </ul>

                  {error && <p className="cp-inline-error">{error}</p>}

                  <button
                    type="button"
                    onClick={handleEnroll}
                    disabled={enrolling}
                    className="cp-btn cp-btn-primary cp-btn-block"
                  >
                    {enrolling
                      ? "Enrolling..."
                      : token
                        ? "Enroll & start course"
                        : "Log in to enroll"}
                  </button>
                </div>
              </div>
            </aside>
          </div>
        </main>
      ) : (
        /* ───── ACTIVE PLAYER (enrolled student / course owner) ───── */
        <>
          <header className="cp-header">
            <div className="cp-header-inner">
              <div className="cp-header-left">
                <Link
                  to="/courses"
                  className="cp-header-back"
                  aria-label="Back to courses"
                >
                  <ChevronLeft size={20} />
                </Link>
                <div className="cp-header-titles">
                  <h1 title={course.title}>{course.title}</h1>
                  <div className="cp-header-sub">
                    <span
                      className={`cp-badge ${isCourseOwner ? "owner" : "enrolled"}`}
                    >
                      {isCourseOwner ? "Instructor preview" : "Enrolled"}
                    </span>
                    <span>
                      by{" "}
                      <Link to={`/instructors/${course.instructor?.id}`}>
                        {course.instructor?.full_name}
                      </Link>
                    </span>
                  </div>
                </div>
              </div>

              <div className="cp-header-right">
                <div
                  className="cp-progress"
                  title={`${completedValid.length} of ${totalItems} completed`}
                >
                  <Ring value={percent} label={`${percent}%`} />
                  <span className="cp-progress-text">
                    Your progress
                    <small>
                      {completedValid.length} of {totalItems} done
                    </small>
                  </span>
                </div>

                {totalQuestions > 0 &&
                  (!gradeResult ? (
                    <button
                      type="button"
                      onClick={requestSubmit}
                      disabled={grading}
                      className="cp-btn cp-btn-light"
                    >
                      {grading
                        ? "Grading..."
                        : `Submit & grade (${answeredCount}/${totalQuestions})`}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => goTo("results")}
                      className="cp-btn cp-btn-light"
                    >
                      View score ({gradeResult.percentage}%)
                    </button>
                  ))}
              </div>
            </div>
            <div className="cp-header-bar" aria-hidden="true">
              <div style={{ width: `${percent}%` }} />
            </div>
          </header>

          <main className="cp-main">
            {error && (
              <div className="cp-alert" role="alert">
                {error}
              </div>
            )}

            <button
              type="button"
              className="cp-outline-toggle"
              onClick={() => setOutlineOpen((o) => !o)}
              aria-expanded={outlineOpen}
            >
              <span>Course content</span>
              <span className="cp-outline-toggle-right">
                {percent}% complete
                <ChevronDown
                  size={18}
                  style={{
                    transform: outlineOpen ? "rotate(180deg)" : "none",
                    transition: "transform 0.2s",
                  }}
                />
              </span>
            </button>

            <div className="cp-layout">
              {/* ───── lesson / exam / results ───── */}
              <section key={String(activeView)} className="cp-content cp-fade">
                {/* RESULTS */}
                {activeView === "results" && gradeResult && (
                  <>
                    <div className="cp-card cp-result-top">
                      <Ring
                        value={gradeResult.percentage}
                        size={132}
                        stroke={11}
                        color={gradeResult.passed ? "#16a34a" : "#dc2626"}
                        track="#e6edf8"
                        textColor="#0b1b3a"
                        fontSize={28}
                        label={`${gradeResult.percentage}%`}
                      />
                      <div className="cp-result-text">
                        <span
                          className={`cp-badge ${gradeResult.passed ? "pass" : "fail"}`}
                        >
                          {gradeResult.passed ? "Passed" : "Not passed yet"}
                        </span>
                        <h2>
                          {gradeResult.passed
                            ? "Well done, you passed this course"
                            : "You're close. Review and try again"}
                        </h2>
                        <p>
                          You earned <strong>{gradeResult.earned_marks}</strong>{" "}
                          out of <strong>{gradeResult.total_marks}</strong>{" "}
                          marks. The pass mark is {gradeResult.pass_mark}%.
                        </p>
                        <button
                          type="button"
                          onClick={handleRetake}
                          className="cp-btn cp-btn-ghost"
                        >
                          <RotateCcw size={16} /> Retake quizzes
                        </button>
                      </div>
                    </div>

                    <div className="cp-card">
                      <h3 className="cp-h2">Your results by section</h3>
                      <p className="cp-muted" style={{ marginTop: 0 }}>
                        Open any section to see which answers were right and
                        what the correct answer was.
                      </p>
                      <div className="cp-breakdown">
                        {sections.map((sec, sIdx) => {
                          const total = sec.quiz?.length || 0;
                          if (total === 0) return null;
                          const correct = sectionCorrect(sIdx);
                          return (
                            <button
                              key={sIdx}
                              type="button"
                              className="cp-break-row"
                              onClick={() => goTo(sIdx)}
                            >
                              <span className="cp-break-title">
                                {sIdx + 1}. {sec.title || `Section ${sIdx + 1}`}
                              </span>
                              <span className="cp-break-score">
                                {correct}/{total} correct
                              </span>
                              <span className="cp-break-bar">
                                <span
                                  style={{
                                    width: `${(correct / total) * 100}%`,
                                  }}
                                />
                              </span>
                              <ChevronRight size={18} color="#8a99b8" />
                            </button>
                          );
                        })}
                        {finalQuiz.length > 0 && (
                          <button
                            type="button"
                            className="cp-break-row"
                            onClick={() => goTo("final")}
                          >
                            <span className="cp-break-title">
                              Final course exam
                            </span>
                            <span className="cp-break-score">
                              {finalCorrect}/{finalQuiz.length} correct
                            </span>
                            <span className="cp-break-bar">
                              <span
                                style={{
                                  width: `${(finalCorrect / finalQuiz.length) * 100}%`,
                                }}
                              />
                            </span>
                            <ChevronRight size={18} color="#8a99b8" />
                          </button>
                        )}
                      </div>
                    </div>
                  </>
                )}

                {/* SECTION LESSON + QUIZ */}
                {typeof activeView === "number" && sections[activeView] && (
                  <>
                    <div className="cp-card cp-lesson">
                      <div className="cp-eyebrow-row">
                        <span className="cp-muted-sm">
                          Section {activeView + 1} of {sections.length}
                        </span>
                        {completed.includes(activeView) && (
                          <span className="cp-done-pill">
                            <Check size={14} /> Completed
                          </span>
                        )}
                      </div>
                      <h2 className="cp-lesson-title">
                        {sections[activeView].title ||
                          `Section ${activeView + 1}`}
                      </h2>
                      <div className="cp-lesson-body">
                        {sections[activeView].content ||
                          "No written notes for this section."}
                      </div>
                    </div>

                    {sections[activeView].quiz?.length > 0 && (
                      <div className="cp-card">
                        <div className="cp-quiz-head">
                          <h3 className="cp-h2" style={{ margin: 0 }}>
                            Check your understanding
                          </h3>
                          <span className="cp-muted-sm">
                            {sectionAnswered(activeView)}/
                            {sections[activeView].quiz.length} answered
                          </span>
                        </div>
                        {sections[activeView].quiz.map((q, qIdx) => {
                          const key = `${activeView}-${qIdx}`;
                          return (
                            <QuizQuestion
                              key={key}
                              q={q}
                              number={qIdx + 1}
                              total={sections[activeView].quiz.length}
                              selectedOption={sectionAnswers[key]}
                              resultObj={gradeResult?.section_results?.[key]}
                              locked={Boolean(gradeResult)}
                              onSelect={(optIdx) =>
                                selectSectionAnswer(activeView, qIdx, optIdx)
                              }
                            />
                          );
                        })}
                        {!gradeResult && (
                          <p
                            className="cp-muted-sm"
                            style={{ margin: "4px 0 0" }}
                          >
                            Your answers are graded when you submit the whole
                            course.
                          </p>
                        )}
                      </div>
                    )}

                    <div className="cp-nav">
                      <button
                        type="button"
                        disabled={activeView === 0}
                        onClick={() => goTo(activeView - 1)}
                        className="cp-btn cp-btn-ghost"
                      >
                        <ChevronLeft size={18} /> Previous
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleComplete(activeView)}
                        className="cp-btn cp-btn-text"
                      >
                        {completed.includes(activeView) ? (
                          <>
                            <CheckCircle2 size={18} color="#16a34a" /> Marked
                            complete
                          </>
                        ) : (
                          <>
                            <Circle size={18} /> Mark as complete
                          </>
                        )}
                      </button>

                      {activeView < sections.length - 1 ? (
                        <button
                          type="button"
                          onClick={() => continueFrom(activeView)}
                          className="cp-btn cp-btn-primary"
                        >
                          Complete & continue <ChevronRight size={18} />
                        </button>
                      ) : finalQuiz.length > 0 ? (
                        <button
                          type="button"
                          onClick={() => continueFrom(activeView)}
                          className="cp-btn cp-btn-primary"
                        >
                          Go to final exam <ChevronRight size={18} />
                        </button>
                      ) : totalQuestions > 0 && !gradeResult ? (
                        <button
                          type="button"
                          onClick={() => continueFrom(activeView)}
                          disabled={grading}
                          className="cp-btn cp-btn-primary"
                        >
                          {grading ? "Grading..." : "Finish & grade course"}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => markComplete(activeView)}
                          className="cp-btn cp-btn-primary"
                        >
                          Finish course <Check size={18} />
                        </button>
                      )}
                    </div>
                  </>
                )}

                {/* FINAL EXAM */}
                {activeView === "final" && (
                  <div className="cp-card">
                    <div style={{ marginBottom: 18 }}>
                      <span className="cp-muted-sm">Final assessment</span>
                      <h2
                        className="cp-lesson-title"
                        style={{ marginBottom: 6 }}
                      >
                        Final course exam
                      </h2>
                      <p className="cp-muted" style={{ margin: 0 }}>
                        Answer every question, then submit to get your score
                        against the {course.pass_mark}% pass mark.
                      </p>
                    </div>

                    {finalQuiz.map((q, qIdx) => {
                      const key = String(qIdx);
                      return (
                        <QuizQuestion
                          key={key}
                          q={q}
                          number={qIdx + 1}
                          total={finalQuiz.length}
                          selectedOption={finalAnswers[key]}
                          resultObj={gradeResult?.final_results?.[key]}
                          locked={Boolean(gradeResult)}
                          onSelect={(optIdx) => selectFinalAnswer(qIdx, optIdx)}
                        />
                      );
                    })}

                    <div className="cp-nav" style={{ marginTop: 20 }}>
                      {sections.length > 0 ? (
                        <button
                          type="button"
                          onClick={() => goTo(sections.length - 1)}
                          className="cp-btn cp-btn-ghost"
                        >
                          <ChevronLeft size={18} /> Back to last section
                        </button>
                      ) : (
                        <span />
                      )}

                      {!gradeResult ? (
                        <button
                          type="button"
                          onClick={requestSubmit}
                          disabled={grading}
                          className="cp-btn cp-btn-primary"
                        >
                          {grading ? "Grading..." : "Submit all & get my grade"}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => goTo("results")}
                          className="cp-btn cp-btn-primary"
                        >
                          View grade report
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </section>

              {/* ───── course content sidebar ───── */}
              <aside className={`cp-aside ${outlineOpen ? "open" : ""}`}>
                <div className="cp-card cp-outline">
                  <div className="cp-outline-head">
                    <h3>Course content</h3>
                    <span>{percent}% complete</span>
                  </div>

                  <div className="cp-side-list">
                    {sections.map((sec, sIdx) => {
                      const isActive = activeView === sIdx;
                      const done = completed.includes(sIdx);
                      const qCount = sec.quiz?.length || 0;
                      return (
                        <button
                          key={sIdx}
                          type="button"
                          onClick={() => goTo(sIdx)}
                          aria-current={isActive ? "page" : undefined}
                          className={`cp-side-item ${isActive ? "active" : ""}`}
                        >
                          <span className="cp-side-check">
                            {done ? (
                              <CheckCircle2 size={20} color="#16a34a" />
                            ) : (
                              <Circle size={20} color="#b6c2d9" />
                            )}
                          </span>
                          <span className="cp-side-text">
                            <span className="cp-side-title">
                              {sIdx + 1}. {sec.title || `Section ${sIdx + 1}`}
                            </span>
                            {qCount > 0 && (
                              <span className="cp-side-meta">
                                {gradeResult
                                  ? `${sectionCorrect(sIdx)}/${qCount} correct`
                                  : `${sectionAnswered(sIdx)}/${qCount} questions answered`}
                              </span>
                            )}
                          </span>
                        </button>
                      );
                    })}

                    {finalQuiz.length > 0 && (
                      <button
                        type="button"
                        onClick={() => goTo("final")}
                        aria-current={
                          activeView === "final" ? "page" : undefined
                        }
                        className={`cp-side-item ${activeView === "final" ? "active" : ""}`}
                      >
                        <span className="cp-side-check">
                          {completed.includes("final") ? (
                            <CheckCircle2 size={20} color="#16a34a" />
                          ) : (
                            <Circle size={20} color="#b6c2d9" />
                          )}
                        </span>
                        <span className="cp-side-text">
                          <span className="cp-side-title">
                            Final course exam
                          </span>
                          <span className="cp-side-meta">
                            {gradeResult
                              ? `${finalCorrect}/${finalQuiz.length} correct`
                              : `${Object.keys(finalAnswers).length}/${finalQuiz.length} questions answered`}
                          </span>
                        </span>
                      </button>
                    )}

                    {gradeResult && (
                      <button
                        type="button"
                        onClick={() => goTo("results")}
                        aria-current={
                          activeView === "results" ? "page" : undefined
                        }
                        className={`cp-side-item result ${activeView === "results" ? "active" : ""}`}
                      >
                        <span className="cp-side-check">
                          <Trophy
                            size={20}
                            color={gradeResult.passed ? "#16a34a" : "#dc2626"}
                          />
                        </span>
                        <span className="cp-side-text">
                          <span className="cp-side-title">Grade report</span>
                          <span className="cp-side-meta">
                            {gradeResult.percentage}%{" "}
                            {gradeResult.passed ? "(passed)" : "(not passed)"}
                          </span>
                        </span>
                      </button>
                    )}
                  </div>
                </div>
              </aside>
            </div>
          </main>
        </>
      )}

      {/* ───── submit confirmation ───── */}
      {confirmOpen && (
        <div className="cp-overlay" onClick={() => setConfirmOpen(false)}>
          <div
            className="cp-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="cp-confirm-title"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 id="cp-confirm-title">Submit with unanswered questions?</h3>
            <p>
              You've answered <strong>{answeredCount}</strong> of{" "}
              <strong>{totalQuestions}</strong> questions. Anything left blank
              will be marked incorrect, and answers can't be changed after
              grading unless you retake.
            </p>
            <div className="cp-modal-actions">
              <button
                type="button"
                className="cp-btn cp-btn-ghost"
                onClick={() => setConfirmOpen(false)}
                autoFocus
              >
                Keep reviewing
              </button>
              <button
                type="button"
                className="cp-btn cp-btn-primary"
                onClick={handleSubmitForGrading}
              >
                Submit anyway
              </button>
            </div>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}

/* ───────────── styles ───────────── */

const css = `
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');

.cp-root, .cp-root * { box-sizing: border-box; }
.cp-root {
  min-height: 100vh; display: flex; flex-direction: column;
  background: #f3f6fb; color: #0f172a;
  font-family: 'Plus Jakarta Sans', system-ui, sans-serif;
}
.cp-main { flex: 1; width: 100%; max-width: 1240px; margin: 0 auto; padding: 28px clamp(16px, 4vw, 36px) 72px; }
.cp-center { text-align: center; padding: 56px 24px; }

/* cards + type */
.cp-card {
  background: #fff; border: 1px solid #e3eaf5; border-radius: 16px;
  padding: clamp(18px, 3vw, 28px); box-shadow: 0 2px 10px rgba(15,35,80,0.04);
}
.cp-h2 { margin: 0 0 14px; font-size: 18px; font-weight: 800; color: #0b1b3a; letter-spacing: -0.01em; }
.cp-muted { color: #5b6b86; font-size: 15px; line-height: 1.6; }
.cp-muted-sm { color: #6b7a99; font-size: 13px; font-weight: 600; }

/* buttons */
.cp-btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 8px;
  padding: 12px 20px; border-radius: 12px; border: 1.5px solid transparent;
  font: inherit; font-size: 14px; font-weight: 700; cursor: pointer; text-decoration: none;
  transition: transform .2s ease, background .2s ease, box-shadow .2s ease, border-color .2s ease;
}
.cp-btn:focus-visible, .cp-opt:focus-visible, .cp-side-item:focus-visible, .cp-break-row:focus-visible {
  outline: 3px solid #5fb0ff; outline-offset: 2px;
}
.cp-btn:disabled { opacity: .5; cursor: not-allowed; transform: none !important; box-shadow: none !important; }
.cp-btn-primary { background: #0a66e6; color: #fff; box-shadow: 0 6px 16px rgba(10,102,230,.3); }
.cp-btn-primary:not(:disabled):hover { background: #0857c7; transform: translateY(-2px); box-shadow: 0 10px 22px rgba(10,102,230,.38); }
.cp-btn-ghost { background: #fff; color: #0b1b3a; border-color: #cfd9ec; }
.cp-btn-ghost:not(:disabled):hover { border-color: #0a66e6; color: #0a66e6; }
.cp-btn-text { background: transparent; color: #33466b; padding-inline: 12px; }
.cp-btn-text:hover { background: #eaf1fd; }
.cp-btn-light { background: #fff; color: #0a3fa8; }
.cp-btn-light:not(:disabled):hover { background: #e8f1ff; transform: translateY(-2px); }
.cp-btn-block { width: 100%; padding: 15px; font-size: 15px; }

.cp-back-link {
  display: inline-flex; align-items: center; gap: 4px; margin-bottom: 18px;
  color: #0a66e6; font-weight: 700; font-size: 14px; text-decoration: none;
}
.cp-back-link:hover { text-decoration: underline; }

.cp-alert {
  padding: 12px 16px; border-radius: 12px; margin-bottom: 18px;
  background: #fef2f2; border: 1px solid #fecaca; color: #b42323; font-weight: 600; font-size: 14px;
}
.cp-inline-error { color: #dc2626; font-size: 14px; font-weight: 600; margin: 0 0 12px; }

/* ---------- enrollment gate ---------- */
.cp-gate { display: grid; grid-template-columns: minmax(0, 1fr) 360px; gap: 28px; align-items: start; }
.cp-gate-main { display: flex; flex-direction: column; gap: 22px; min-width: 0; }
.cp-hero {
  padding: clamp(24px, 4vw, 40px); border-radius: 20px; color: #fff;
  background: linear-gradient(135deg, #0a2a6b 0%, #0a4bb8 60%, #1a82ff 100%);
  box-shadow: 0 20px 50px rgba(10,60,160,.25);
}
.cp-hero h1 { margin: 0 0 12px; font-size: clamp(26px, 4vw, 38px); font-weight: 800; letter-spacing: -0.02em; line-height: 1.15; }
.cp-hero p { margin: 0 0 20px; color: rgba(255,255,255,.88); line-height: 1.7; font-size: 16px; max-width: 62ch; }
.cp-chips { display: flex; flex-wrap: wrap; gap: 10px; margin-bottom: 24px; }
.cp-chip {
  display: inline-flex; align-items: center; gap: 7px; padding: 8px 14px; border-radius: 999px;
  background: rgba(255,255,255,.14); border: 1px solid rgba(255,255,255,.25);
  font-size: 13px; font-weight: 600;
}
.cp-instructor { display: flex; align-items: center; gap: 12px; }
.cp-avatar {
  width: 42px; height: 42px; border-radius: 50%; background: #fff; color: #0a4bb8;
  display: flex; align-items: center; justify-content: center; font-weight: 800;
}
.cp-instructor-label { font-size: 12px; color: rgba(255,255,255,.7); }
.cp-instructor a { color: #fff; font-weight: 700; text-decoration: none; }
.cp-instructor a:hover { text-decoration: underline; }

.cp-curriculum { display: flex; flex-direction: column; gap: 10px; }
.cp-curr-row {
  display: flex; justify-content: space-between; align-items: center; gap: 12px;
  padding: 14px 16px; border-radius: 12px; background: #f6f9ff; border: 1px solid #e3eaf5;
}
.cp-curr-row.final { background: #eaf2ff; border-color: #bcd5fb; }
.cp-curr-title { font-weight: 700; font-size: 15px; }

.cp-gate-side { position: sticky; top: 20px; }
.cp-enroll { padding: 0; overflow: hidden; box-shadow: 0 16px 44px rgba(15,35,80,.12); }
.cp-enroll-img { height: 190px; background-size: cover; background-position: center; }
.cp-enroll-body { padding: 24px; }
.cp-includes { list-style: none; padding: 0; margin: 0 0 20px; display: flex; flex-direction: column; gap: 12px; }
.cp-includes li { display: flex; align-items: center; gap: 10px; font-size: 14px; color: #33466b; font-weight: 500; }
.cp-includes svg { color: #0a66e6; flex-shrink: 0; }

/* ---------- player header ---------- */
.cp-header { position: sticky; top: 0; z-index: 30; background: #0a1f4d; color: #fff; box-shadow: 0 4px 20px rgba(5,20,60,.25); }
.cp-header-inner {
  max-width: 1240px; margin: 0 auto; padding: 14px clamp(16px, 4vw, 36px);
  display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap;
}
.cp-header-left { display: flex; align-items: center; gap: 14px; min-width: 0; flex: 1 1 280px; }
.cp-header-back {
  width: 38px; height: 38px; border-radius: 10px; flex-shrink: 0;
  display: flex; align-items: center; justify-content: center; color: #fff;
  background: rgba(255,255,255,.1); transition: background .2s;
}
.cp-header-back:hover { background: rgba(255,255,255,.2); }
.cp-header-titles { min-width: 0; }
.cp-header-titles h1 {
  margin: 0; font-size: 18px; font-weight: 800; letter-spacing: -0.01em;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.cp-header-sub { display: flex; align-items: center; gap: 10px; margin-top: 4px; font-size: 13px; color: rgba(255,255,255,.75); flex-wrap: wrap; }
.cp-header-sub a { color: #bcd9ff; text-decoration: none; font-weight: 600; }
.cp-header-sub a:hover { text-decoration: underline; }
.cp-header-right { display: flex; align-items: center; gap: 18px; flex-wrap: wrap; }
.cp-progress { display: flex; align-items: center; gap: 10px; }
.cp-progress-text { display: flex; flex-direction: column; font-size: 13px; font-weight: 700; line-height: 1.3; }
.cp-progress-text small { font-weight: 500; color: rgba(255,255,255,.7); font-size: 12px; }
.cp-header-bar { height: 3px; background: rgba(255,255,255,.12); }
.cp-header-bar > div { height: 100%; background: linear-gradient(90deg, #1a82ff, #6fc0ff); transition: width .6s cubic-bezier(.2,.7,.2,1); }

.cp-badge {
  display: inline-block; padding: 3px 10px; border-radius: 999px; font-size: 12px; font-weight: 700;
}
.cp-badge.enrolled { background: rgba(74,222,128,.18); color: #8ff0b4; }
.cp-badge.owner { background: rgba(251,191,36,.2); color: #fcd980; }
.cp-badge.pass { background: #dcfce7; color: #166534; }
.cp-badge.fail { background: #fee2e2; color: #991b1b; }

/* ---------- layout ---------- */
.cp-layout { display: grid; grid-template-columns: minmax(0, 1fr) 340px; gap: 24px; align-items: start; }
.cp-content { display: flex; flex-direction: column; gap: 20px; min-width: 0; }
.cp-aside { position: sticky; top: 92px; }
.cp-outline { padding: 0; overflow: hidden; }
.cp-outline-head {
  display: flex; justify-content: space-between; align-items: baseline;
  padding: 18px 20px 14px; border-bottom: 1px solid #e9eef8;
}
.cp-outline-head h3 { margin: 0; font-size: 16px; font-weight: 800; }
.cp-outline-head span { font-size: 12px; color: #6b7a99; font-weight: 600; }
.cp-side-list { display: flex; flex-direction: column; padding: 8px; max-height: calc(100vh - 220px); overflow-y: auto; }
.cp-side-item {
  display: flex; align-items: flex-start; gap: 12px; width: 100%;
  padding: 12px; border: 0; border-radius: 12px; background: transparent;
  text-align: left; font: inherit; cursor: pointer; color: #1c2b4a;
  transition: background .15s ease;
}
.cp-side-item:hover { background: #f1f6ff; }
.cp-side-item.active { background: #e6f0ff; box-shadow: inset 3px 0 0 #0a66e6; }
.cp-side-item.result { margin-top: 4px; }
.cp-side-check { padding-top: 1px; flex-shrink: 0; }
.cp-side-text { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
.cp-side-title { font-size: 14px; font-weight: 700; line-height: 1.35; }
.cp-side-meta { font-size: 12px; color: #6b7a99; font-weight: 500; }

.cp-outline-toggle {
  display: none; width: 100%; margin-bottom: 16px; padding: 14px 16px;
  border-radius: 14px; border: 1px solid #d5e0f2; background: #fff;
  font: inherit; font-weight: 700; font-size: 14px; color: #0b1b3a; cursor: pointer;
  align-items: center; justify-content: space-between;
}
.cp-outline-toggle-right { display: inline-flex; align-items: center; gap: 8px; color: #6b7a99; font-size: 13px; }

/* ---------- lesson ---------- */
.cp-eyebrow-row { display: flex; justify-content: space-between; align-items: center; gap: 12px; }
.cp-done-pill {
  display: inline-flex; align-items: center; gap: 4px; padding: 3px 10px; border-radius: 999px;
  background: #dcfce7; color: #166534; font-size: 12px; font-weight: 700;
}
.cp-lesson-title { margin: 8px 0 18px; font-size: clamp(22px, 3vw, 28px); font-weight: 800; letter-spacing: -0.02em; line-height: 1.2; }
.cp-lesson-body { color: #2a3b5c; line-height: 1.85; font-size: 16.5px; white-space: pre-wrap; max-width: 72ch; }

.cp-nav { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; }

/* ---------- quiz ---------- */
.cp-quiz-head { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 18px; flex-wrap: wrap; }
.cp-question { padding: 20px; border-radius: 14px; background: #f7faff; border: 1px solid #e3eaf5; margin-bottom: 16px; }
.cp-q-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 14px; margin-bottom: 16px; }
.cp-q-count { font-size: 12px; font-weight: 700; color: #6b7a99; margin-bottom: 5px; }
.cp-q-text { font-size: 16px; font-weight: 700; color: #0b1b3a; line-height: 1.5; }
.cp-pts { padding: 3px 10px; border-radius: 999px; background: #e6f0ff; color: #0a56c2; font-size: 12px; font-weight: 700; flex-shrink: 0; }
.cp-options { display: grid; gap: 10px; }
.cp-opt {
  display: flex; align-items: center; gap: 12px; width: 100%;
  padding: 13px 14px; border-radius: 12px; border: 1.5px solid #dde6f4; background: #fff;
  text-align: left; font: inherit; font-size: 15px; color: #0f172a; cursor: pointer;
  transition: border-color .15s ease, background .15s ease, transform .15s ease;
}
.cp-opt:not(:disabled):hover { border-color: #7fb0f5; background: #f4f9ff; transform: translateX(2px); }
.cp-opt:disabled { cursor: default; }
.cp-letter {
  width: 28px; height: 28px; border-radius: 50%; flex-shrink: 0; background: #eef3fb; color: #4a5c80;
  display: flex; align-items: center; justify-content: center; font-size: 13px; font-weight: 800;
  transition: background .15s, color .15s;
}
.cp-opt-text { flex: 1; line-height: 1.45; }
.cp-opt.selected { border-color: #0a66e6; background: #eaf2ff; font-weight: 600; }
.cp-opt.selected .cp-letter { background: #0a66e6; color: #fff; }
.cp-opt.correct { border-color: #16a34a; background: #f0fdf4; color: #14532d; font-weight: 600; }
.cp-opt.correct .cp-letter { background: #16a34a; color: #fff; }
.cp-opt.wrong { border-color: #dc2626; background: #fef2f2; color: #7f1d1d; font-weight: 600; }
.cp-opt.wrong .cp-letter { background: #dc2626; color: #fff; }
.cp-opt.dim { opacity: .65; }
.cp-tag { display: inline-flex; align-items: center; gap: 4px; font-size: 12px; font-weight: 700; white-space: nowrap; }
.cp-tag.ok { color: #16a34a; }
.cp-tag.bad { color: #dc2626; }
.cp-unanswered { margin-top: 12px; font-size: 13px; font-weight: 600; color: #b45309; }

/* ---------- results ---------- */
.cp-result-top { display: flex; align-items: center; gap: 28px; flex-wrap: wrap; }
.cp-result-text { flex: 1 1 280px; }
.cp-result-text h2 { margin: 10px 0 8px; font-size: 24px; font-weight: 800; letter-spacing: -0.02em; }
.cp-result-text p { margin: 0 0 18px; color: #4a5c80; line-height: 1.6; }
.cp-breakdown { display: flex; flex-direction: column; gap: 10px; }
.cp-break-row {
  display: grid; grid-template-columns: minmax(0, 1fr) auto 90px 20px; align-items: center; gap: 14px;
  width: 100%; padding: 14px 16px; border-radius: 12px; border: 1px solid #e3eaf5; background: #f7faff;
  font: inherit; text-align: left; cursor: pointer; transition: border-color .15s, background .15s;
}
.cp-break-row:hover { border-color: #7fb0f5; background: #eef5ff; }
.cp-break-title { font-weight: 700; font-size: 14px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.cp-break-score { font-size: 13px; color: #4a5c80; font-weight: 600; white-space: nowrap; }
.cp-break-bar { height: 7px; border-radius: 999px; background: #dde6f4; overflow: hidden; }
.cp-break-bar > span { display: block; height: 100%; background: #16a34a; border-radius: 999px; }

/* ---------- modal ---------- */
.cp-overlay {
  position: fixed; inset: 0; z-index: 100; background: rgba(5,15,45,.55);
  display: flex; align-items: center; justify-content: center; padding: 20px;
  animation: cp-fade-in .2s ease;
}
.cp-modal {
  width: 100%; max-width: 440px; background: #fff; border-radius: 20px; padding: 28px;
  box-shadow: 0 30px 80px rgba(5,15,45,.4); animation: cp-pop .25s cubic-bezier(.2,.7,.2,1);
}
.cp-modal h3 { margin: 0 0 10px; font-size: 20px; font-weight: 800; }
.cp-modal p { margin: 0 0 22px; color: #4a5c80; line-height: 1.65; font-size: 15px; }
.cp-modal-actions { display: flex; justify-content: flex-end; gap: 10px; flex-wrap: wrap; }

/* ---------- loading skeleton ---------- */
.cp-skel {
  border-radius: 16px;
  background: linear-gradient(100deg, #e9eff9 30%, #f6f9fe 50%, #e9eff9 70%);
  background-size: 300% 100%; animation: cp-shimmer 1.4s infinite linear;
}

/* ---------- motion ---------- */
.cp-fade { animation: cp-up .35s cubic-bezier(.2,.7,.2,1) both; }
@keyframes cp-up { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }
@keyframes cp-fade-in { from { opacity: 0; } to { opacity: 1; } }
@keyframes cp-pop { from { opacity: 0; transform: scale(.96) translateY(8px); } to { opacity: 1; transform: none; } }
@keyframes cp-shimmer { from { background-position: 100% 0; } to { background-position: -100% 0; } }

/* ---------- responsive ---------- */
@media (max-width: 1000px) {
  .cp-layout { grid-template-columns: 1fr; }
  .cp-outline-toggle { display: flex; }
  .cp-aside { display: none; position: static; order: -1; }
  .cp-aside.open { display: block; }
  .cp-side-list { max-height: 60vh; }
  .cp-gate { grid-template-columns: 1fr; }
  .cp-gate-side { position: static; order: -1; }
  .cp-header { position: static; }
}
@media (max-width: 560px) {
  .cp-break-row { grid-template-columns: minmax(0, 1fr) auto 20px; }
  .cp-break-bar { display: none; }
  .cp-nav .cp-btn { flex: 1 1 100%; }
  .cp-header-right { width: 100%; justify-content: space-between; }
  .cp-modal-actions .cp-btn { flex: 1; }
}
@media (prefers-reduced-motion: reduce) {
  .cp-fade, .cp-overlay, .cp-modal, .cp-skel { animation: none; }
  .cp-btn, .cp-opt, .cp-side-item, .cp-header-bar > div { transition: none; }
}
`;

