// Ամբիոններ — colored cards like on the Խմբեր page.
// Clicking a card opens /departments/:id (members + specialties).
// The դեկանատ adds / edits / deletes its own ինստիտուտ's ամբիոններ (rare, but it happens).
// Deleting a non-empty ամբիոն first moves everything in it (specialties with their groups, teachers,
// subjects, rooms) to another ամբիոն of the same ինստիտուտ. The Ուսումնական մաս sees all of them, view only.

import { useState } from "react";
import { useNavigate } from "react-router-dom";
import PageTitle from "../../components/common/PageTitle.jsx";
import FormDialog from "../../components/common/FormDialog.jsx";
import MoveAndDeleteDialog from "../../components/common/MoveAndDeleteDialog.jsx";
import { FilterBar, DropdownFilter } from "../../components/common/Filters.jsx";
import { EditIcon, GroupIcon, PlusIcon, TrashIcon } from "../../components/common/Icons.jsx";
import { useCurrentUser, useVisibleData } from "../../CurrentUser.jsx";
import { addItem, readDatabase, newId, removeItem, updateDatabase, updateItem } from "../../data/database.js";
import {
  findById,
  instituteShortNameOf,
  specialtiesOfDepartment,
  studentsOfGroup,
  teachersOfDepartment,
} from "../../data/lookups.js";
import { fullName } from "../../helpers/format.js";

// Card header colors, taken in turn (a new ամբիոն simply gets the next one).
const DEPARTMENT_COLORS = ["green", "blue", "teal", "purple"];

export default function DepartmentsPage() {
  const navigate = useNavigate();
  const data = useVisibleData();
  const { can, isAcademicOffice, instituteId } = useCurrentUser();
  const canEdit = can("manageAccounts");
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null); // a non-empty ամբիոն waiting for "move to"
  const [shownInstitute, setShownInstitute] = useState(""); // Ուսումնական մաս's filter

  const departments = data.departments.filter((d) => !shownInstitute || d.instituteId === shownInstitute);

  const save = (values) => {
    const department = { name: values.name, headId: values.headId || null };
    if (editing.id) updateItem("departments", editing.id, department);
    else addItem("departments", { id: newId("d"), instituteId, ...department });
    setEditing(null);
  };

  // What is still inside an ամբիոն, as short texts ("2 մասնագիտություն (40 ուսանող)", …).
  const contentsOf = (department) => {
    const specialties = specialtiesOfDepartment(data, department.id);
    const groups = data.groups.filter((g) => specialties.some((s) => s.id === g.specialtyId));
    const students = groups.reduce((sum, g) => sum + studentsOfGroup(data, g.id).length, 0);
    const teachers = teachersOfDepartment(data, department.id).length;
    const subjects = data.subjects.filter((s) => s.departmentId === department.id).length;
    const rooms = data.rooms.filter((r) => r.departmentId === department.id).length;
    return [
      specialties.length > 0 && `${specialties.length} մասնագիտություն (${students} ուսանող)`,
      teachers > 0 && `${teachers} դասախոս`,
      subjects > 0 && `${subjects} առարկա`,
      rooms > 0 && `${rooms} լսարան`,
    ].filter(Boolean);
  };

  const remove = (department) => {
    if (contentsOf(department).length > 0) return setDeleting(department);
    if (confirm(`Ջնջե՞լ այս ամբիոնը՝ «${department.name}»։`)) removeItem("departments", department.id);
  };

  // Move everything to `targetId`, then delete. The target keeps its own վարիչ.
  const moveAndDelete = (targetId) => {
    const current = readDatabase();
    const move = (item) => (item.departmentId === deleting.id ? { ...item, departmentId: targetId } : item);
    updateDatabase({
      specialties: current.specialties.map(move),
      users: current.users.map(move),
      subjects: current.subjects.map(move),
      rooms: current.rooms.map(move),
      departments: current.departments.filter((d) => d.id !== deleting.id),
    });
    setDeleting(null);
  };

  const fields = [
    { name: "name", label: "Անվանում", required: true, full: true },
    {
      name: "headId",
      label: "Ամբիոնի վարիչ",
      type: "select",
      full: true,
      options: editing?.id
        ? teachersOfDepartment(data, editing.id).map((t) => ({ value: t.id, label: fullName(t) }))
        : [],
      hidden: () => !editing?.id, // a new ամբիոն has no teachers yet
    },
  ];

  const openDepartment = (department) => navigate(`/departments/${department.id}`);

  return (
    <>
      <PageTitle
        title="Ամբիոններ"
        subtitle={`${departments.length} ամբիոն`}
        actions={
          canEdit && (
            <button type="button" className="btn btn--primary" onClick={() => setEditing({})}>
              <PlusIcon /> Ավելացնել ամբիոն
            </button>
          )
        }
      />

      {isAcademicOffice && (
        <FilterBar>
          <div className="filter-row">
            <DropdownFilter
              label="Ինստիտուտ"
              value={shownInstitute}
              onChange={setShownInstitute}
              allLabel="Բոլոր ինստիտուտները"
              options={data.institutes.map((i) => ({ value: i.id, label: i.name }))}
            />
          </div>
        </FilterBar>
      )}

      <div className="group-grid">
        {departments.map((d, index) => {
          const head = findById(data.users, d.headId);
          return (
            // The whole card opens the ամբիոն's page.
            <article
              key={d.id}
              className="group-card"
              role="link"
              tabIndex={0}
              onClick={() => openDepartment(d)}
              onKeyDown={(e) => e.key === "Enter" && openDepartment(d)}
            >
              <header
                className={`group-card__head group-card__head--${DEPARTMENT_COLORS[index % DEPARTMENT_COLORS.length]}`}
              >
                <h2 className="department-card__name">{d.name}</h2>
              </header>
              <div className="group-card__body">
                {isAcademicOffice && <p className="group-card__department">{instituteShortNameOf(data, d)}</p>}
                <p className="group-card__department">Վարիչ՝ {head ? fullName(head) : "նշանակված չէ"}</p>
                <div className="chips">
                  <span className="chip">{specialtiesOfDepartment(data, d.id).length} մասնագիտություն</span>
                </div>
              </div>
              <footer className="group-card__foot">
                <span>
                  <GroupIcon size={16} /> {teachersOfDepartment(data, d.id).length} դասախոս
                </span>
                {canEdit && (
                  // Buttons inside the card must not also open the ամբիոն page.
                  <span
                    className="row-actions"
                    onClick={(e) => e.stopPropagation()}
                    onKeyDown={(e) => e.stopPropagation()}
                  >
                    <button type="button" className="icon-btn" title="Խմբագրել" onClick={() => setEditing(d)}>
                      <EditIcon size={16} />
                    </button>
                    <button type="button" className="icon-btn icon-btn--danger" title="Ջնջել" onClick={() => remove(d)}>
                      <TrashIcon size={16} />
                    </button>
                  </span>
                )}
              </footer>
            </article>
          );
        })}
      </div>

      {departments.length === 0 && <p className="empty">Ամբիոններ չկան</p>}

      {editing && (
        <FormDialog
          title={editing.id ? "Խմբագրել ամբիոնը" : "Նոր ամբիոն"}
          fields={fields}
          initialValues={editing}
          onSubmit={save}
          onClose={() => setEditing(null)}
        />
      )}

      {deleting && (
        <MoveAndDeleteDialog
          title="Ջնջել ամբիոնը"
          name={deleting.name}
          contents={contentsOf(deleting)}
          targetLabel="Տեղափոխել ամբիոն"
          targets={data.departments.filter((d) => d.id !== deleting.id).map((d) => ({ value: d.id, label: d.name }))}
          onConfirm={moveAndDelete}
          onClose={() => setDeleting(null)}
        />
      )}
    </>
  );
}
