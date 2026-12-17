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
import LinkCard, { CardButtons } from "../../components/common/LinkCard.jsx";
import { DeleteButton, EditButton } from "../../components/common/IconButtons.jsx";
import { FilterBar, DropdownFilter } from "../../components/common/Filters.jsx";
import { GroupIcon, PlusIcon } from "../../components/common/Icons.jsx";
import { useCurrentUser, useVisibleData } from "../../CurrentUser.jsx";
import { addItem, readDatabase, newId, removeItem, updateDatabase, updateItem } from "../../data/database.js";
import {
  findById,
  instituteShortNameOf,
  specialtiesOfDepartment,
  studentsOfSpecialty,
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
    const studentCount = specialties.reduce(
      (sum, specialty) => sum + studentsOfSpecialty(data, specialty.id).length,
      0,
    );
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

  return (
    <>
      <PageTitle
        title="Ամբիոններ"
        subtitle={`${departments.length} ամբիոն`}
        buttons={
          canEdit && (
            <button type="button" className="button button--main" onClick={() => setEditing({})}>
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

      <div className="link-card-grid">
        {departments.map((department, index) => {
          const head = findById(data.users, department.headId);
          return (
            <LinkCard
              key={department.id}
              color={DEPARTMENT_COLORS[index % DEPARTMENT_COLORS.length]}
              title={department.name}
              smallTitle
              onOpen={() => navigate(`/departments/${department.id}`)}
              footer={
                <>
                  <span>
                    <GroupIcon size={16} /> {teachersOfDepartment(data, department.id).length} դասախոս
                  </span>
                  {canEdit && (
                    <CardButtons>
                      <EditButton iconSize={16} onClick={() => setEditing(department)} />
                      <DeleteButton iconSize={16} onClick={() => remove(department)} />
                    </CardButtons>
                  )}
                </>
              }
            >
              {isAcademicOffice && <p className="link-card__text">{instituteShortNameOf(data, department)}</p>}
              <p className="link-card__text">Վարիչ՝ {head ? fullName(head) : "նշանակված չէ"}</p>
              <div className="chips">
                <span className="chip">{specialtiesOfDepartment(data, department.id).length} մասնագիտություն</span>
              </div>
            </LinkCard>
          );
        })}
      </div>

      {departments.length === 0 && <p className="empty-message">Ամբիոններ չկան</p>}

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
