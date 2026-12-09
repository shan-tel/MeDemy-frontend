import { Children, isValidElement } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkBreaks from "remark-breaks";
import "./LessonContent.css";

// Pull the video id out of the common YouTube link shapes. Returns null if it isn't one.
function youtubeId(href) {
  try {
    const u = new URL(href);
    const host = u.hostname.replace(/^(www|m)\./, "");
    let id = null;
    if (host === "youtu.be") id = u.pathname.slice(1).split("/")[0];
    else if (host === "youtube.com" || host === "youtube-nocookie.com") {
      if (u.pathname === "/watch") id = u.searchParams.get("v");
      else {
        const m = u.pathname.match(/^\/(embed|shorts|live)\/([\w-]+)/);
        id = m ? m[2] : null;
      }
    }
    return id && /^[\w-]{6,20}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}

const components = {
  // every link opens in a new tab and can't reach back into our page
  a: ({ href, children }) => (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  ),
  // a paragraph that is ONLY a YouTube link becomes a video player
  p: ({ children }) => {
    const kids = Children.toArray(children);
    if (kids.length === 1 && isValidElement(kids[0]) && kids[0].props?.href) {
      const id = youtubeId(kids[0].props.href);
      if (id) {
        return (
          <div className="lc-video">
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${id}`}
              title="Lesson video"
              loading="lazy"
              allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
              referrerPolicy="strict-origin-when-cross-origin"
            />
          </div>
        );
      }
    }
    return <p>{children}</p>;
  },
  img: ({ src, alt }) => <img src={src} alt={alt || ""} loading="lazy" />,
  table: ({ children }) => (
    <div className="lc-table">
      <table>{children}</table>
    </div>
  ),
};

/**
 * Renders lesson text written in Markdown.
 * - raw HTML is NOT rendered (react-markdown ignores it), so lessons can't inject scripts
 * - plain text without any Markdown symbols still looks right
 */
export default function LessonContent({ text }) {
  const body = (text || "").trim();
  if (!body) return <p className="lc-empty">Nothing to show yet.</p>;
  return (
    <div className="lc">
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkBreaks]}
        components={components}
      >
        {body}
      </ReactMarkdown>
    </div>
  );
}
