import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import Navbar from "./Navbar.jsx";
import Footer from "./Footer.jsx";
import myBackground from "./assets/login-bg.png";
import "./Courses.css";

/* ------------------------------------------------------------------ */
/* Icons                                                               */
/* ------------------------------------------------------------------ */

const ICONS = {
  search: "M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16ZM21 21l-4.3-4.3",
  x: "M6 6l12 12M18 6 6 18",
  left: "m15 6-6 6 6 6",
  right: "m9 6 6 6-6 6",
  book: "M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2V5Zm2 14h13M8 7h7",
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

const GRADIENTS = [
  "linear-gradient(135deg, #818cf8, #4f46e5)",
  "linear-gradient(135deg, #38bdf8, #2563eb)",
  "linear-gradient(135deg, #34d399, #059669)",
  "linear-gradient(135deg, #f472b6, #db2777)",
  "linear-gradient(135deg, #fbbf24, #d97706)",
  "linear-gradient(135deg, #a78bfa, #7c3aed)",
];

// Same text always gets the same colour (used for covers without an image + avatars)
const gradientFor = (text = "") => {
  let hash = 0;
  for (let i = 0; i < text.length; i++)
    hash = (hash * 31 + text.charCodeAt(i)) >>> 0;
  return GRADIENTS[hash % GRADIENTS.length];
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
  { id: "title", label: "Title (A–Z)" },
  { id: "sections", label: "Most sections" },
  { id: "marks", label: "Most marks" },
];

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

export default function Courses() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [searchQuery, setSearchQuery] = useState("");
  const [sort, setSort] = useState("default");
  const [pageSize, setPageSize] = useState(12);
  const [page, setPage] = useState(1);

  const listRef = useRef(null);
  const searchRef = useRef(null);

  // Same endpoint and behaviour as before
  const fetchCourses = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("http://127.0.0.1:8000/courses/");
      if (!response.ok) {
        throw new Error("Could not load courses.");
      }
      const data = await response.json();
      setCourses(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Error fetching courses:", err);
      setError("Could not connect to the server.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCourses();
  }, [fetchCourses]);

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

  // Clean, null-safe copy of every course (one place to guard bad data)
  const items = useMemo(
    () =>
      courses.map((c, i) => {
        const title = c.title || "Untitled course";
        const instructor = c.instructor_name || "Unknown instructor";
        return {
          key: c.id ?? `row-${i}`,
          id: c.id,
          title,
          image: c.image || c.image_url || "",
          sections: Number(c.sections_count) || 0,
          marks: Number(c.total_marks) || 0,
          instructorId: c.instructor_id,
          instructor,
          searchText: `${title} ${instructor}`.toLowerCase(),
        };
      }),
    [courses],
  );

  // Search by course title or instructor name
  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return q ? items.filter((c) => c.searchText.includes(q)) : items;
  }, [items, searchQuery]);

  const sorted = useMemo(() => {
    const list = [...filtered];
    if (sort === "title") list.sort((a, b) => a.title.localeCompare(b.title));
    if (sort === "sections") list.sort((a, b) => b.sections - a.sections);
    if (sort === "marks") list.sort((a, b) => b.marks - a.marks);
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

  // Totals for the glass chips in the hero
  const instructorCount = new Set(
    items.map((c) => c.instructorId ?? c.instructor),
  ).size;
  const totalSections = items.reduce((s, c) => s + c.sections, 0);

  const hasQuery = searchQuery.trim().length > 0;

  return (
    <div className="crs">
      {/* HERO & SEARCH */}
      <header
        className="crs-hero"
        style={{ backgroundImage: `url(${myBackground})` }}
      >
        <div className="crs-hero-nav">
          <Navbar />
        </div>

        <div className="crs-hero-body">
          <span className="crs-eyebrow">
            <Icon name="cap" size={14} /> Learn at your own pace
          </span>
          <h1>Explore Our Courses</h1>
          <p>
            Pick a course and learn at your own pace, with quizzes along the
            way.
          </p>

          <div className="crs-search">
            <Icon name="search" size={18} />
            <input
              ref={searchRef}
              type="text"
              placeholder="Search by course title or instructor..."
              value={searchQuery}
              onChange={(e) => onSearch(e.target.value)}
              aria-label="Search courses"
            />
            {hasQuery ? (
              <button
                type="button"
                className="crs-search-clear"
                onClick={() => onSearch("")}
                aria-label="Clear search"
              >
                <Icon name="x" size={14} stroke={2.4} />
              </button>
            ) : (
              <kbd aria-hidden="true">/</kbd>
            )}
          </div>

          {!loading && !error && items.length > 0 && (
            <div className="crs-chips">
              <span className="crs-chip">
                <b>{items.length.toLocaleString()}</b> Courses
              </span>
              <span className="crs-chip">
                <b>{instructorCount.toLocaleString()}</b> Instructors
              </span>
              <span className="crs-chip">
                <b>{totalSections.toLocaleString()}</b> Sections
              </span>
            </div>
          )}
        </div>
      </header>

      {/* LIST */}
      <section className="crs-section" ref={listRef}>
        <div className="crs-wrap">
          {/* Toolbar */}
          {!error && (loading || items.length > 0) && (
            <div className="crs-toolbar">
              <div className="crs-count" aria-live="polite">
                {loading ? (
                  <span
                    className="crs-skel"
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
                    {sorted.length === 1 ? "course" : "courses"}
                  </>
                )}
              </div>

              <div className="crs-controls">
                <label className="crs-select">
                  <span>Sort by</span>
                  <select
                    value={sort}
                    onChange={(e) => {
                      setSort(e.target.value);
                      setPage(1);
                    }}
                    disabled={loading}
                  >
                    {SORTS.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="crs-select">
                  <span>Show</span>
                  <select
                    value={pageSize}
                    onChange={(e) => {
                      setPageSize(Number(e.target.value));
                      setPage(1);
                    }}
                    disabled={loading}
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
          {loading && (
            <div className="crs-grid" aria-busy="true">
              {Array.from({ length: 8 }).map((_, i) => (
                <div className="crs-card crs-card-skel" key={i}>
                  <div
                    className="crs-skel"
                    style={{ aspectRatio: "16 / 9", borderRadius: 0 }}
                  />
                  <div className="crs-body">
                    <div
                      className="crs-skel"
                      style={{ height: 18, width: "82%" }}
                    />
                    <div
                      className="crs-skel"
                      style={{ height: 14, width: "46%" }}
                    />
                    <div
                      className="crs-skel"
                      style={{ height: 14, width: "30%", marginTop: 14 }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Error */}
          {!loading && error && (
            <div className="crs-state">
              <div className="crs-state-icon danger">
                <Icon name="alert" size={28} />
              </div>
              <h3>Something went wrong</h3>
              <p>{error}</p>
              <button
                type="button"
                className="crs-btn primary"
                onClick={fetchCourses}
              >
                <Icon name="refresh" size={16} /> Try again
              </button>
            </div>
          )}

          {/* Nothing published */}
          {!loading && !error && items.length === 0 && (
            <div className="crs-state">
              <div className="crs-state-icon">
                <Icon name="book" size={28} />
              </div>
              <h3>No courses yet</h3>
              <p>No courses published yet. Check back soon.</p>
            </div>
          )}

          {/* Search matched nothing */}
          {!loading && !error && items.length > 0 && sorted.length === 0 && (
            <div className="crs-state">
              <div className="crs-state-icon">
                <Icon name="search" size={28} />
              </div>
              <h3>No matches found</h3>
              <p>No courses found matching “{searchQuery.trim()}”.</p>
              <button
                type="button"
                className="crs-btn secondary"
                onClick={() => onSearch("")}
              >
                Clear search
              </button>
            </div>
          )}

          {/* Cards */}
          {!loading && !error && visible.length > 0 && (
            <>
              <div
                className="crs-grid"
                key={`${currentPage}-${pageSize}-${sort}-${searchQuery}`}
              >
                {visible.map((c, i) => (
                  <article
                    key={c.key}
                    className="crs-card"
                    style={{ "--d": `${i * 45}ms` }}
                  >
                    {/* Cover: image if there is one, otherwise a coloured gradient */}
                    <div
                      className="crs-cover"
                      style={
                        c.image
                          ? undefined
                          : { background: gradientFor(c.title) }
                      }
                    >
                      {c.image ? (
                        <img src={c.image} alt="" loading="lazy" />
                      ) : (
                        <div className="crs-cover-ph">
                          <Icon name="book" size={44} stroke={1.4} />
                        </div>
                      )}
                      <span className="crs-badge">
                        {c.sections} {c.sections === 1 ? "Section" : "Sections"}{" "}
                        &bull; {c.marks} Marks
                      </span>
                    </div>

                    <div className="crs-body">
                      <h3 className="crs-title">
                        {/* The ::after of this link covers the whole card, so the whole card is clickable */}
                        <Link
                          to={`/courses/${c.id}`}
                          className="crs-title-link"
                        >
                          {c.title}
                        </Link>
                      </h3>

                      {c.instructorId != null ? (
                        <Link
                          to={`/instructors/${c.instructorId}`}
                          className="crs-instructor"
                        >
                          <span
                            className="crs-mini"
                            style={{ background: gradientFor(c.instructor) }}
                          >
                            {getInitials(c.instructor)}
                          </span>
                          {c.instructor}
                        </Link>
                      ) : (
                        <span className="crs-instructor static">
                          <span
                            className="crs-mini"
                            style={{ background: gradientFor(c.instructor) }}
                          >
                            {getInitials(c.instructor)}
                          </span>
                          {c.instructor}
                        </span>
                      )}

                      <div className="crs-foot">
                        <span className="crs-cta">
                          View course <Icon name="arrow" size={15} />
                        </span>
                      </div>
                    </div>
                  </article>
                ))}
              </div>

              {/* Pagination */}
              <nav className="crs-pager" aria-label="Pagination">
                <div className="crs-pager-info">
                  Showing{" "}
                  <b>
                    {showingFrom}–{showingTo}
                  </b>{" "}
                  of <b>{sorted.length}</b>
                </div>

                {totalPages > 1 && (
                  <div className="crs-pager-controls">
                    <button
                      type="button"
                      className="crs-page-btn nav"
                      onClick={() => goToPage(currentPage - 1)}
                      disabled={currentPage === 1}
                      aria-label="Previous page"
                    >
                      <Icon name="left" size={16} stroke={2.2} />{" "}
                      <span>Previous</span>
                    </button>

                    <div className="crs-page-nums">
                      {getPageItems(currentPage, totalPages).map((item) =>
                        typeof item === "string" ? (
                          <span
                            className="crs-page-gap"
                            key={item}
                            aria-hidden="true"
                          >
                            …
                          </span>
                        ) : (
                          <button
                            type="button"
                            key={item}
                            className={`crs-page-btn num ${item === currentPage ? "active" : ""}`}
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

                    <span className="crs-page-compact">
                      Page {currentPage} of {totalPages}
                    </span>

                    <button
                      type="button"
                      className="crs-page-btn nav"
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
