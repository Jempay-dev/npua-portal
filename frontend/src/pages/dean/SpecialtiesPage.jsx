// Մասնագիտություններ: every specialty with its ամբիոն, groups and number of students.
// The դեկանատ adds / edits / deletes its own ինստիտուտ's specialties; the Ուսումնական մաս sees all, view only.
// Deleting a specialty that still has groups first moves those groups to another specialty
// of the same ինստիտուտ (they then follow that specialty's plan).

import { useState } from "react";
import PageHeader from "../../components/ui/PageHeader.jsx";
import DataTable from "../../components/ui/DataTable.jsx";
import FormModal from "../../components/ui/FormModal.jsx";
import MoveAndDeleteModal from "../../components/ui/MoveAndDeleteModal.jsx";
import { FilterBar, SearchBox, Segmented } from "../../components/ui/Filters.jsx";
import PlaceFilters, { usePlaceFilter } from "../../components/ui/PlaceFilters.jsx";
import { EditIcon, PlusIcon, TrashIcon } from "../../components/ui/Icons.jsx";
import { useAuth, useInstituteData } from "../../context/AuthContext.jsx";
import { addItem, getData, newId, setValues } from "../../data/store.js";
import { byId, instituteShortName, studentsOfGroup } from "../../data/queries.js";
import { LEVELS } from "../../data/constants.js";
import { matches, toOptions } from "../../utils/format.js";

export default function SpecialtiesPage() {
  const data = useInstituteData();
  const { can, isRector } = useAuth();
  const canEdit = can("editData");

  const place = usePlaceFilter(data);
  const [search, setSearch] = useState("");
  const [level, setLevel] = useState("");
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null); // a specialty with groups, waiting for "move to"

  const groupsOf = (specialty) => data.groups.filter((g) => g.specialtyId === specialty.id);
  const studentCount = (specialty) =>
    groupsOf(specialty).reduce((sum, g) => sum + studentsOfGroup(data, g.id).length, 0);

  const rows = data.specialties.filter(
    (s) => place.matchDepartment(s.departmentId) && (!level || s.level === level) && matches(s.name, search),
  );

  const fields = [
    { name: "name", label: "Անվանում", required: true, full: true },
    { name: "level", label: "Աստիճան", type: "select", required: true, options: toOptions(LEVELS) },
    { name: "qualification", label: "Որակավորում", required: true, full: true },
    {
      name: "departmentId",
      label: "Ամբիոն",
      type: "select",
      required: true,
      full: true,
      options: data.departments.map((d) => ({ value: d.id, label: d.name })),
    },
  ];

  const save = (values) => {
    // No codes: a specialty is told apart by its name and level (same name may exist as bachelor and master).
    const name = values.name.trim();
    if (getData().specialties.some((s) => s.name === name && s.level === values.level && s.id !== editing.id)) {
      return alert("Այս անվանումով և աստիճանով մասնագիտություն արդեն կա։");
    }
    const specialty = { ...values, name };
    const current = getData();

    if (editing.id) {
      // Groups copy their specialty's level, so keep them in step.
      setValues({
        specialties: current.specialties.map((s) => (s.id === editing.id ? { ...s, ...specialty } : s)),
        groups: current.groups.map((g) => (g.specialtyId === editing.id ? { ...g, level: specialty.level } : g)),
      });
    } else {
      addItem("specialties", { id: newId("sp"), ...specialty });
    }
    setEditing(null);
  };

  // An empty specialty is deleted together with its plan (curriculum).
  const deleteSpecialty = (current, id, groups) =>
    setValues({
      groups,
      specialties: current.specialties.filter((s) => s.id !== id),
      curriculum: current.curriculum.filter((c) => c.specialtyId !== id),
    });

  const remove = (specialty) => {
    if (groupsOf(specialty).length > 0) return setDeleting(specialty);
    if (!confirm(`Ջնջե՞լ «${specialty.name}» մասնագիտությունը (և նրա ուսումնական պլանը)։`)) return;
    const current = getData();
    deleteSpecialty(current, specialty.id, current.groups);
  };

  const moveAndDelete = (targetId) => {
    const current = getData();
    const target = byId(current.specialties, targetId);
    const groups = current.groups.map((g) =>
      g.specialtyId === deleting.id ? { ...g, specialtyId: target.id, level: target.level } : g,
    );
    deleteSpecialty(current, deleting.id, groups);
    setDeleting(null);
  };

  const columns = [
    { key: "name", label: "Մասնագիտություն", className: "strong" },
    { key: "level", label: "Աստիճան", render: (s) => LEVELS[s.level].label },
    { key: "qualification", label: "Որակավորում" },
    isRector && {
      key: "institute",
      label: "Ինստիտուտ",
      render: (s) => instituteShortName(data, byId(data.departments, s.departmentId)),
    },
    { key: "department", label: "Ամբիոն", render: (s) => byId(data.departments, s.departmentId)?.name ?? "—" },
    {
      key: "groups",
      label: "Խմբեր",
      render: (s) =>
        groupsOf(s)
          .map((g) => g.code)
          .join(", ") || "—",
    },
    { key: "students", label: "Ուսանողներ", className: "num", render: studentCount },
    canEdit && {
      key: "actions",
      label: "",
      className: "table__actions",
      render: (s) => (
        <div className="row-actions">
          <button type="button" className="icon-btn" title="Խմբագրել" onClick={() => setEditing(s)}>
            <EditIcon />
          </button>
          <button type="button" className="icon-btn icon-btn--danger" title="Ջնջել" onClick={() => remove(s)}>
            <TrashIcon />
          </button>
        </div>
      ),
    },
  ].filter(Boolean);

  const clearFilters = () => {
    setSearch("");
    setLevel("");
    place.clear();
  };

  return (
    <>
      <PageHeader
        title="Մասնագիտություններ"
        subtitle={`${rows.length} մասնագիտություն`}
        actions={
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
          <PlaceFilters place={place} withSpecialty={false} />
        </div>
        <div className="filter-row filter-row--end">
          <Segmented
            label="Աստիճան"
            value={level}
            onChange={setLevel}
            options={[
              { value: "", label: "Բոլորը" },
              ...Object.entries(LEVELS).map(([value, l]) => ({ value, label: l.label })),
            ]}
          />
          <button type="button" className="link-btn" onClick={clearFilters}>
            Մաքրել զտիչները
          </button>
        </div>
      </FilterBar>

      <section className="card card--flush">
        <DataTable columns={columns} rows={rows} empty="Մասնագիտություններ չեն գտնվել" />
      </section>

      {editing && (
        <FormModal
          title={editing.id ? "Խմբագրել մասնագիտությունը" : "Նոր մասնագիտություն"}
          fields={fields}
          initialValues={editing}
          onSubmit={save}
          onClose={() => setEditing(null)}
        />
      )}

      {deleting && (
        <MoveAndDeleteModal
          title="Ջնջել մասնագիտությունը"
          name={deleting.name}
          contents={[`${groupsOf(deleting).length} խումբ (${studentCount(deleting)} ուսանող)`]}
          targetLabel="Տեղափոխել խմբերը մասնագիտություն"
          targets={data.specialties
            .filter((s) => s.id !== deleting.id)
            .map((s) => ({ value: s.id, label: `${s.name} (${LEVELS[s.level].label})` }))}
          onConfirm={moveAndDelete}
          onClose={() => setDeleting(null)}
        />
      )}
    </>
  );
}
