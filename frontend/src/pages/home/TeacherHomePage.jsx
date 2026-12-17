import { useState } from "react";
import { useNavigate } from "react-router-dom";
import PageTitle from "../../components/common/PageTitle.jsx";
import DataTable from "../../components/common/DataTable.jsx";
import { GradeSheetStatusBadge } from "../../components/common/Badge.jsx";
import { FilterBar, SemesterFilter } from "../../components/common/Filters.jsx";
import { useCurrentUser } from "../../CurrentUser.jsx";
import { useDatabase } from "../../data/database.js";
import { findById, subjectWithPlan, responsibleTeacherIds, gradeSheetOf } from "../../data/lookups.js";
import { COMMISSION_LABEL, CURRENT_TERM, CURRENT_YEAR, ASSESSMENT_TYPES } from "../../data/constants.js";
import { semesterKey } from "../../helpers/semesters.js";

// "Իմ առարկաները" — every subject this teacher is involved in.

function myRole(data, assignment, userId) {
  const roles = [];
  if (responsibleTeacherIds(data, assignment).includes(userId)) {
    roles.push(assignment.commission ? `Պատասխանատու (${COMMISSION_LABEL})` : "Պատասխանատու");
  }
  if (assignment.lecturerId === userId) roles.push("Դասախոսություն");
  if (assignment.labTeacherId === userId) roles.push("Լաբ. / գործնական");
  return roles.join(", ");
}

export default function TeacherHomePage() {
  const navigate = useNavigate();
  const data = useDatabase();
  const { user } = useCurrentUser();
  const [semester, setSemester] = useState(semesterKey(CURRENT_YEAR, CURRENT_TERM));

  const rows = data.assignments
    .filter((a) => a.semester === semester && myRole(data, a, user.id))
    .map((a) => ({
      ...a,
      role: myRole(data, a, user.id),
      group: findById(data.groups, a.groupId),
      subject: subjectWithPlan(data, a),
      sheet: gradeSheetOf(data, a.id),
    }))
    .sort((a, b) => a.group.code.localeCompare(b.group.code));

  const toFill = rows.filter((r) => r.role.startsWith("Պատասխանատու") && r.sheet?.status === "draft").length;

  return (
    <>
      <PageTitle
        title="Իմ առարկաները"
        subtitle={toFill ? `${toFill} տեղեկագիր սպասում է լրացման` : "Բոլոր տեղեկագրերն ուղարկված են"}
      />

      <FilterBar>
        <div className="filter-row">
          <SemesterFilter value={semester} onChange={setSemester} />
        </div>
      </FilterBar>

      <section className="card card--flush">
        <DataTable
          rows={rows}
          empty="Այս կիսամյակում առարկաներ չունեք"
          onRowClick={(r) => r.sheet && navigate(`/sheets/${r.sheet.id}`)}
          columns={[
            { key: "group", label: "Խումբ", render: (r) => r.group.code },
            { key: "subject", label: "Առարկա", render: (r) => r.subject.name },
            { key: "type", label: "Տեսակ", render: (r) => ASSESSMENT_TYPES[r.subject.type] },
            { key: "role", label: "Իմ դերը", render: (r) => r.role },
            {
              key: "status",
              label: "Տեղեկագիր",
              render: (r) => r.sheet && <GradeSheetStatusBadge status={r.sheet.status} />,
            },
          ]}
        />
      </section>
    </>
  );
}
