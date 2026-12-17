// A colored card that opens a page when it is clicked (or Enter is pressed). Used for ինստիտուտներ,
// ամբիոններ and խմբեր. Buttons inside the card go into <CardButtons>, so they don't open the page too.
//
//   color: the header color (blue | green | teal | purple)
//   title / subtitle: the header text; smallTitle for long titles (ամբիոն names)
//   children: the middle of the card; footer: its bottom line

export default function LinkCard({ color, title, subtitle, smallTitle = false, onOpen, children, footer }) {
  return (
    <article
      className="link-card"
      role="link"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(event) => event.key === "Enter" && onOpen()}
    >
      <header className={`link-card__head link-card__head--${color}`}>
        <h2 className={smallTitle ? "link-card__title link-card__title--small" : "link-card__title"}>{title}</h2>
        {subtitle && <p className="link-card__subtitle">{subtitle}</p>}
      </header>
      <div className="link-card__body">{children}</div>
      <footer className="link-card__footer">{footer}</footer>
    </article>
  );
}

/** The buttons in a LinkCard's footer: clicking them must not also open the card's page. */
export function CardButtons({ children }) {
  const stopHere = (event) => event.stopPropagation();
  return (
    <span className="row-buttons" onClick={stopHere} onKeyDown={stopHere}>
      {children}
    </span>
  );
}
