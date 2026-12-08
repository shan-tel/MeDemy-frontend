import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Navbar from "./Navbar.jsx";
import Footer from "./Footer.jsx";
import "./InstructorProfile.css";

const API = "http://127.0.0.1:8000";

const clean = (v) => {
  const t = v == null ? "" : String(v).trim();
  return t && !["undefined", "null", "none", "nan"].includes(t.toLowerCase())
    ? t
    : "";
};
const initials = (name) =>
  clean(name)
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase() || "IN";

export default function InstructorProfile() {
  const { id } = useParams();
  const [person, setPerson] = useState(null);
  const [courses, setCourses] = useState([]);
  const [state, setState] = useState("loading"); // loading | ok | missing | error
  const [imgBroken, setImgBroken] = useState(false);

  useEffect(() => {
    let off = false;
    (async () => {
      setState("loading");
      try {
        // same public endpoints the Instructors and Courses pages already use
        const [pRes, cRes] = await Promise.all([
          fetch(`${API}/users/instructors`),
          fetch(`${API}/courses/`),
        ]);
        if (!pRes.ok) throw new Error("profile");
        const people = await pRes.json();
        const found = (Array.isArray(people) ? people : []).find(
          (p) => String(p.id) === String(id),
        );
        const all = cRes.ok ? await cRes.json() : [];
        if (off) return;
        if (!found) return setState("missing");
        setPerson(found);
        setCourses(
          (Array.isArray(all) ? all : []).filter(
            (c) => String(c.instructor_id) === String(id),
          ),
        );
        setState("ok");
      } catch {
        if (!off) setState("error");
      }
    })();
    return () => {
      off = true;
    };
  }, [id]);

  const name =
    clean(person?.full_name) || clean(person?.username) || "Instructor";
  const title = clean(person?.official_title) || "Instructor";
  const picture = clean(person?.profile_picture);
  const totalSections = useMemo(
    () => courses.reduce((n, c) => n + (Number(c.sections_count) || 0), 0),
    [courses],
  );

  return (
    <div className="ip">
      <Navbar />
      <main className="ip-main">
        <Link to="/instructors" className="ip-back">
          ← All instructors
        </Link>

        {state === "loading" && (
          <div className="ip-card ip-skel" aria-busy="true" />
        )}

        {state === "error" && (
          <div className="ip-card ip-msg">
            Could not connect to the server. Please try again.
          </div>
        )}

        {state === "missing" && (
          <div className="ip-card ip-msg">
            This instructor could not be found.
          </div>
        )}

        {state === "ok" && (
          <>
            <section className="ip-card ip-head">
              <span className="ip-avatar">
                {picture && !imgBroken ? (
                  <img
                    src={picture}
                    alt=""
                    onError={() => setImgBroken(true)}
                  />
                ) : (
                  initials(name)
                )}
              </span>
              <div>
                <h1>{name}</h1>
                <p className="ip-title">{title}</p>
                <div className="ip-stats">
                  <span>
                    <b>{courses.length}</b>{" "}
                    {courses.length === 1 ? "course" : "courses"}
                  </span>
                  <span>
                    <b>{totalSections}</b> sections
                  </span>
                </div>
              </div>
            </section>

            <h2 className="ip-h2">Courses by {name.split(" ")[0]}</h2>
            {courses.length === 0 ? (
              <div className="ip-card ip-msg">No courses published yet.</div>
            ) : (
              <div className="ip-grid">
                {courses.map((c) => (
                  <Link
                    key={c.id}
                    to={`/courses/${c.id}`}
                    className="ip-course"
                  >
                    <div
                      className="ip-thumb"
                      style={
                        c.image || c.image_url
                          ? {
                              backgroundImage: `url(${c.image || c.image_url})`,
                            }
                          : undefined
                      }
                    />
                    <div className="ip-course-body">
                      <strong>{c.title || "Untitled course"}</strong>
                      <span>{Number(c.sections_count) || 0} sections</span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </>
        )}
      </main>
      <Footer />
    </div>
  );
}
