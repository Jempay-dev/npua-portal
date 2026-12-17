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

// Առարկաներ = the ուսումնական պլան of one specialty.
// A subject (name + ամբիոն) is shared; semester, credits and type are set per specialty.
// Filters: (Ինստիտուտ →) Ամբիոն → Մասնագիտություն (one is always chosen) → Կիսամյակ.
// The Ուսումնական մաս sees every plan, view only.

const NEW_SUBJECT = "new";
const SEMESTER_NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({ value: String(n), label: `${n}-րդ կիսամյակ` }));

export default function SubjectsPage() {
  const data = useVisibleData();
  const { can } = useCurrentUser();
  const canEdit = can("editData");

  const place = useStructureFilter(data);
  const [search, setSearch] = useState("");
  const [semesterNo, setSemesterNo] = useState("");
  const [editing, setEditing] = useState(null);

  // No specialty picked yet → the first one that fits the other filters.
  const specialty = findById(place.specialties, place.specialtyId) ?? place.specialties[0];
  const specialtyId = specialty?.id;

  const rows = data.curriculum
    .filter((c) => c.specialtyId === specialtyId)
    .map((c) => ({ ...c, subject: findById(data.subjects, c.subjectId) }))
    .filter((r) => textMatches(r.subject.name, search) && (!semesterNo || r.semesterNo === Number(semesterNo)))
    .sort((a, b) => a.semesterNo - b.semesterNo || a.subject.name.localeCompare(b.subject.name, "hy"));

  const departmentOptions = data.departments.map((d) => ({ value: d.id, label: d.name }));
  const isNew = editing && !editing.id;

  // Subjects that are not in this specialty's plan yet, plus "new subject".
  const subjectChoices = [
    { value: NEW_SUBJECT, label: "+ Նոր առարկա" },
    ...data.subjects
      .filter((s) => !data.curriculum.some((c) => c.specialtyId === specialtyId && c.subjectId === s.id))
      .map((s) => ({ value: s.id, label: s.name })),
  ];
  const typingName = (v) => !isNew || v.subjectId === NEW_SUBJECT;

  const fields = [
    {
      name: "subjectId",
      label: "Առարկա",
      type: "select",
      required: true,
      full: true,
      options: subjectChoices,
      hidden: () => !isNew,
    },
    { name: "name", label: "Անվանում", required: true, full: true, hidden: (v) => !typingName(v) },
    {
      name: "departmentId",
      label: "Ամբիոն",
      type: "select",
      required: true,
      full: true,
      options: departmentOptions,
      hidden: (v) => !typingName(v),
    },
    { name: "semesterNo", label: "Կիսամյակ", type: "select", required: true, options: SEMESTER_NUMBERS },
    { name: "credits", label: "Կրեդիտ", type: "number", required: true },
    {
      name: "type",
      label: "Տեսակ",
      type: "select",
      required: true,
      full: true,
      options: toSelectOptions(ASSESSMENT_TYPES),
    },
  ];

  const save = (values) => {
    const current = readDatabase();
    let subjects = current.subjects;
    let subjectId = isNew ? values.subjectId : editing.subjectId;

    if (subjectId === NEW_SUBJECT) {
      subjectId = newId("s");
      subjects = [...subjects, { id: subjectId, name: values.name, departmentId: values.departmentId }];
    } else if (!isNew) {
      // Name and ամբիոն belong to the subject, so they change in every specialty.
      subjects = subjects.map((s) =>
        s.id === subjectId ? { ...s, name: values.name, departmentId: values.departmentId } : s,
      );
    }

    const plan = { semesterNo: Number(values.semesterNo), credits: values.credits, type: values.type };
    const curriculum = isNew
      ? [...current.curriculum, { id: newId("c"), specialtyId, subjectId, ...plan }]
      : current.curriculum.map((c) => (c.id === editing.id ? { ...c, ...plan } : c));

    updateDatabase({ subjects, curriculum });
    setEditing(null);
  };

  const remove = (row) => {
    const used = data.assignments.some(
      (a) => a.subjectId === row.subjectId && findById(data.groups, a.groupId)?.specialtyId === specialtyId,
    );
    if (used) return alert("Այս առարկան օգտագործվում է բեռնվածության մեջ և չի կարող հանվել պլանից։");
    if (confirm(`Հանե՞լ «${row.subject.name}» առարկան այս մասնագիտության պլանից։`)) removeItem("curriculum", row.id);
  };

  const columns = [
    { key: "name", label: "Առարկա", render: (r) => r.subject.name },
    {
      key: "department",
      label: "Դասավանդող ամբիոն",
      render: (r) => findById(data.departments, r.subject.departmentId)?.name,
    },
    { key: "semesterNo", label: "Կիսամյակ", className: "num" },
    { key: "credits", label: "Կրեդիտ", className: "num" },
    {
      key: "type",
      label: "Տեսակ",
      render: (r) => <Badge tone={r.type === "exam" ? "info" : "neutral"}>{ASSESSMENT_TYPES[r.type]}</Badge>,
    },
    {
      key: "actions",
      label: "",
      className: "table__actions",
      render: (r) =>
        canEdit && (
          <div className="row-actions">
            <button
              type="button"
              className="icon-btn"
              title="Խմբագրել"
              onClick={() =>
                setEditing({
                  ...r,
                  name: r.subject.name,
                  departmentId: r.subject.departmentId,
                  semesterNo: String(r.semesterNo),
                })
              }
            >
              <EditIcon />
            </button>
            <button type="button" className="icon-btn icon-btn--danger" title="Հանել պլանից" onClick={() => remove(r)}>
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
        actions={
          canEdit &&
          specialty && (
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => setEditing({ subjectId: NEW_SUBJECT, type: "exam" })}
            >
              <PlusIcon /> Ավելացնել առարկա
            </button>
          )
        }
      />

      <FilterBar>
        <div className="filter-row">
          <StructureFilters place={place} specialtyAllLabel={null} />
          <DropdownFilter
            label="Կիսամյակ"
            value={semesterNo}
            onChange={setSemesterNo}
            allLabel="Բոլոր կիսամյակները"
            options={SEMESTER_NUMBERS}
          />
        </div>
        <SearchBox value={search} onChange={setSearch} placeholder="Որոնել ըստ անվանման" />
      </FilterBar>

      <section className="card card--flush">
        <DataTable columns={columns} rows={rows} empty="Առարկաներ չեն գտնվել" />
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
