// Բեռնվածություն: which teacher teaches which subject to which group, in one semester.
// Each line is a "teaching assignment"; adding one also creates its empty grade sheet.
// The ամբիոնի վարիչ then picks the responsible teachers (see HeadOfDepartmentPage).
// Only the դեկանատ's own ինստիտուտ. Filters: Ամբիոն → Մասնագիտություն → Խումբ, then the semester.

import { useState } from "react";
import PageTitle from "../../components/common/PageTitle.jsx";
import DataTable from "../../components/common/DataTable.jsx";
import FormDialog from "../../components/common/FormDialog.jsx";
import { GradeSheetStatusBadge } from "../../components/common/Badge.jsx";
import { FilterBar, DropdownFilter, SemesterFilter } from "../../components/common/Filters.jsx";
import StructureFilters, { useStructureFilter } from "../../components/common/StructureFilters.jsx";
import { EditIcon, PlusIcon, TrashIcon } from "../../components/common/Icons.jsx";
import { useCurrentUser, useVisibleData } from "../../CurrentUser.jsx";
import { readDatabase, newId, updateDatabase, updateItem } from "../../data/database.js";
import { findById, subjectWithPlan, responsibleTeachersText, gradeSheetOf } from "../../data/lookups.js";
import { CURRENT_TERM, CURRENT_YEAR, ASSESSMENT_TYPES } from "../../data/constants.js";
import { groupSemesterNumber, semesterKey } from "../../helpers/semesters.js";
import { fullName } from "../../helpers/format.js";

export default function WorkloadPage() {
  const data = useVisibleData();
  const structureFilter = useStructureFilter(data);
  const { hasPermission } = useCurrentUser();
  const canEdit = hasPermission("editStudyData");

  const [semester, setSemester] = useState(semesterKey(CURRENT_YEAR, CURRENT_TERM));
  const [groupId, setGroupId] = useState("");
  const [editing, setEditing] = useState(null); // null = form closed, {} = a new one, a teaching assignment = edit it

  const groupChoices = data.groups.filter((group) => structureFilter.specialtyMatches(group.specialtyId));
  const selectedGroupId = groupChoices.some((group) => group.id === groupId) ? groupId : "";

  const rows = data.teachingAssignments
    .filter(
      (assignment) =>
        assignment.semester === semester &&
        groupChoices.some((group) => group.id === assignment.groupId) &&
        (!selectedGroupId || assignment.groupId === selectedGroupId),
    )
    .map((assignment) => ({
      ...assignment,
      group: findById(data.groups, assignment.groupId),
      subject: subjectWithPlan(data, assignment),
      gradeSheet: gradeSheetOf(data, assignment.id),
    }))
    .sort(
      (first, second) =>
        first.group.code.localeCompare(second.group.code) ||
        first.subject.name.localeCompare(second.subject.name, "hy"),
    );

  const groupOptions = data.groups.map((group) => ({ value: group.id, label: group.code }));
  const teacherOptions = data.users
    .filter((account) => account.type === "teacher")
    .map((teacher) => ({
      value: teacher.id,
      label: `${fullName(teacher)} (${findById(data.departments, teacher.departmentId)?.name})`,
    }));

  // Only subjects of the group's study plan for its semester of study in the chosen semester,
  // and only those the group doesn't have yet (a subject is taught to a group once a semester).
  const subjectOptionsFor = (chosenGroupId) => {
    const group = findById(data.groups, chosenGroupId);
    const isAlreadyTaught = (subjectId) =>
      data.teachingAssignments.some(
        (assignment) =>
          assignment.groupId === group.id && assignment.semester === semester && assignment.subjectId === subjectId,
      );
    return data.studyPlan
      .filter(
        (planRow) =>
          planRow.specialtyId === group.specialtyId &&
          planRow.semesterNumber === groupSemesterNumber(group, semester) &&
          !isAlreadyTaught(planRow.subjectId),
      )
      .map((planRow) => ({ value: planRow.subjectId, label: findById(data.subjects, planRow.subjectId).name }));
  };

  const save = (values) => {
    const teachers = { lecturerId: values.lecturerId, labTeacherId: values.labTeacherId || null };

    if (editing.id) {
      updateItem("teachingAssignments", editing.id, teachers);
    } else {
      // A new teaching assignment also gets an empty grade sheet.
      const current = readDatabase();
      const teachingAssignment = {
        id: newId("a"),
        semester,
        groupId: values.groupId,
        subjectId: values.subjectId,
        responsibleTeacherIds: [values.lecturerId],
        byCommission: false,
        ...teachers,
      };
      const gradeSheet = {
        id: newId("sh"),
        teachingAssignmentId: teachingAssignment.id,
        status: "draft",
        signature: null,
        gradesByStudent: {},
      };
      updateDatabase({
        teachingAssignments: [...current.teachingAssignments, teachingAssignment],
        gradeSheets: [...current.gradeSheets, gradeSheet],
      });
    }
    setEditing(null);
  };

  const remove = (row) => {
    if (row.gradeSheet && row.gradeSheet.status !== "draft") {
      return alert("Տեղեկագիրն արդեն ուղարկված է, այս կապը չի կարող ջնջվել։");
    }
    if (!confirm(`Ջնջե՞լ ${row.group.code} · ${row.subject.name} կապը։`)) return;
    const current = readDatabase();
    updateDatabase({
      teachingAssignments: current.teachingAssignments.filter((assignment) => assignment.id !== row.id),
      gradeSheets: current.gradeSheets.filter((gradeSheet) => gradeSheet.teachingAssignmentId !== row.id),
    });
  };

  const columns = [
    { key: "group", label: "Խումբ", render: (row) => row.group.code },
    { key: "subject", label: "Առարկա", render: (row) => row.subject.name },
    { key: "assessment", label: "Տեսակ", render: (row) => ASSESSMENT_TYPES[row.subject.assessment] },
    { key: "lecturer", label: "Դասախոսություն", render: (row) => fullName(findById(data.users, row.lecturerId)) },
    {
      key: "labTeacher",
      label: "Լաբ. / գործնական",
      render: (row) => (row.labTeacherId ? fullName(findById(data.users, row.labTeacherId)) : "—"),
    },
    { key: "responsible", label: "Պատասխանատու", render: (row) => responsibleTeachersText(data, row) },
    {
      key: "status",
      label: "Տեղեկագիր",
      render: (row) => row.gradeSheet && <GradeSheetStatusBadge status={row.gradeSheet.status} />,
    },
    {
      key: "actions",
      label: "",
      className: "table__actions",
      render: (row) =>
        canEdit && (
          <div className="row-actions">
            <button type="button" className="icon-btn" title="Խմբագրել" onClick={() => setEditing(row)}>
              <EditIcon />
            </button>
            <button type="button" className="icon-btn icon-btn--danger" title="Ջնջել" onClick={() => remove(row)}>
              <TrashIcon />
            </button>
          </div>
        ),
    },
  ];

  return (
    <>
      <PageTitle
        title="Բեռնվածություն"
        subtitle="Դասախոս ↔ առարկա ↔ խումբ կապեր"
        buttons={
          canEdit && (
            <button type="button" className="btn btn--primary" onClick={() => setEditing({})}>
              <PlusIcon /> Նոր կապ
            </button>
          )
        }
      />

      <FilterBar>
        <div className="filter-row">
          <StructureFilters filter={structureFilter} />
          <DropdownFilter
            label="Խումբ"
            value={selectedGroupId}
            onChange={setGroupId}
            allOptionLabel="Բոլոր խմբերը"
            options={groupChoices.map((group) => ({ value: group.id, label: group.code }))}
          />
          <SemesterFilter value={semester} onChange={setSemester} />
        </div>
      </FilterBar>

      <section className="card card--flush">
        <DataTable columns={columns} rows={rows} emptyText="Այս կիսամյակի համար կապեր չկան" />
      </section>

      {editing && (
        <TeachingAssignmentForm
          editing={editing}
          groupOptions={groupOptions}
          teacherOptions={teacherOptions}
          subjectOptionsFor={subjectOptionsFor}
          onSubmit={save}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}

// For a new teaching assignment the form has two steps: first the group,
// then the subject (only that group's subjects) and the teachers.
function TeachingAssignmentForm({ editing, groupOptions, teacherOptions, subjectOptionsFor, onSubmit, onClose }) {
  const [groupId, setGroupId] = useState(editing.groupId ?? "");
  const isNew = !editing.id;

  if (isNew && !groupId) {
    return (
      <FormDialog
        title="Նոր կապ — ընտրեք խումբը"
        submitLabel="Շարունակել"
        fields={[
          { name: "groupId", label: "Խումբ", type: "select", required: true, fullWidth: true, options: groupOptions },
        ]}
        onSubmit={(values) =>
          subjectOptionsFor(values.groupId).length > 0
            ? setGroupId(values.groupId)
            : alert("Այս խմբի բոլոր առարկաներն այս կիսամյակում արդեն ունեն դասախոս։")
        }
        onClose={onClose}
      />
    );
  }

  const fields = [
    ...(isNew
      ? [
          {
            name: "subjectId",
            label: "Առարկա",
            type: "select",
            required: true,
            fullWidth: true,
            options: subjectOptionsFor(groupId),
          },
        ]
      : []),
    {
      name: "lecturerId",
      label: "Դասախոսություն",
      type: "select",
      required: true,
      fullWidth: true,
      options: teacherOptions,
    },
    {
      name: "labTeacherId",
      label: "Լաբ. / գործնական (ըստ ցանկության)",
      type: "select",
      fullWidth: true,
      options: teacherOptions,
    },
  ];

  // `key` makes this a new form: otherwise it would keep the group step's values and miss its own fields.
  return (
    <FormDialog
      key="subject-and-teachers"
      title={isNew ? "Նոր կապ" : "Խմբագրել կապը"}
      fields={fields}
      initialValues={editing}
      onSubmit={(values) => onSubmit({ ...values, groupId })}
      onClose={onClose}
    />
  );
}
