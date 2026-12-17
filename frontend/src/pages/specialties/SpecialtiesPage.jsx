// Մասնագիտություններ: every specialty with its ամբիոն, groups and number of students.
// The դեկանատ adds / edits / deletes its own ինստիտուտ's specialties; the Ուսումնական մաս sees all, view only.
// Deleting a specialty that still has groups first moves those groups to another specialty
// of the same ինստիտուտ (they then follow that specialty's study plan).

import { useState } from "react";
import PageTitle from "../../components/common/PageTitle.jsx";
import DataTable from "../../components/common/DataTable.jsx";
import FormDialog from "../../components/common/FormDialog.jsx";
import MoveAndDeleteDialog from "../../components/common/MoveAndDeleteDialog.jsx";
import { FilterBar, SearchBox, ToggleButtons } from "../../components/common/Filters.jsx";
import StructureFilters, { useStructureFilter } from "../../components/common/StructureFilters.jsx";
import { EditIcon, PlusIcon, TrashIcon } from "../../components/common/Icons.jsx";
import { useCurrentUser, useVisibleData } from "../../CurrentUser.jsx";
import { addItem, readDatabase, newId, updateDatabase } from "../../data/database.js";
import { findById, instituteShortNameOf, studentsOfGroup } from "../../data/lookups.js";
import { DEGREE_LEVELS } from "../../data/constants.js";
import { textMatches, toSelectOptions } from "../../helpers/format.js";

export default function SpecialtiesPage() {
  const data = useVisibleData();
  const { hasPermission, isAcademicOffice } = useCurrentUser();
  const canEdit = hasPermission("editStudyData");

  const structureFilter = useStructureFilter(data);
  const [search, setSearch] = useState("");
  const [level, setLevel] = useState("");
  const [editing, setEditing] = useState(null); // null = form closed, {} = a new specialty, a specialty = edit it
  const [deleting, setDeleting] = useState(null); // a specialty with groups, waiting for "move to"

  const groupsOf = (specialty) => data.groups.filter((group) => group.specialtyId === specialty.id);
  const studentCountOf = (specialty) =>
    groupsOf(specialty).reduce((sum, group) => sum + studentsOfGroup(data, group.id).length, 0);

  const rows = data.specialties.filter(
    (specialty) =>
      structureFilter.departmentMatches(specialty.departmentId) &&
      (!level || specialty.level === level) &&
      textMatches(specialty.name, search),
  );

  const fields = [
    { name: "name", label: "Անվանում", required: true, fullWidth: true },
    { name: "level", label: "Աստիճան", type: "select", required: true, options: toSelectOptions(DEGREE_LEVELS) },
    { name: "qualification", label: "Որակավորում", required: true, fullWidth: true },
    {
      name: "departmentId",
      label: "Ամբիոն",
      type: "select",
      required: true,
      fullWidth: true,
      options: data.departments.map((department) => ({ value: department.id, label: department.name })),
    },
  ];

  const save = (values) => {
    // No codes: a specialty is told apart by its name and level (the same name may exist as bachelor and master).
    const name = values.name.trim();
    const isTaken = readDatabase().specialties.some(
      (other) => other.name === name && other.level === values.level && other.id !== editing.id,
    );
    if (isTaken) return alert("Այս անվանումով և աստիճանով մասնագիտություն արդեն կա։");
    const specialty = { ...values, name };
    const current = readDatabase();

    if (editing.id) {
      // Groups copy their specialty's level, so keep them in step.
      updateDatabase({
        specialties: current.specialties.map((other) => (other.id === editing.id ? { ...other, ...specialty } : other)),
        groups: current.groups.map((group) =>
          group.specialtyId === editing.id ? { ...group, level: specialty.level } : group,
        ),
      });
    } else {
      addItem("specialties", { id: newId("sp"), ...specialty });
    }
    setEditing(null);
  };

  // A specialty is deleted together with its study plan.
  const deleteSpecialty = (current, specialtyId, groups) =>
    updateDatabase({
      groups,
      specialties: current.specialties.filter((other) => other.id !== specialtyId),
      studyPlan: current.studyPlan.filter((row) => row.specialtyId !== specialtyId),
    });

  const remove = (specialty) => {
    if (groupsOf(specialty).length > 0) return setDeleting(specialty);
    if (!confirm(`Ջնջե՞լ «${specialty.name}» մասնագիտությունը (և նրա ուսումնական պլանը)։`)) return;
    const current = readDatabase();
    deleteSpecialty(current, specialty.id, current.groups);
  };

  const moveAndDelete = (targetId) => {
    const current = readDatabase();
    const target = findById(current.specialties, targetId);
    const groups = current.groups.map((group) =>
      group.specialtyId === deleting.id ? { ...group, specialtyId: target.id, level: target.level } : group,
    );
    deleteSpecialty(current, deleting.id, groups);
    setDeleting(null);
  };

  const columns = [
    { key: "name", label: "Մասնագիտություն", className: "strong" },
    { key: "level", label: "Աստիճան", render: (specialty) => DEGREE_LEVELS[specialty.level].label },
    { key: "qualification", label: "Որակավորում" },
    isAcademicOffice && {
      key: "institute",
      label: "Ինստիտուտ",
      render: (specialty) => instituteShortNameOf(data, findById(data.departments, specialty.departmentId)),
    },
    {
      key: "department",
      label: "Ամբիոն",
      render: (specialty) => findById(data.departments, specialty.departmentId)?.name ?? "—",
    },
    {
      key: "groups",
      label: "Խմբեր",
      render: (specialty) =>
        groupsOf(specialty)
          .map((group) => group.code)
          .join(", ") || "—",
    },
    { key: "students", label: "Ուսանողներ", className: "num", render: studentCountOf },
    canEdit && {
      key: "actions",
      label: "",
      className: "table__actions",
      render: (specialty) => (
        <div className="row-actions">
          <button type="button" className="icon-btn" title="Խմբագրել" onClick={() => setEditing(specialty)}>
            <EditIcon />
          </button>
          <button type="button" className="icon-btn icon-btn--danger" title="Ջնջել" onClick={() => remove(specialty)}>
            <TrashIcon />
          </button>
        </div>
      ),
    },
  ].filter(Boolean);

  const clearFilters = () => {
    setSearch("");
    setLevel("");
    structureFilter.clear();
  };

  return (
    <>
      <PageTitle
        title="Մասնագիտություններ"
        subtitle={`${rows.length} մասնագիտություն`}
        buttons={
          canEdit && (
            <button type="button" className="btn btn--primary" onClick={() => setEditing({ level: "bachelor" })}>
              <PlusIcon /> Ավելացնել մասնագիտություն
            </button>
          )
        }
      />

      <FilterBar>
        <SearchBox value={search} onChange={setSearch} placeholder="Որոնել ըստ անվանման" />
        <div className="filter-row">
          <StructureFilters filter={structureFilter} showSpecialty={false} />
        </div>
        <div className="filter-row filter-row--end">
          <ToggleButtons
            label="Աստիճան"
            value={level}
            onChange={setLevel}
            options={[
              { value: "", label: "Բոլորը" },
              ...Object.entries(DEGREE_LEVELS).map(([value, degree]) => ({ value, label: degree.label })),
            ]}
          />
          <button type="button" className="link-btn" onClick={clearFilters}>
            Մաքրել զտիչները
          </button>
        </div>
      </FilterBar>

      <section className="card card--flush">
        <DataTable columns={columns} rows={rows} emptyText="Մասնագիտություններ չեն գտնվել" />
      </section>

      {editing && (
        <FormDialog
          title={editing.id ? "Խմբագրել մասնագիտությունը" : "Նոր մասնագիտություն"}
          fields={fields}
          initialValues={editing}
          onSubmit={save}
          onClose={() => setEditing(null)}
        />
      )}

      {deleting && (
        <MoveAndDeleteDialog
          title="Ջնջել մասնագիտությունը"
          itemName={deleting.name}
          contents={[`${groupsOf(deleting).length} խումբ (${studentCountOf(deleting)} ուսանող)`]}
          targetLabel="Տեղափոխել խմբերը մասնագիտություն"
          targets={data.specialties
            .filter((specialty) => specialty.id !== deleting.id)
            .map((specialty) => ({
              value: specialty.id,
              label: `${specialty.name} (${DEGREE_LEVELS[specialty.level].label})`,
            }))}
          onConfirm={moveAndDelete}
          onClose={() => setDeleting(null)}
        />
      )}
    </>
  );
}
