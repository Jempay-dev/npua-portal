import { useEffect, useRef, useState } from "react";

/**
 * Wrapper for wide tables: a horizontal scroll bar on top and at the bottom,
 * moving together. The top bar only appears when the table is wider than the screen.
 */
export default function ScrollableTable({ children }) {
  const topRef = useRef(null);
  const bodyRef = useRef(null);
  const [contentWidth, setContentWidth] = useState(0);
  const [tooWide, setTooWide] = useState(false);

  // Re-measure whenever the table or the window changes size.
  useEffect(() => {
    const body = bodyRef.current;
    const measure = () => {
      setContentWidth(body.scrollWidth);
      setTooWide(body.scrollWidth > body.clientWidth + 1);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(body);
    if (body.firstElementChild) observer.observe(body.firstElementChild);
    return () => observer.disconnect();
  }, []);

  // Moving one bar moves the other.
  const follow = (from, to) => {
    if (from.current && to.current && to.current.scrollLeft !== from.current.scrollLeft) {
      to.current.scrollLeft = from.current.scrollLeft;
    }
  };

  return (
    <>
      {tooWide && (
        <div className="table-scroll-top" ref={topRef} onScroll={() => follow(topRef, bodyRef)} aria-hidden="true">
          <div style={{ width: contentWidth, height: 1 }} />
        </div>
      )}
      <div className="table-wrap" ref={bodyRef} onScroll={() => follow(bodyRef, topRef)}>
        {children}
      </div>
    </>
  );
}
