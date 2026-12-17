// Առարկաներ = the ուսումնական պլան (study plan) of one specialty.
// A subject (name + ամբիոն) is shared by every specialty that studies it; semester, credits and
// assessment are set per specialty, in its study plan.
// Filters: (Ինստիտուտ →) Ամբիոն → Մասնագիտություն (one is always chosen) → Կիսամյակ.
// The Ուսումնական մաս sees every plan, view only.

import { useState } from "react";
import PageTitle from "../../components/common/PageTitle.jsx";
import DataTable from "../../components/common/DataTable.jsx";
import FormDialog from "../../components/common/FormDialog.jsx";
import Badge from "../../components/common/Badge.jsx";
import { FilterBar, SearchBox, DropdownFilter } from "../../components/common/Filters.jsx";
import StructureFilters, { useStructureFilter } from "../../components/common/StructureFilters.jsx";
import { EditIcon, PlusIcon, TrashIcon } from "../../components/common/Icons.jsx";
import { useCurrentUser, useVisibleData } from "../../CurrentUser.jsx";
import { readDatabase, newId, removeItem, updateDatabase } from "../../data/database.js";
import { findById } from "../../data/lookups.js";
import { ASSESSMENT_TYPES } from "../../data/constants.js";
import { textMatches, toSelectOptions } from "../../helpers/format.js";
import { ordinal } from "../../helpers/semesters.js";

// The value of "+ Նոր առարկա" in the subject dropdown.
const NEW_SUBJECT = "new";
const SEMESTER_NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8].map((number) => ({
  value: String(number),
  label: `${ordinal(number)} կիսամյակ`,
}));

export default function SubjectsPage() {
  const data = useVisibleData();
  const { hasPermission } = useCurrentUser();
  const canEdit = hasPermission("editStudyData");

  const structureFilter = useStructureFilter(data);
  const [search, setSearch] = useState("");
  const [semesterNumber, setSemesterNumber] = useState("");
  const [editing, setEditing] = useState(null); // null = form closed, a study plan row (or a new one) = edit it

  // No specialty picked yet → the first one that fits the other filters.
  const specialty =
    findById(structureFilter.specialtyChoices, structureFilter.specialtyId) ?? structureFilter.specialtyChoices[0];
  const specialtyId = specialty?.id;

  const rows = data.studyPlan
    .filter((planRow) => planRow.specialtyId === specialtyId)
    .map((planRow) => ({ ...planRow, subject: findById(data.subjects, planRow.subjectId) }))
    .filter(
      (row) =>
        textMatches(row.subject.name, search) && (!semesterNumber || row.semesterNumber === Number(semesterNumber)),
    )
    .sort(
      (first, second) =>
        first.semesterNumber - second.semesterNumber || first.subject.name.localeCompare(second.subject.name, "hy"),
    );

  const departmentOptions = data.departments.map((department) => ({ value: department.id, label: department.name }));
  const isNew = editing && !editing.id;

  // Subjects that are not in this specialty's plan yet, plus "new subject".
  const subjectChoices = [
    { value: NEW_SUBJECT, label: "+ Նոր առարկա" },
    ...data.subjects
      .filter(
        (subject) =>
          !data.studyPlan.some((planRow) => planRow.specialtyId === specialtyId && planRow.subjectId === subject.id),
      )
      .map((subject) => ({ value: subject.id, label: subject.name })),
  ];
  // The name and ամբիոն are typed when editing, or when "+ Նոր առարկա" is chosen.
  const isTypingName = (values) => !isNew || values.subjectId === NEW_SUBJECT;

  const fields = [
    {
      name: "subjectId",
      label: "Առարկա",
      type: "select",
      required: true,
      fullWidth: true,
      options: subjectChoices,
      hiddenWhen: () => !isNew,
    },
    { name: "name", label: "Անվանում", required: true, fullWidth: true, hiddenWhen: (values) => !isTypingName(values) },
    {
      name: "departmentId",
      label: "Ամբիոն",
      type: "select",
      required: true,
      fullWidth: true,
      options: departmentOptions,
      hiddenWhen: (values) => !isTypingName(values),
    },
    { name: "semesterNumber", label: "Կիսամյակ", type: "select", required: true, options: SEMESTER_NUMBERS },
    { name: "credits", label: "Կրեդիտ", type: "number", required: true },
    {
      name: "assessment",
      label: "Տեսակ",
      type: "select",
      required: true,
      fullWidth: true,
      options: toSelectOptions(ASSESSMENT_TYPES),
    },
  ];

  const save = (values) => {
    const current = readDatabase();
    // A subject is told apart by its name and its ամբիոն.
    if (isTypingName(values)) {
      const name = values.name.trim();
      const isTaken = current.subjects.some(
        (subject) =>
          subject.name === name && subject.departmentId === values.departmentId && subject.id !== editing.subjectId,
      );
      if (isTaken) return alert("Այս ամբիոնն արդեն ունի այս անվանումով առարկա։");
    }
    let subjects = current.subjects;
    let subjectId = isNew ? values.subjectId : editing.subjectId;

    if (subjectId === NEW_SUBJECT) {
      subjectId = newId("s");
      subjects = [...subjects, { id: subjectId, name: values.name, departmentId: values.departmentId }];
    } else if (!isNew) {
      // The name and ամբիոն belong to the subject, so they change in every specialty.
      subjects = subjects.map((subject) =>
        subject.id === subjectId ? { ...subject, name: values.name, departmentId: values.departmentId } : subject,
      );
    }

    const plan = {
      semesterNumber: Number(values.semesterNumber),
      credits: values.credits,
      assessment: values.assessment,
    };
    const studyPlan = isNew
      ? [...current.studyPlan, { id: newId("p"), specialtyId, subjectId, ...plan }]
      : current.studyPlan.map((planRow) => (planRow.id === editing.id ? { ...planRow, ...plan } : planRow));

    updateDatabase({ subjects, studyPlan });
    setEditing(null);
  };

  const remove = (row) => {
    const isTaught = data.teachingAssignments.some(
      (assignment) =>
        assignment.subjectId === row.subjectId &&
        findById(data.groups, assignment.groupId)?.specialtyId === specialtyId,
    );
    if (isTaught) return alert("Այս առարկան օգտագործվում է բեռնվածության մեջ և չի կարող հանվել պլանից։");
    if (confirm(`Հանե՞լ «${row.subject.name}» առարկան այս մասնագիտության պլանից։`)) removeItem("studyPlan", row.id);
  };

  const columns = [
    { key: "name", label: "Առարկա", render: (row) => row.subject.name },
    {
      key: "department",
      label: "Դասավանդող ամբիոն",
      render: (row) => findById(data.departments, row.subject.departmentId)?.name,
    },
    { key: "semesterNumber", label: "Կիսամյակ", className: "num" },
    { key: "credits", label: "Կրեդիտ", className: "num" },
    {
      key: "assessment",
      label: "Տեսակ",
      render: (row) => (
        <Badge tone={row.assessment === "exam" ? "info" : "neutral"}>{ASSESSMENT_TYPES[row.assessment]}</Badge>
      ),
    },
    {
      key: "actions",
      label: "",
      className: "table__actions",
      render: (row) =>
        canEdit && (
          <div className="row-actions">
            <button
              type="button"
              className="icon-btn"
              title="Խմբագրել"
              onClick={() =>
                setEditing({
                  ...row,
                  name: row.subject.name,
                  departmentId: row.subject.departmentId,
                  semesterNumber: String(row.semesterNumber),
                })
              }
            >
              <EditIcon />
            </button>
            <button
              type="button"
              className="icon-btn icon-btn--danger"
              title="Հանել պլանից"
              onClick={() => remove(row)}
            >
              <TrashIcon />
            </button>
          </div>
        ),
    },
  ];

  return (
    <>
      <PageTitle
        title="Առարկաներ"
        subtitle={specialty ? `${specialty.name} · ${rows.length} առարկա` : "Մասնագիտություններ չկան"}
        buttons={
          canEdit &&
          specialty && (
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => setEditing({ subjectId: NEW_SUBJECT, assessment: "exam" })}
            >
              <PlusIcon /> Ավելացնել առարկա
            </button>
          )
        }
      />

      <FilterBar>
        <div className="filter-row">
          <StructureFilters filter={structureFilter} allSpecialtiesLabel={null} />
          <DropdownFilter
            label="Կիսամյակ"
            value={semesterNumber}
            onChange={setSemesterNumber}
            allOptionLabel="Բոլոր կիսամյակները"
            options={SEMESTER_NUMBERS}
          />
        </div>
        <SearchBox value={search} onChange={setSearch} placeholder="Որոնել ըստ անվանման" />
      </FilterBar>

      <section className="card card--flush">
        <DataTable columns={columns} rows={rows} emptyText="Առարկաներ չեն գտնվել" />
      </section>

      {editing && (
        <FormDialog
          title={isNew ? `Նոր առարկա · ${specialty.name}` : `Խմբագրել · ${specialty.name}`}
          fields={fields}
          initialValues={editing}
          onSubmit={save}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}
