// Իմ առարկաները: every subject this teacher has a role in (responsible, lectures, labs), one semester at a time.
// It is the home page of every ամբիոն member, the վարիչ too. A row opens its grade sheet.

import { useState } from "react";
import { useNavigate } from "react-router-dom";
import PageTitle from "../../components/common/PageTitle.jsx";
import DataTable from "../../components/common/DataTable.jsx";
import { GradeSheetStatusBadge } from "../../components/common/Badge.jsx";
import { FilterBar, SemesterFilter } from "../../components/common/Filters.jsx";
import { useCurrentUser, useVisibleData } from "../../CurrentUser.jsx";
import { findById, subjectWithPlan, responsibleTeacherIds, gradeSheetOf } from "../../data/lookups.js";
import { COMMISSION_LABEL, CURRENT_TERM, CURRENT_YEAR, ASSESSMENT_TYPES } from "../../data/constants.js";
import { semesterKey } from "../../helpers/semesters.js";

/** What a teacher does in one subject: is responsible for the grade sheet, gives the lectures, the labs. */
function teacherRoles(data, teachingAssignment, userId) {
  const isResponsible = responsibleTeacherIds(data, teachingAssignment).includes(userId);
  const roles = [];
  if (isResponsible) {
    roles.push(teachingAssignment.byCommission ? `Պատասխանատու (${COMMISSION_LABEL})` : "Պատասխանատու");
  }
  if (teachingAssignment.lecturerId === userId) roles.push("Դասախոսություն");
  if (teachingAssignment.labTeacherId === userId) roles.push("Լաբ. / գործնական");
  return { isResponsible, text: roles.join(", ") };
}

export default function TeacherHomePage() {
  const navigate = useNavigate();
  const data = useVisibleData();
  const { user } = useCurrentUser();
  const [semester, setSemester] = useState(semesterKey(CURRENT_YEAR, CURRENT_TERM));

  const rows = data.teachingAssignments
    .filter((assignment) => assignment.semester === semester)
    .map((assignment) => ({
      ...assignment,
      roles: teacherRoles(data, assignment, user.id),
      group: findById(data.groups, assignment.groupId),
      subject: subjectWithPlan(data, assignment),
      gradeSheet: gradeSheetOf(data, assignment.id),
    }))
    .filter((row) => row.roles.text)
    .sort((first, second) => first.group.code.localeCompare(second.group.code));

  const sheetsToFill = rows.filter((row) => row.roles.isResponsible && row.gradeSheet?.status === "draft").length;

  return (
    <>
      <PageTitle
        title="Իմ առարկաները"
        subtitle={sheetsToFill ? `${sheetsToFill} տեղեկագիր սպասում է լրացման` : "Բոլոր տեղեկագրերն ուղարկված են"}
      />

      <FilterBar>
        <div className="filter-row">
          <SemesterFilter value={semester} onChange={setSemester} />
        </div>
      </FilterBar>

      <section className="card card--flush">
        <DataTable
          rows={rows}
          emptyText="Այս կիսամյակում առարկաներ չունեք"
          onRowClick={(row) => row.gradeSheet && navigate(`/sheets/${row.gradeSheet.id}`)}
          columns={[
            { key: "group", label: "Խումբ", render: (row) => row.group.code },
            { key: "subject", label: "Առարկա", render: (row) => row.subject.name },
            { key: "assessment", label: "Տեսակ", render: (row) => ASSESSMENT_TYPES[row.subject.assessment] },
            { key: "roles", label: "Իմ դերը", render: (row) => row.roles.text },
            {
              key: "status",
              label: "Տեղեկագիր",
              render: (row) => row.gradeSheet && <GradeSheetStatusBadge status={row.gradeSheet.status} />,
            },
          ]}
        />
      </section>
    </>
  );
}
