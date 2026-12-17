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
  const { hasPermission, isAcademicOffice, userInstituteId } = useCurrentUser();
  const canEdit = hasPermission("editStudyData");
  const [editing, setEditing] = useState(null); // null = form closed, {} = a new ամբիոն, an ամբիոն = edit it
  const [deleting, setDeleting] = useState(null); // a non-empty ամբիոն waiting for "move to"
  const [chosenInstituteId, setChosenInstituteId] = useState(""); // the Ուսումնական մաս's filter

  const departments = data.departments.filter(
    (department) => !chosenInstituteId || department.instituteId === chosenInstituteId,
  );

  const save = (values) => {
    const name = values.name.trim();
    if (data.departments.some((other) => other.name === name && other.id !== editing.id)) {
      return alert("Այս անվանումով ամբիոն արդեն կա։");
    }
    const department = { name, headId: values.headId || null };
    if (editing.id) updateItem("departments", editing.id, department);
    else addItem("departments", { id: newId("d"), instituteId: userInstituteId, ...department });
    setEditing(null);
  };

  // What is still inside an ամբիոն, as short texts ("2 մասնագիտություն (40 ուսանող)", …).
  const contentsOf = (department) => {
    const specialties = specialtiesOfDepartment(data, department.id);
    const groups = data.groups.filter((group) => specialties.some((specialty) => specialty.id === group.specialtyId));
    const studentCount = groups.reduce((sum, group) => sum + studentsOfGroup(data, group.id).length, 0);
    const teacherCount = teachersOfDepartment(data, department.id).length;
    const subjectCount = data.subjects.filter((subject) => subject.departmentId === department.id).length;
    const roomCount = data.rooms.filter((room) => room.departmentId === department.id).length;
    return [
      specialties.length > 0 && `${specialties.length} մասնագիտություն (${studentCount} ուսանող)`,
      teacherCount > 0 && `${teacherCount} դասախոս`,
      subjectCount > 0 && `${subjectCount} առարկա`,
      roomCount > 0 && `${roomCount} լսարան`,
    ].filter(Boolean);
  };

  const remove = (department) => {
    if (contentsOf(department).length > 0) return setDeleting(department);
    if (confirm(`Ջնջե՞լ այս ամբիոնը՝ «${department.name}»։`)) removeItem("departments", department.id);
  };

  // Move everything to the chosen ամբիոն, then delete. The chosen ամբիոն keeps its own վարիչ.
  const moveAndDelete = (targetId) => {
    const current = readDatabase();
    const moveToTarget = (item) => (item.departmentId === deleting.id ? { ...item, departmentId: targetId } : item);
    updateDatabase({
      specialties: current.specialties.map(moveToTarget),
      users: current.users.map(moveToTarget),
      subjects: current.subjects.map(moveToTarget),
      rooms: current.rooms.map(moveToTarget),
      departments: current.departments.filter((department) => department.id !== deleting.id),
    });
    setDeleting(null);
  };

  const fields = [
    { name: "name", label: "Անվանում", required: true, fullWidth: true },
    {
      name: "headId",
      label: "Ամբիոնի վարիչ",
      type: "select",
      fullWidth: true,
      options: editing?.id
        ? teachersOfDepartment(data, editing.id).map((teacher) => ({ value: teacher.id, label: fullName(teacher) }))
        : [],
      hiddenWhen: () => !editing?.id, // a new ամբիոն has no teachers yet
    },
  ];

  const openDepartment = (department) => navigate(`/departments/${department.id}`);

  return (
    <>
      <PageTitle
        title="Ամբիոններ"
        subtitle={`${departments.length} ամբիոն`}
        buttons={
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
              value={chosenInstituteId}
              onChange={setChosenInstituteId}
              allOptionLabel="Բոլոր ինստիտուտները"
              options={data.institutes.map((institute) => ({ value: institute.id, label: institute.name }))}
            />
          </div>
        </FilterBar>
      )}

      <div className="group-grid">
        {departments.map((department, index) => {
          const head = findById(data.users, department.headId);
          return (
            // The whole card opens the ամբիոն's page.
            <article
              key={department.id}
              className="group-card"
              role="link"
              tabIndex={0}
              onClick={() => openDepartment(department)}
              onKeyDown={(event) => event.key === "Enter" && openDepartment(department)}
            >
              <header
                className={`group-card__head group-card__head--${DEPARTMENT_COLORS[index % DEPARTMENT_COLORS.length]}`}
              >
                <h2 className="department-card__name">{department.name}</h2>
              </header>
              <div className="group-card__body">
                {isAcademicOffice && <p className="group-card__department">{instituteShortNameOf(data, department)}</p>}
                <p className="group-card__department">Վարիչ՝ {head ? fullName(head) : "նշանակված չէ"}</p>
                <div className="chips">
                  <span className="chip">{specialtiesOfDepartment(data, department.id).length} մասնագիտություն</span>
                </div>
              </div>
              <footer className="group-card__foot">
                <span>
                  <GroupIcon size={16} /> {teachersOfDepartment(data, department.id).length} դասախոս
                </span>
                {canEdit && (
                  // Buttons inside the card must not also open the ամբիոն page.
                  <span
                    className="row-actions"
                    onClick={(event) => event.stopPropagation()}
                    onKeyDown={(event) => event.stopPropagation()}
                  >
                    <button type="button" className="icon-btn" title="Խմբագրել" onClick={() => setEditing(department)}>
                      <EditIcon size={16} />
                    </button>
                    <button
                      type="button"
                      className="icon-btn icon-btn--danger"
                      title="Ջնջել"
                      onClick={() => remove(department)}
                    >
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
          itemName={deleting.name}
          contents={contentsOf(deleting)}
          targetLabel="Տեղափոխել ամբիոն"
          targets={data.departments
            .filter((department) => department.id !== deleting.id)
            .map((department) => ({ value: department.id, label: department.name }))}
          onConfirm={moveAndDelete}
          onClose={() => setDeleting(null)}
        />
      )}
    </>
  );
}
