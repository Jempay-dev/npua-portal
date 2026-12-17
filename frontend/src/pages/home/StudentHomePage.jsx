// Իմ գնահատականները: a student's grades for one semester (the home page of a student).
// Midterms show as soon as the teacher enters them; the final exam, the total and the grade
// appear only after the դեկանատ approves the grade sheet.

import { useState } from "react";
import PageTitle from "../../components/common/PageTitle.jsx";
import DataTable from "../../components/common/DataTable.jsx";
import Badge from "../../components/common/Badge.jsx";
import { FilterBar, SemesterFilter } from "../../components/common/Filters.jsx";
import { useCurrentUser, useVisibleData } from "../../CurrentUser.jsx";
import { studentSemesterGrades } from "../../data/lookups.js";
import { CURRENT_TERM, CURRENT_YEAR, ASSESSMENT_TYPES } from "../../data/constants.js";
import { formatNumber } from "../../helpers/format.js";
import { semesterKey } from "../../helpers/semesters.js";

const dashIfEmpty = (value) => value ?? "—";

export default function StudentHomePage() {
  const data = useVisibleData();
  const { student } = useCurrentUser();
  const [semester, setSemester] = useState(semesterKey(CURRENT_YEAR, CURRENT_TERM));

  const rows = studentSemesterGrades(data, student.id, semester);
  const isExam = (row) => row.subject.assessment === "exam";

  const columns = [
    { key: "subject", label: "Առարկա", render: (row) => row.subject.name },
    { key: "credits", label: "Կրեդիտ", className: "num", render: (row) => row.subject.credits },
    { key: "assessment", label: "Տեսակ", render: (row) => ASSESSMENT_TYPES[row.subject.assessment] },
    {
      key: "midterm1",
      label: "Մ1 (20)",
      className: "num",
      render: (row) => (isExam(row) ? dashIfEmpty(row.midterm1) : ""),
    },
    {
      key: "midterm2",
      label: "Մ2 (20)",
      className: "num",
      render: (row) => (isExam(row) ? dashIfEmpty(row.midterm2) : ""),
    },
    {
      key: "finalExam",
      label: "Եզրափ. (60)",
      className: "num",
      render: (row) => (isExam(row) ? dashIfEmpty(row.finalExam) : ""),
    },
    {
      key: "total",
      label: "Ընդհանուր",
      className: "num strong",
      render: (row) => (row.result?.assessment === "exam" ? row.result.total : ""),
    },
    {
      key: "grade",
      label: "Գնահատական",
      render: (row) =>
        !row.isApproved ? (
          <Badge>Սպասվում է</Badge>
        ) : row.result.assessment === "passFail" ? (
          <Badge tone={row.result.hasPassed ? "success" : "danger"}>
            {row.result.hasPassed ? "Ստուգված" : "Չստուգված"}
          </Badge>
        ) : (
          <Badge tone={row.result.hasPassed ? "success" : "danger"}>
            {row.result.letter} · {formatNumber(row.result.points)}
          </Badge>
        ),
    },
  ];

  return (
    <>
      <PageTitle
        title="Իմ գնահատականները"
        subtitle="Ընթացիկ գնահատումները երևում են անմիջապես, եզրափակիչը՝ հաստատումից հետո"
      />

      <FilterBar>
        <div className="filter-row">
          <SemesterFilter value={semester} onChange={setSemester} />
        </div>
      </FilterBar>

      <section className="card card--flush">
        <DataTable columns={columns} rows={rows} emptyText="Այս կիսամյակում առարկաներ չկան" />
      </section>
    </>
  );
}
