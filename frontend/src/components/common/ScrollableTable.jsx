// A box for wide tables: a horizontal scroll bar at the top and at the bottom, moving together.
// The top bar only appears when the table is wider than the screen.

import { useEffect, useRef, useState } from "react";

export default function ScrollableTable({ children }) {
  const topScrollBarRef = useRef(null);
  const tableBoxRef = useRef(null);
  const [tableWidth, setTableWidth] = useState(0);
  const [isWiderThanBox, setIsWiderThanBox] = useState(false);

  // Measure again whenever the table or the window changes size.
  useEffect(() => {
    const tableBox = tableBoxRef.current;
    const measure = () => {
      setTableWidth(tableBox.scrollWidth);
      setIsWiderThanBox(tableBox.scrollWidth > tableBox.clientWidth + 1);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(tableBox);
    if (tableBox.firstElementChild) observer.observe(tableBox.firstElementChild);
    return () => observer.disconnect();
  }, []);

  // Moving one scroll bar moves the other one too.
  const copyScrollPosition = (from, to) => {
    if (from.current && to.current && to.current.scrollLeft !== from.current.scrollLeft) {
      to.current.scrollLeft = from.current.scrollLeft;
    }
  };

  return (
    <>
      {isWiderThanBox && (
        <div
          className="scrollable-table__top-bar"
          ref={topScrollBarRef}
          onScroll={() => copyScrollPosition(topScrollBarRef, tableBoxRef)}
          aria-hidden="true"
        >
          <div style={{ width: tableWidth, height: 1 }} />
        </div>
      )}
      <div
        className="scrollable-table"
        ref={tableBoxRef}
        onScroll={() => copyScrollPosition(tableBoxRef, topScrollBarRef)}
      >
        {children}
      </div>
    </>
  );
}
