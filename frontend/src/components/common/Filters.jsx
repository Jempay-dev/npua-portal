// The pieces of the filter box above a list: the box itself, a search box, dropdowns, number boxes,
// the semester dropdown, a row of toggle buttons, and the Աստիճան / Կուրս buttons used by several lists.

import { ACADEMIC_YEARS, DEGREE_LEVELS } from "../../data/constants.js";
import { ordinal, semesterKey, semesterLabel } from "../../helpers/semesters.js";
import { SearchIcon } from "./Icons.jsx";

/** The white box that holds the search and filter controls above a list. */
export function FilterBar({ children }) {
  return <div className="filter-bar">{children}</div>;
}

export function SearchBox({ value, onChange, placeholder }) {
  return (
    <label className="search-box">
      <SearchIcon />
      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
      />
    </label>
  );
}

/** A dropdown with a label. options: [{ value, label }]. `allOptionLabel` adds an "all" choice (value ""). */
export function DropdownFilter({ label, value, onChange, options, allOptionLabel }) {
  return (
    <label className="form-field">
      <span className="form-label">{label}</span>
      <select className="input" value={value} onChange={(event) => onChange(event.target.value)}>
        {allOptionLabel && <option value="">{allOptionLabel}</option>}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

/** A number box with a label. Empty ("") means "no filter". */
export function NumberFilter({ label, value, onChange, placeholder }) {
  return (
    <label className="form-field">
      <span className="form-label">{label}</span>
      <input
        type="number"
        min="0"
        className="input"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
      />
    </label>
  );
}

// Every semester of every academic year, newest first.
const SEMESTER_OPTIONS = ACADEMIC_YEARS.flatMap((year) =>
  [1, 2].map((term) => ({ value: semesterKey(year, term), label: semesterLabel(semesterKey(year, term)) })),
).reverse();

/** The academic year + semester dropdown used on every list that depends on time. */
export function SemesterFilter({ value, onChange }) {
  return <DropdownFilter label="Ուսումնական կիսամյակ" value={value} onChange={onChange} options={SEMESTER_OPTIONS} />;
}

/** A row of toggle buttons, e.g. Բոլորը | Բակալավր | Մագիստրոս */
export function ToggleButtons({ label, value, onChange, options }) {
  return (
    <div className="form-field">
      <span className="form-label">{label}</span>
      <div className="toggle-buttons" role="group" aria-label={label}>
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            className={`toggle-buttons__item ${value === option.value ? "is-active" : ""}`}
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Աստիճան: Բոլորը | Բակալավր | Մագիստրոս ("" = all). */
export function DegreeLevelFilter({ value, onChange }) {
  const options = [
    { value: "", label: "Բոլորը" },
    ...Object.entries(DEGREE_LEVELS).map(([level, { label }]) => ({ value: level, label })),
  ];
  return <ToggleButtons label="Աստիճան" value={value} onChange={onChange} options={options} />;
}

/** Կուրս (year of study): Բոլորը | 1-ին | 2-րդ | 3-րդ | 4-րդ ("" = all; the values are "1"…"4"). */
export function StudyYearFilter({ value, onChange }) {
  const options = [
    { value: "", label: "Բոլորը" },
    ...[1, 2, 3, 4].map((studyYear) => ({ value: String(studyYear), label: ordinal(studyYear) })),
  ];
  return <ToggleButtons label="Կուրս" value={value} onChange={onChange} options={options} />;
}
