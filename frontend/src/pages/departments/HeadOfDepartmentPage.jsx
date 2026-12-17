// Ամբիոն — the ամբիոնի վարիչ's page: every subject of the ամբիոն in one semester, who is responsible for
// each grade sheet / exam, and which sheets wait for the վարիչ's check. The վարիչ chooses the responsible
// teachers here (one or several, or the whole ամբիոն as a Հանձնաժողով).

import { useState } from "react";
import { Link } from "react-router-dom";
import PageTitle from "../../components/common/PageTitle.jsx";
import DataTable from "../../components/common/DataTable.jsx";
import FormDialog from "../../components/common/FormDialog.jsx";
import { GradeSheetStatusBadge } from "../../components/common/Badge.jsx";
import { FilterBar, DropdownFilter, SemesterFilter } from "../../components/common/Filters.jsx";
import { ArrowRightIcon, EditIcon } from "../../components/common/Icons.jsx";
import { useCurrentUser, useVisibleData } from "../../CurrentUser.jsx";
import { updateItem } from "../../data/database.js";
import {
  findById,
  subjectWithPlan,
  responsibleTeachersText,
  gradeSheetOf,
  teachersOfDepartment,
} from "../../data/lookups.js";
import { COMMISSION_LABEL, CURRENT_TERM, CURRENT_YEAR, GRADE_SHEET_STATUSES } from "../../data/constants.js";
import { semesterKey } from "../../helpers/semesters.js";
import { fullName, toSelectOptions } from "../../helpers/format.js";

export default function HeadOfDepartmentPage() {
  const data = useVisibleData();
  const { ledDepartment } = useCurrentUser();
  const [semester, setSemester] = useState(semesterKey(CURRENT_YEAR, CURRENT_TERM));
  const [status, setStatus] = useState("");
  const [editing, setEditing] = useState(null); // the subject whose responsible teachers are being changed

  const teachers = teachersOfDepartment(data, ledDepartment.id).filter((teacher) => teacher.isActive);

  const rows = data.teachingAssignments
    .filter(
      (assignment) =>
        assignment.semester === semester &&
        findById(data.subjects, assignment.subjectId).departmentId === ledDepartment.id,
    )
    .map((assignment) => ({
      ...assignment,
      group: findById(data.groups, assignment.groupId),
      subject: subjectWithPlan(data, assignment),
      gradeSheet: gradeSheetOf(data, assignment.id),
    }))
    .filter((row) => !status || row.gradeSheet?.status === status)
    .sort(
      (first, second) =>
        first.group.code.localeCompare(second.group.code) ||
        first.subject.name.localeCompare(second.subject.name, "hy"),
    );

  const waitingCount = rows.filter((row) => row.gradeSheet?.status === "headReview").length;

  const fields = [
    { name: "byCommission", label: `${COMMISSION_LABEL} (ամբողջ ամբիոնը)`, type: "yesno", fullWidth: true },
    {
      name: "responsibleTeacherIds",
      label: "Պատասխանատու դասախոսներ",
      type: "checkboxes",
      required: true,
      fullWidth: true,
      options: teachers.map((teacher) => ({ value: teacher.id, label: fullName(teacher) })),
      hiddenWhen: (values) => values.byCommission,
    },
  ];

  const save = (values) => {
    updateItem("teachingAssignments", editing.id, {
      byCommission: values.byCommission,
      responsibleTeacherIds: values.responsibleTeacherIds,
    });
    setEditing(null);
  };

  const columns = [
    { key: "group", label: "Խումբ", render: (row) => row.group.code },
    { key: "subject", label: "Առարկա", render: (row) => row.subject.name },
    { key: "lecturer", label: "Դասախոսություն", render: (row) => fullName(findById(data.users, row.lecturerId)) },
    {
      key: "labTeacher",
      label: "Լաբ. / գործնական",
      render: (row) => (row.labTeacherId ? fullName(findById(data.users, row.labTeacherId)) : "—"),
    },
    {
      key: "responsible",
      label: "Պատասխանատու",
      render: (row) => (
        <div className="responsible-cell">
          <span>{responsibleTeachersText(data, row)}</span>
          {row.gradeSheet?.status !== "approved" && (
            <button type="button" className="icon-btn" title="Փոխել պատասխանատուներին" onClick={() => setEditing(row)}>
              <EditIcon size={16} />
            </button>
          )}
        </div>
      ),
    },
    {
      key: "status",
      label: "Տեղեկագիր",
      render: (row) => row.gradeSheet && <GradeSheetStatusBadge status={row.gradeSheet.status} />,
    },
    {
      key: "open",
      label: "",
      className: "table__actions",
      render: (row) =>
        row.gradeSheet && (
          <Link to={`/sheets/${row.gradeSheet.id}`} className="btn btn--ghost btn--sm">
            Բացել <ArrowRightIcon size={16} />
          </Link>
        ),
    },
  ];

  return (
    <>
      <PageTitle
        title={ledDepartment.name}
        subtitle={
          waitingCount ? `${waitingCount} տեղեկագիր սպասում է ձեր ստուգմանը` : "Ստուգման սպասող տեղեկագրեր չկան"
        }
      />

      <FilterBar>
        <div className="filter-row">
          <SemesterFilter value={semester} onChange={setSemester} />
          <DropdownFilter
            label="Տեղեկագրի կարգավիճակ"
            value={status}
            onChange={setStatus}
            allOptionLabel="Բոլորը"
            options={toSelectOptions(GRADE_SHEET_STATUSES)}
          />
        </div>
      </FilterBar>

      <section className="card card--flush">
        <DataTable columns={columns} rows={rows} emptyText="Այս կիսամյակում առարկաներ չկան" />
      </section>

      {editing && (
        <FormDialog
          title={`Պատասխանատուներ · ${editing.group.code} · ${editing.subject.name}`}
          fields={fields}
          initialValues={editing}
          onSubmit={save}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}
