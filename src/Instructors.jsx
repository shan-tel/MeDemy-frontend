import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import Navbar from "./Navbar.jsx";
import Footer from "./Footer.jsx";
import myBackground from "./assets/login-bg.png";
import "./Instructors.css";

/* ------------------------------------------------------------------ */
/* Icons                                                               */
/* ------------------------------------------------------------------ */

const ICONS = {
  search: "M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16ZM21 21l-4.3-4.3",
  x: "M6 6l12 12M18 6 6 18",
  left: "m15 6-6 6 6 6",
  right: "m9 6 6 6-6 6",
  book: "M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2V5Zm2 14h13M8 7h7",
  users:
    "M16 19v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1M9.5 10a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM21 19v-1a4 4 0 0 0-3-3.87M15.5 3.13a3.5 3.5 0 0 1 0 6.74",
  arrow: "M5 12h14M13 6l6 6-6 6",
  alert:
    "M12 8v5M12 17h.01M10.3 3.9 2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z",
  refresh: "M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7",
  cap: "M2 9l10-5 10 5-10 5L2 9Zm4 2.5V16c0 1.4 2.7 3 6 3s6-1.6 6-3v-4.5",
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
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

// Initials when the instructor has no profile picture yet
const getInitials = (name) => {
  if (!name) return "IN";
  return (
    name
      .split(" ")
      .filter(Boolean)
      .map((word) => word[0])
      .join("")
      .toUpperCase()
      .slice(0, 2) || "IN"
  );
};

const AVATAR_GRADIENTS = [
  "linear-gradient(135deg, #818cf8, #4f46e5)",
  "linear-gradient(135deg, #38bdf8, #2563eb)",
  "linear-gradient(135deg, #34d399, #059669)",
  "linear-gradient(135deg, #f472b6, #db2777)",
  "linear-gradient(135deg, #fbbf24, #d97706)",
  "linear-gradient(135deg, #a78bfa, #7c3aed)",
];

// Same name always gets the same colour
const gradientFor = (name = "") => {
  let hash = 0;
  for (let i = 0; i < name.length; i++)
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  return AVATAR_GRADIENTS[hash % AVATAR_GRADIENTS.length];
};

// 7 slots max: 1 2 3 4 5 … 20  |  1 … 8 9 10 … 20  |  1 … 16 17 18 19 20
const getPageItems = (current, total) => {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  if (current <= 4) return [1, 2, 3, 4, 5, "gap-end", total];
  if (current >= total - 3)
    return [1, "gap-start", total - 4, total - 3, total - 2, total - 1, total];
  return [1, "gap-start", current - 1, current, current + 1, "gap-end", total];
};

const PAGE_SIZES = [8, 12, 24, 48];
const SORTS = [
  { id: "default", label: "Recommended" },
  { id: "name", label: "Name (A–Z)" },
  { id: "students", label: "Most students" },
  { id: "courses", label: "Most courses" },
];

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

export default function Instructors() {
  const [instructors, setInstructors] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [sort, setSort] = useState("default");
  const [pageSize, setPageSize] = useState(12);
  const [page, setPage] = useState(1);

  const listRef = useRef(null);
  const searchRef = useRef(null);

  // Same endpoint and behaviour as before
  const fetchInstructors = useCallback(async () => {
    setIsLoading(true);
    setLoadError("");
    try {
      const response = await fetch("http://127.0.0.1:8000/users/instructors");
      if (response.ok) {
        const data = await response.json();
        setInstructors(Array.isArray(data) ? data : []);
      } else {
        console.error("Failed to load instructors catalog");
        setLoadError("We couldn't load the instructors right now.");
      }
    } catch (error) {
      console.error("Network error connecting to FastAPI:", error);
      setLoadError("Could not connect to the server.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchInstructors();
  }, [fetchInstructors]);

  // Press "/" anywhere to jump to the search box
  useEffect(() => {
    const onKey = (e) => {
      const tag = (e.target?.tagName || "").toLowerCase();
      if (
        e.key === "/" &&
        tag !== "input" &&
        tag !== "textarea" &&
        tag !== "select"
      ) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Clean, null-safe copy of every instructor (one place to guard bad data)
  const people = useMemo(
    () =>
      instructors.map((p, i) => {
        const courseTitles = Array.isArray(p.course_titles)
          ? p.course_titles
          : [];
        const name = p.full_name || "Instructor";
        const title = p.official_title || "";
        return {
          key: p.id ?? `row-${i}`,
          id: p.id,
          name,
          title,
          picture: p.profile_picture || "",
          courseTitles,
          courses: Number(p.courses_count ?? courseTitles.length) || 0,
          students: Number(p.students_count) || 0,
          searchText:
            `${name} ${title} ${courseTitles.join(" ")}`.toLowerCase(),
        };
      }),
    [instructors],
  );

  // Search by name, official title, or any course they teach
  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return q ? people.filter((p) => p.searchText.includes(q)) : people;
  }, [people, searchQuery]);

  const sorted = useMemo(() => {
    const list = [...filtered];
    if (sort === "name") list.sort((a, b) => a.name.localeCompare(b.name));
    if (sort === "students") list.sort((a, b) => b.students - a.students);
    if (sort === "courses") list.sort((a, b) => b.courses - a.courses);
    return list;
  }, [filtered, sort]);

  // Pagination
  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const startIdx = (currentPage - 1) * pageSize;
  const visible = sorted.slice(startIdx, startIdx + pageSize);
  const showingFrom = sorted.length ? startIdx + 1 : 0;
  const showingTo = startIdx + visible.length;

  const goToPage = (p) => {
    const next = Math.min(Math.max(p, 1), totalPages);
    if (next === currentPage) return;
    setPage(next);
    listRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const onSearch = (value) => {
    setSearchQuery(value);
    setPage(1);
  };

  // Totals for the hero chips
  const totalCourses = people.reduce((s, p) => s + p.courses, 0);
  const totalStudents = people.reduce((s, p) => s + p.students, 0);

  const hasQuery = searchQuery.trim().length > 0;

  return (
    <div className="ins">
      {/* HERO & SEARCH */}
      <header
        className="ins-hero"
        style={{ backgroundImage: `url(${myBackground})` }}
      >
        <div className="ins-hero-nav">
          <Navbar />
        </div>

        <div className="ins-hero-body">
          <span className="ins-eyebrow">
            <Icon name="cap" size={14} /> Our teaching community
          </span>
          <h1>Meet Our Instructors</h1>
          <p>Learn from people who have built the things they teach.</p>

          <div className="ins-search">
            <Icon name="search" size={18} />
            <input
              ref={searchRef}
              type="text"
              placeholder="Search by instructor name, specialty, or course..."
              value={searchQuery}
              onChange={(e) => onSearch(e.target.value)}
              aria-label="Search instructors"
            />
            {hasQuery ? (
              <button
                type="button"
                className="ins-search-clear"
                onClick={() => onSearch("")}
                aria-label="Clear search"
              >
                <Icon name="x" size={14} stroke={2.4} />
              </button>
            ) : (
              <kbd aria-hidden="true">/</kbd>
            )}
          </div>

          {!isLoading && !loadError && people.length > 0 && (
            <div className="ins-chips">
              <span className="ins-chip">
                <b>{people.length.toLocaleString()}</b> Instructors
              </span>
              <span className="ins-chip">
                <b>{totalCourses.toLocaleString()}</b> Courses
              </span>
              <span className="ins-chip">
                <b>{totalStudents.toLocaleString()}</b> Students
              </span>
            </div>
          )}
        </div>
      </header>

      {/* LIST */}
      <section className="ins-section" ref={listRef}>
        <div className="ins-wrap">
          {/* Toolbar */}
          {!loadError && (isLoading || people.length > 0) && (
            <div className="ins-toolbar">
              <div className="ins-count" aria-live="polite">
                {isLoading ? (
                  <span
                    className="ins-skel"
                    style={{ width: 140, height: 16 }}
                  />
                ) : hasQuery ? (
                  <>
                    <b>{sorted.length}</b>{" "}
                    {sorted.length === 1 ? "result" : "results"} for “
                    {searchQuery.trim()}”
                  </>
                ) : (
                  <>
                    <b>{sorted.length}</b>{" "}
                    {sorted.length === 1 ? "instructor" : "instructors"}
                  </>
                )}
              </div>

              <div className="ins-controls">
                <label className="ins-select">
                  <span>Sort by</span>
                  <select
                    value={sort}
                    onChange={(e) => {
                      setSort(e.target.value);
                      setPage(1);
                    }}
                    disabled={isLoading}
                  >
                    {SORTS.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="ins-select">
                  <span>Show</span>
                  <select
                    value={pageSize}
                    onChange={(e) => {
                      setPageSize(Number(e.target.value));
                      setPage(1);
                    }}
                    disabled={isLoading}
                  >
                    {PAGE_SIZES.map((n) => (
                      <option key={n} value={n}>
                        {n} per page
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>
          )}

          {/* Loading skeletons */}
          {isLoading && (
            <div className="ins-grid" aria-busy="true">
              {Array.from({ length: 8 }).map((_, i) => (
                <div className="ins-card ins-card-skel" key={i}>
                  <div className="ins-skel ins-skel-avatar" />
                  <div
                    className="ins-skel"
                    style={{
                      height: 18,
                      width: "62%",
                      margin: "18px auto 10px",
                    }}
                  />
                  <div
                    className="ins-skel"
                    style={{ height: 12, width: "42%", margin: "0 auto 22px" }}
                  />
                  <div
                    className="ins-skel"
                    style={{ height: 22, width: "80%", margin: "0 auto 22px" }}
                  />
                  <div
                    className="ins-skel"
                    style={{ height: 40, width: "100%" }}
                  />
                </div>
              ))}
            </div>
          )}

          {/* Error */}
          {!isLoading && loadError && (
            <div className="ins-state">
              <div className="ins-state-icon danger">
                <Icon name="alert" size={28} />
              </div>
              <h3>Something went wrong</h3>
              <p>{loadError}</p>
              <button
                type="button"
                className="ins-btn primary"
                onClick={fetchInstructors}
              >
                <Icon name="refresh" size={16} /> Try again
              </button>
            </div>
          )}

          {/* Nobody registered */}
          {!isLoading && !loadError && people.length === 0 && (
            <div className="ins-state">
              <div className="ins-state-icon">
                <Icon name="users" size={28} />
              </div>
              <h3>No instructors yet</h3>
              <p>No instructors registered yet. Check back soon.</p>
            </div>
          )}

          {/* Search matched nothing */}
          {!isLoading &&
            !loadError &&
            people.length > 0 &&
            sorted.length === 0 && (
              <div className="ins-state">
                <div className="ins-state-icon">
                  <Icon name="search" size={28} />
                </div>
                <h3>No matches found</h3>
                <p>No instructors found matching “{searchQuery.trim()}”.</p>
                <button
                  type="button"
                  className="ins-btn secondary"
                  onClick={() => onSearch("")}
                >
                  Clear search
                </button>
              </div>
            )}

          {/* Cards */}
          {!isLoading && !loadError && visible.length > 0 && (
            <>
              <div
                className="ins-grid"
                key={`${currentPage}-${pageSize}-${sort}-${searchQuery}`}
              >
                {visible.map((p, i) => (
                  <Link
                    key={p.key}
                    to={`/instructors/${p.id}`}
                    className="ins-card"
                    style={{ "--d": `${i * 45}ms` }}
                  >
                    <div
                      className="ins-avatar"
                      style={
                        p.picture
                          ? undefined
                          : { background: gradientFor(p.name) }
                      }
                    >
                      {p.picture ? (
                        <img src={p.picture} alt={p.name} loading="lazy" />
                      ) : (
                        getInitials(p.name)
                      )}
                    </div>

                    <h3 className="ins-name">{p.name}</h3>
                    <p className="ins-role">{p.title || "Instructor"}</p>

                    <div className="ins-tags">
                      {p.courseTitles.length > 0 ? (
                        <>
                          {p.courseTitles.slice(0, 2).map((t, idx) => (
                            <span className="ins-tag" key={idx} title={t}>
                              {t}
                            </span>
                          ))}
                          {p.courseTitles.length > 2 && (
                            <span className="ins-tag more">
                              +{p.courseTitles.length - 2}
                            </span>
                          )}
                        </>
                      ) : (
                        <span className="ins-tag muted">No courses yet</span>
                      )}
                    </div>

                    <div className="ins-stats">
                      <div>
                        <strong>{p.courses.toLocaleString()}</strong>
                        <span>Courses</span>
                      </div>
                      <div>
                        <strong>{p.students.toLocaleString()}</strong>
                        <span>Students</span>
                      </div>
                    </div>

                    <span className="ins-cta">
                      View profile <Icon name="arrow" size={15} />
                    </span>
                  </Link>
                ))}
              </div>

              {/* Pagination */}
              <nav className="ins-pager" aria-label="Pagination">
                <div className="ins-pager-info">
                  Showing{" "}
                  <b>
                    {showingFrom}–{showingTo}
                  </b>{" "}
                  of <b>{sorted.length}</b>
                </div>

                {totalPages > 1 && (
                  <div className="ins-pager-controls">
                    <button
                      type="button"
                      className="ins-page-btn nav"
                      onClick={() => goToPage(currentPage - 1)}
                      disabled={currentPage === 1}
                      aria-label="Previous page"
                    >
                      <Icon name="left" size={16} stroke={2.2} />{" "}
                      <span>Previous</span>
                    </button>

                    <div className="ins-page-nums">
                      {getPageItems(currentPage, totalPages).map((item) =>
                        typeof item === "string" ? (
                          <span
                            className="ins-page-gap"
                            key={item}
                            aria-hidden="true"
                          >
                            …
                          </span>
                        ) : (
                          <button
                            type="button"
                            key={item}
                            className={`ins-page-btn num ${item === currentPage ? "active" : ""}`}
                            onClick={() => goToPage(item)}
                            aria-label={`Page ${item}`}
                            aria-current={
                              item === currentPage ? "page" : undefined
                            }
                          >
                            {item}
                          </button>
                        ),
                      )}
                    </div>

                    <span className="ins-page-compact">
                      Page {currentPage} of {totalPages}
                    </span>

                    <button
                      type="button"
                      className="ins-page-btn nav"
                      onClick={() => goToPage(currentPage + 1)}
                      disabled={currentPage === totalPages}
                      aria-label="Next page"
                    >
                      <span>Next</span>{" "}
                      <Icon name="right" size={16} stroke={2.2} />
                    </button>
                  </div>
                )}
              </nav>
            </>
          )}
        </div>
      </section>

      <Footer />
    </div>
  );
}
