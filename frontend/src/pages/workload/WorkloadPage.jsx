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

// Բեռնվածություն: which teacher teaches which subject to which group.
// The ամբիոնի վարիչ later picks the responsible teacher (see HeadOfDepartmentPage).
// Only the դեկանատ's own ինստիտուտ. Filters: Ամբիոն → Մասնագիտություն → Խումբ, then the semester.

export default function WorkloadPage() {
  const data = useVisibleData();
  const place = useStructureFilter(data);
  const { can } = useCurrentUser();
  const canEdit = can("manageAccounts");

  const [semester, setSemester] = useState(semesterKey(CURRENT_YEAR, CURRENT_TERM));
  const [groupId, setGroupId] = useState("");
  const [editing, setEditing] = useState(null);

  const groupChoices = data.groups.filter((g) => place.specialtyMatches(g.specialtyId));
  const shownGroupId = groupChoices.some((g) => g.id === groupId) ? groupId : "";

  const rows = data.assignments
    .filter(
      (a) =>
        a.semester === semester &&
        groupChoices.some((g) => g.id === a.groupId) &&
        (!shownGroupId || a.groupId === shownGroupId),
    )
    .map((a) => ({
      ...a,
      group: findById(data.groups, a.groupId),
      subject: subjectWithPlan(data, a),
      sheet: gradeSheetOf(data, a.id),
    }))
    .sort((a, b) => a.group.code.localeCompare(b.group.code) || a.subject.name.localeCompare(b.subject.name, "hy"));

  const groupOptions = data.groups.map((g) => ({ value: g.id, label: g.code }));
  const teacherOptions = data.users
    .filter((u) => u.type === "department")
    .map((t) => ({ value: t.id, label: `${fullName(t)} (${findById(data.departments, t.departmentId)?.name})` }));

  // Only subjects of the group's specialty plan for its current semester of study.
  const subjectOptionsFor = (id) => {
    const group = findById(data.groups, id);
    return data.curriculum
      .filter((c) => c.specialtyId === group.specialtyId && c.semesterNo === groupSemesterNumber(group, semester))
      .map((c) => ({ value: c.subjectId, label: findById(data.subjects, c.subjectId).name }));
  };

  const save = (values) => {
    const teachers = { lecturerId: values.lecturerId, labTeacherId: values.labTeacherId || null };

    if (editing.id) {
      updateItem("assignments", editing.id, teachers);
    } else {
      // A new assignment also gets an empty grade sheet.
      const current = readDatabase();
      const assignment = {
        id: newId("a"),
        semester,
        groupId: values.groupId,
        subjectId: values.subjectId,
        responsibleIds: [values.lecturerId],
        commission: false,
        ...teachers,
      };
      const sheet = { id: newId("sh"), assignmentId: assignment.id, status: "draft", signature: null, rows: {} };
      updateDatabase({
        assignments: [...current.assignments, assignment],
        sheets: [...current.sheets, sheet],
      });
    }
    setEditing(null);
  };

  const remove = (row) => {
    if (row.sheet && row.sheet.status !== "draft") {
      return alert("Տեղեկագիրն արդեն ուղարկված է, այս կապը չի կարող ջնջվել։");
    }
    if (!confirm(`Ջնջե՞լ ${row.group.code} · ${row.subject.name} կապը։`)) return;
    const current = readDatabase();
    updateDatabase({
      assignments: current.assignments.filter((a) => a.id !== row.id),
      sheets: current.sheets.filter((s) => s.assignmentId !== row.id),
    });
  };

  const columns = [
    { key: "group", label: "Խումբ", render: (r) => r.group.code },
    { key: "subject", label: "Առարկա", render: (r) => r.subject.name },
    { key: "type", label: "Տեսակ", render: (r) => ASSESSMENT_TYPES[r.subject.type] },
    { key: "lecturer", label: "Դասախոսություն", render: (r) => fullName(findById(data.users, r.lecturerId)) },
    {
      key: "lab",
      label: "Լաբ. / գործնական",
      render: (r) => (r.labTeacherId ? fullName(findById(data.users, r.labTeacherId)) : "—"),
    },
    { key: "responsible", label: "Պատասխանատու", render: (r) => responsibleTeachersText(data, r) },
    { key: "status", label: "Տեղեկագիր", render: (r) => r.sheet && <GradeSheetStatusBadge status={r.sheet.status} /> },
    {
      key: "actions",
      label: "",
      className: "table__actions",
      render: (r) =>
        canEdit && (
          <div className="row-actions">
            <button type="button" className="icon-btn" title="Խմբագրել" onClick={() => setEditing(r)}>
              <EditIcon />
            </button>
            <button type="button" className="icon-btn icon-btn--danger" title="Ջնջել" onClick={() => remove(r)}>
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
        actions={
          canEdit && (
            <button type="button" className="btn btn--primary" onClick={() => setEditing({})}>
              <PlusIcon /> Նոր կապ
            </button>
          )
        }
      />

      <FilterBar>
        <div className="filter-row">
          <StructureFilters place={place} />
          <DropdownFilter
            label="Խումբ"
            value={shownGroupId}
            onChange={setGroupId}
            allLabel="Բոլոր խմբերը"
            options={groupChoices.map((g) => ({ value: g.id, label: g.code }))}
          />
          <SemesterFilter value={semester} onChange={setSemester} />
        </div>
      </FilterBar>

      <section className="card card--flush">
        <DataTable columns={columns} rows={rows} empty="Այս կիսամյակի համար կապեր չկան" />
      </section>

      {editing && (
        <WorkloadForm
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

// For a new assignment the form has two steps: first the group,
// then the subject list (filtered for that group) and the teachers.
function WorkloadForm({ editing, groupOptions, teacherOptions, subjectOptionsFor, onSubmit, onClose }) {
  const [groupId, setGroupId] = useState(editing.groupId ?? "");
  const isNew = !editing.id;

  if (isNew && !groupId) {
    return (
      <FormDialog
        title="Նոր կապ — ընտրեք խումբը"
        submitLabel="Շարունակել"
        fields={[
          { name: "groupId", label: "Խումբ", type: "select", required: true, full: true, options: groupOptions },
        ]}
        onSubmit={(v) => setGroupId(v.groupId)}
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
            full: true,
            options: subjectOptionsFor(groupId),
          },
        ]
      : []),
    {
      name: "lecturerId",
      label: "Դասախոսություն",
      type: "select",
      required: true,
      full: true,
      options: teacherOptions,
    },
    {
      name: "labTeacherId",
      label: "Լաբ. / գործնական (ըստ ցանկության)",
      type: "select",
      full: true,
      options: teacherOptions,
    },
  ];

  return (
    <FormDialog
      title={isNew ? "Նոր կապ" : "Խմբագրել կապը"}
      fields={fields}
      initialValues={editing}
      onSubmit={(values) => onSubmit({ ...values, groupId })}
      onClose={onClose}
    />
  );
}
