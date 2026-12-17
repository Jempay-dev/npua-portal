// Առաջադիմություն of one group in one semester (of the դեկանատ's ինստիտուտ): every student's results,
// their semester ՄՈԳ and առաջադիմություն category, and a summary table of the categories.
// Only approved grade sheets count. Filters: Ամբիոն → Մասնագիտություն → Խումբ, then the semester.

import { useState } from "react";
import { Link } from "react-router-dom";
import ScrollableTable from "../../components/common/ScrollableTable.jsx";
import PageTitle from "../../components/common/PageTitle.jsx";
import { FilterBar, DropdownFilter, SemesterFilter } from "../../components/common/Filters.jsx";
import StructureFilters, { useStructureFilter } from "../../components/common/StructureFilters.jsx";
import { useVisibleData } from "../../CurrentUser.jsx";
import { groupProgress } from "../../data/lookups.js";
import { FUNDING_TYPES } from "../../data/constants.js";
import { PROGRESS_CATEGORIES } from "../../rules/grading.js";
import { formatNumber, fullName } from "../../helpers/format.js";
import { CURRENT_SEMESTER, previousSemester } from "../../helpers/semesters.js";

// The last fully finished semester — the current one has no approved grades yet.
const DEFAULT_SEMESTER = previousSemester(CURRENT_SEMESTER);

export default function ProgressPage() {
  const data = useVisibleData();
  const structureFilter = useStructureFilter(data);
  const [semester, setSemester] = useState(DEFAULT_SEMESTER);
  const [groupId, setGroupId] = useState("");

  // Only groups that fit the filters and studied in the chosen semester.
  const groups = data.groups.filter(
    (group) =>
      structureFilter.specialtyMatches(group.specialtyId) &&
      data.teachingAssignments.some(
        (assignment) => assignment.groupId === group.id && assignment.semester === semester,
      ),
  );
  const group = groups.find((candidate) => candidate.id === groupId) ?? groups[0];
  const progress = group ? groupProgress(data, group.id, semester) : null;

  return (
    <>
      <PageTitle title="Առաջադիմություն" subtitle="Խմբի արդյունքները ըստ կիսամյակի (միայն հաստատված տեղեկագրեր)" />

      <FilterBar>
        <div className="filter-row">
          <StructureFilters filter={structureFilter} />
          <DropdownFilter
            label="Խումբ"
            value={group?.id ?? ""}
            onChange={setGroupId}
            options={groups.map((candidate) => ({ value: candidate.id, label: candidate.code }))}
          />
          <SemesterFilter value={semester} onChange={setSemester} />
        </div>
      </FilterBar>

      {!progress ? (
        <p className="empty-message">Այս կիսամյակում խմբեր չկան</p>
      ) : (
        <>
          <ProgressTable progress={progress} />
          <CategoryCountTable rows={progress.rows} />
        </>
      )}
    </>
  );
}

/** One row per student: the result of every subject, the semester ՄՈԳ and the առաջադիմություն category. */
function ProgressTable({ progress }) {
  const { subjects, rows } = progress;

  return (
    <section className="card card--no-padding">
      <ScrollableTable>
        <table className="table progress-table">
          <thead>
            <tr>
              <th className="number">Հ/Հ</th>
              <th>Ազգանուն Անուն Հայրանուն</th>
              {subjects.map((subject) => (
                <th key={subject.id} className="progress-table__subject">
                  {subject.name}
                </th>
              ))}
              <th className="number">Կիս. ՄՈԳ</th>
              <th>Կիս. առաջադիմություն</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.map(({ student, results, summary }, index) => (
              <tr key={student.id}>
                <td className="number">{index + 1}</td>
                <td className="one-line">
                  {fullName(student)} ({FUNDING_TYPES[student.funding].short})
                </td>
                {results.map(({ subject, result }) => (
                  <td
                    key={subject.id}
                    className={`number ${result && !result.hasPassed ? "progress-table__failed" : ""}`}
                  >
                    {result ? result.label : "—"}
                  </td>
                ))}
                <td className="number one-line">
                  {summary ? `${formatNumber(summary.gpa)} (${formatNumber(summary.averageScore)})` : "—"}
                </td>
                <td>{summary?.progressCategory ?? "—"}</td>
                <td className="table__buttons">
                  <Link to={`/students/${student.id}/transcript`} className="button button--plain button--small">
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

/** How many students are in each category, split into Պ (state funded), Վ (paid) and Ը (all). */
function CategoryCountTable({ rows }) {
  const columns = [
    { label: "Ուսանող", isCounted: () => true }, // everyone in the group
    ...PROGRESS_CATEGORIES.map((category) => ({
      label: category,
      isCounted: (row) => row.summary?.progressCategory === category,
    })),
    { label: "Պարտք ունեն", isCounted: (row) => Boolean(row.summary?.hasAcademicDebt) },
  ];

  // funding: "state" | "paid" | nothing (= both)
  const count = (column, funding) =>
    rows.filter((row) => column.isCounted(row) && (!funding || row.student.funding === funding)).length;

  return (
    <section className="card card--no-padding">
      <ScrollableTable>
        <table className="table category-count-table">
          <thead>
            <tr>
              {columns.map((column) => (
                <th key={column.label} colSpan={3} className="centered">
                  {column.label}
                </th>
              ))}
            </tr>
            <tr>
              {columns.flatMap((column) =>
                ["Պ", "Վ", "Ը"].map((part) => (
                  <th key={column.label + part} className="centered">
                    {part}
                  </th>
                )),
              )}
            </tr>
          </thead>
          <tbody>
            <tr>
              {columns.flatMap((column) => [
                <td key={column.label + "Պ"} className="centered">
                  {count(column, "state")}
                </td>,
                <td key={column.label + "Վ"} className="centered">
                  {count(column, "paid")}
                </td>,
                <td key={column.label + "Ը"} className="centered bold">
                  {count(column)}
                </td>,
              ])}
            </tr>
          </tbody>
        </table>
      </ScrollableTable>
    </section>
  );
}
