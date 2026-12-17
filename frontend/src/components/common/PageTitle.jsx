// The top of every page: the title (and a short line under it) on the left, buttons on the right.

export default function PageTitle({ title, subtitle, buttons }) {
  return (
    <header className="page-header">
      <div>
        <h1 className="page-header__title">{title}</h1>
        {subtitle && <p className="page-header__subtitle">{subtitle}</p>}
      </div>
      {buttons && <div className="page-header__actions">{buttons}</div>}
    </header>
  );
}
