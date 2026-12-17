import { useState } from "react";
import PageTitle from "../../components/common/PageTitle.jsx";
import DataTable from "../../components/common/DataTable.jsx";
import Badge from "../../components/common/Badge.jsx";
import { FilterBar, SemesterFilter } from "../../components/common/Filters.jsx";
import { useCurrentUser } from "../../CurrentUser.jsx";
import { useDatabase } from "../../data/database.js";
import { studentSemesterGrades } from "../../data/lookups.js";
import { CURRENT_TERM, CURRENT_YEAR, ASSESSMENT_TYPES } from "../../data/constants.js";
import { formatNumber } from "../../rules/grading.js";
import { semesterKey } from "../../helpers/semesters.js";

// "Իմ գնահատականները" — a student's grades for one semester.
// Midterms show as soon as the teacher enters them;
// the final, total and grade appear only after the դեկանատ approves the sheet.

const dash = (v) => v ?? "—";

export default function StudentHomePage() {
  const data = useDatabase();
  const { student } = useCurrentUser();
  const [semester, setSemester] = useState(semesterKey(CURRENT_YEAR, CURRENT_TERM));

  const rows = studentSemesterGrades(data, student.id, semester);

  const columns = [
    { key: "subject", label: "Առարկա", render: (r) => r.subject.name },
    { key: "credits", label: "Կրեդիտ", className: "num", render: (r) => r.subject.credits },
    { key: "type", label: "Տեսակ", render: (r) => ASSESSMENT_TYPES[r.subject.type] },
    { key: "m1", label: "Մ1 (20)", className: "num", render: (r) => (r.subject.type === "exam" ? dash(r.m1) : "") },
    { key: "m2", label: "Մ2 (20)", className: "num", render: (r) => (r.subject.type === "exam" ? dash(r.m2) : "") },
    {
      key: "final",
      label: "Եզրափ. (60)",
      className: "num",
      render: (r) => (r.subject.type === "exam" ? dash(r.final) : ""),
    },
    {
      key: "total",
      label: "Ընդհանուր",
      className: "num strong",
      render: (r) => (r.result?.type === "exam" ? r.result.total : ""),
    },
    {
      key: "grade",
      label: "Գնահատական",
      render: (r) =>
        !r.approved ? (
          <Badge>Սպասվում է</Badge>
        ) : r.result.type === "credit" ? (
          <Badge tone={r.result.passed ? "success" : "danger"}>{r.result.passed ? "Ստուգված" : "Չստուգված"}</Badge>
        ) : (
          <Badge tone={r.result.passed ? "success" : "danger"}>
            {r.result.letter} · {formatNumber(r.result.points)}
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
        <DataTable columns={columns} rows={rows} empty="Այս կիսամյակում առարկաներ չկան" />
      </section>
    </>
  );
}
