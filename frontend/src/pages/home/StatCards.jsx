// The row of big number cards at the top of the Ուսումնական մաս's and the դեկանատ's home pages.
// cards: [{ label, value, path }] — clicking a card opens `path`.

import { Link } from "react-router-dom";

export default function StatCards({ cards }) {
  return (
    <div className="stat-cards">
      {cards.map((card) => (
        <Link key={card.label} to={card.path} className="stat-card">
          <span className="stat-card__value">{card.value}</span>
          <span className="stat-card__label">{card.label}</span>
        </Link>
      ))}
    </div>
  );
}
