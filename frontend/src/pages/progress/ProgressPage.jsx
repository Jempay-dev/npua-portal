import { useState } from "react";
import { Link } from "react-router-dom";
import ScrollableTable from "../../components/common/ScrollableTable.jsx";
import PageTitle from "../../components/common/PageTitle.jsx";
import { FilterBar, DropdownFilter, SemesterFilter } from "../../components/common/Filters.jsx";
import StructureFilters, { useStructureFilter } from "../../components/common/StructureFilters.jsx";
import { useVisibleData } from "../../CurrentUser.jsx";
import { groupProgress } from "../../data/lookups.js";
import { FUNDING_TYPES } from "../../data/constants.js";
import { PROGRESS_CATEGORIES, formatNumber } from "../../rules/grading.js";
import { fullName } from "../../helpers/format.js";

// The last fully finished semester — the current one has no approved grades yet.
const DEFAULT_SEMESTER = "2025-2026/2";

// Առաջադիմություն of one group (of the դեկանատ's ինստիտուտ).
// Filters: Ամբիոն → Մասնագիտություն → Խումբ, then the semester.

export default function ProgressPage() {
  const data = useVisibleData();
  const place = useStructureFilter(data);
  const [semester, setSemester] = useState(DEFAULT_SEMESTER);
  const [groupId, setGroupId] = useState("");

  // Only groups that fit the filters and studied in the chosen semester.
  const groups = data.groups.filter(
    (g) =>
      place.specialtyMatches(g.specialtyId) &&
      data.assignments.some((a) => a.groupId === g.id && a.semester === semester),
  );
  const group = groups.find((g) => g.id === groupId) ?? groups[0];
  const progress = group ? groupProgress(data, group.id, semester) : null;

  return (
    <>
      <PageTitle title="Առաջադիմություն" subtitle="Խմբի արդյունքները ըստ կիսամյակի (միայն հաստատված տեղեկագրեր)" />

      <FilterBar>
        <div className="filter-row">
          <StructureFilters place={place} />
          <DropdownFilter
            label="Խումբ"
            value={group?.id ?? ""}
            onChange={setGroupId}
            options={groups.map((g) => ({ value: g.id, label: g.code }))}
          />
          <SemesterFilter value={semester} onChange={setSemester} />
        </div>
      </FilterBar>

      {!progress ? (
        <p className="empty">Այս կիսամյակում խմբեր չկան</p>
      ) : (
        <>
          <ProgressTable progress={progress} />
          <SummaryTable rows={progress.rows} />
        </>
      )}
    </>
  );
}

function ProgressTable({ progress }) {
  const { subjects, rows } = progress;

  return (
    <section className="card card--flush">
      <ScrollableTable>
        <table className="table progress-table">
          <thead>
            <tr>
              <th className="num">Հ/Հ</th>
              <th>Ազգանուն Անուն Հայրանուն</th>
              {subjects.map((s) => (
                <th key={s.id} className="progress-table__subject">
                  {s.name}
                </th>
              ))}
              <th className="num">Կիս. ՄՈԳ</th>
              <th>Կիս. առաջադիմություն</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.map(({ student, results, summary }, i) => (
              <tr key={student.id}>
                <td className="num">{i + 1}</td>
                <td className="nowrap">
                  {fullName(student)} ({FUNDING_TYPES[student.funding].short})
                </td>
                {results.map(({ subject, result }) => (
                  <td key={subject.id} className={`num ${result && !result.passed ? "cell--failed" : ""}`}>
                    {result ? result.label : "—"}
                  </td>
                ))}
                <td className="num nowrap">
                  {summary ? `${formatNumber(summary.gpa)} (${formatNumber(summary.averageScore)})` : "—"}
                </td>
                <td>{summary?.category ?? "—"}</td>
                <td className="table__actions">
                  <Link to={`/students/${student.id}/transcript`} className="btn btn--ghost btn--sm">
                    Տեղեկանք
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </ScrollableTable>
    </section>
  );
}

/** Counts per category, split by Պ (state funded), Վ (paid), Ը (total). */
function SummaryTable({ rows }) {
  const columns = [
    { label: "Ուսանող", filter: () => true }, // everyone in the group
    ...PROGRESS_CATEGORIES.map((c) => ({ label: c, filter: (r) => r.summary?.category === c })),
    { label: "Պարտք ունեն", filter: (r) => Boolean(r.summary?.hasDebt) },
  ];

  // funding: "state" | "paid" | undefined (= both)
  const count = (column, funding) =>
    rows.filter((r) => column.filter(r) && (!funding || r.student.funding === funding)).length;

  return (
    <section className="card card--flush">
      <ScrollableTable>
        <table className="table summary-table">
          <thead>
            <tr>
              {columns.map((c) => (
                <th key={c.label} colSpan={3} className="center">
                  {c.label}
                </th>
              ))}
            </tr>
            <tr>
              {columns.flatMap((c) =>
                ["Պ", "Վ", "Ը"].map((x) => (
                  <th key={c.label + x} className="center">
                    {x}
                  </th>
                )),
              )}
            </tr>
          </thead>
          <tbody>
            <tr>
              {columns.flatMap((c) => [
                <td key={c.label + "Պ"} className="center">
                  {count(c, "state")}
                </td>,
                <td key={c.label + "Վ"} className="center">
                  {count(c, "paid")}
                </td>,
                <td key={c.label + "Ը"} className="center strong">
                  {count(c)}
                </td>,
              ])}
            </tr>
          </tbody>
        </table>
      </ScrollableTable>
    </section>
  );
}
