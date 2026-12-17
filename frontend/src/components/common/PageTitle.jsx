// The top of every page: the title (and a short line under it) on the left, buttons on the right.

export default function PageTitle({ title, subtitle, buttons }) {
  return (
    <header className="page-title">
      <div>
        <h1 className="page-title__heading">{title}</h1>
        {subtitle && <p className="page-title__subtitle">{subtitle}</p>}
      </div>
      {buttons && <div className="page-title__buttons">{buttons}</div>}
    </header>
  );
}
