// Դասասենյակներ.
//   Ուսումնական մաս: adds / edits / deletes rooms and says which ինստիտուտ each belongs to (or the whole university).
//   Դեկանատ: sees its ինստիտուտ's rooms and the university-wide ones; it may only give its own
//            rooms to one of its ամբիոններ (or leave them shared in the ինստիտուտ).
// The Քննատախտակ uses a room only if it has enough seats and the exam may use it (see rules/examSchedule.js).

import { useState } from "react";
import PageTitle from "../../components/common/PageTitle.jsx";
import DataTable from "../../components/common/DataTable.jsx";
import FormDialog from "../../components/common/FormDialog.jsx";
import { SHARED_ROOM, UNIVERSITY_ROOM, roomTableColumns, roomMatchesFilters } from "./roomTable.jsx";
import { FilterBar, NumberFilter, SearchBox, DropdownFilter } from "../../components/common/Filters.jsx";
import { EditIcon, PlusIcon, TrashIcon } from "../../components/common/Icons.jsx";
import { useCurrentUser, useVisibleData } from "../../CurrentUser.jsx";
import { addItem, newId, removeItem, updateItem } from "../../data/database.js";

// Special values of the Ամբիոն / Ինստիտուտ filters.
const SHARED = "shared"; // an ինստիտուտ's room without an ամբիոն
const UNIVERSITY = "university"; // a room without an ինստիտուտ

export default function RoomsPage() {
  const data = useVisibleData();
  const { hasPermission, isAcademicOffice, userInstituteId } = useCurrentUser();
  const canChooseDepartment = !isAcademicOffice && hasPermission("editStudyData"); // դեկանատ: give a room to an ամբիոն

  const [search, setSearch] = useState("");
  const [instituteId, setInstituteId] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [minSeats, setMinSeats] = useState("");
  const [maxSeats, setMaxSeats] = useState("");
  const [editing, setEditing] = useState(null); // null = form closed, {} = a new room, a room = edit it

  // The Ամբիոն filter only offers ամբիոններ of the chosen ինստիտուտ.
  const departmentChoices = data.departments.filter(
    (department) => !instituteId || department.instituteId === instituteId,
  );

  const ownerMatches = (room) => {
    if (instituteId === UNIVERSITY && room.instituteId) return false;
    if (instituteId && instituteId !== UNIVERSITY && room.instituteId !== instituteId) return false;
    if (departmentId === SHARED) return room.instituteId && !room.departmentId;
    if (departmentId === UNIVERSITY) return !room.instituteId;
    return !departmentId || room.departmentId === departmentId;
  };

  const rooms = data.rooms.filter((room) => ownerMatches(room) && roomMatchesFilters(room, search, minSeats, maxSeats));

  const chooseInstitute = (id) => {
    setInstituteId(id);
    setDepartmentId("");
  };

  const clearFilters = () => {
    setSearch("");
    setInstituteId("");
    setDepartmentId("");
    setMinSeats("");
    setMaxSeats("");
  };

  // Ուսումնական մաս: the room itself. Դեկանատ: only which of its ամբիոններ owns it.
  const fields = isAcademicOffice
    ? [
        { name: "name", label: "Լսարան", required: true },
        { name: "seats", label: "Տեղերի քանակ", type: "number", required: true },
        {
          name: "instituteId",
          label: `Ինստիտուտ (դատարկ՝ ${UNIVERSITY_ROOM.toLowerCase()})`,
          type: "select",
          fullWidth: true,
          options: data.institutes.map((institute) => ({ value: institute.id, label: institute.name })),
        },
        { name: "hasProjector", label: "Պրոյեկտոր", type: "yesno" },
        { name: "hasComputer", label: "Համակարգիչ", type: "yesno" },
      ]
    : [
        {
          name: "departmentId",
          label: `Ամբիոն (դատարկ՝ ${SHARED_ROOM.toLowerCase()})`,
          type: "select",
          fullWidth: true,
          options: data.departments.map((department) => ({ value: department.id, label: department.name })),
        },
      ];

  const save = (values) => {
    if (isAcademicOffice) {
      const room = { ...values, instituteId: values.instituteId || null };
      // Moved to another ինստիտուտ → its old ամբիոն no longer applies.
      if (!editing.id || room.instituteId !== editing.instituteId) room.departmentId = null;
      if (editing.id) updateItem("rooms", editing.id, room);
      else addItem("rooms", { id: newId("r"), ...room });
    } else {
      updateItem("rooms", editing.id, { departmentId: values.departmentId || null });
    }
    setEditing(null);
  };

  const remove = (room) => {
    if (confirm(`Ջնջե՞լ ${room.name} լսարանը։`)) removeItem("rooms", room.id);
  };

  const rowButtons = (room) => {
    if (isAcademicOffice) {
      return (
        <div className="row-actions">
          <button type="button" className="icon-btn" title="Խմբագրել" onClick={() => setEditing(room)}>
            <EditIcon />
          </button>
          <button type="button" className="icon-btn icon-btn--danger" title="Ջնջել" onClick={() => remove(room)}>
            <TrashIcon />
          </button>
        </div>
      );
    }
    // University-wide rooms belong to no ինստիտուտ, so a դեկանատ can't give them to an ամբիոն.
    if (!canChooseDepartment || room.instituteId !== userInstituteId) return null;
    return (
      <div className="row-actions">
        <button type="button" className="icon-btn" title="Կապել ամբիոնի հետ" onClick={() => setEditing(room)}>
          <EditIcon />
        </button>
      </div>
    );
  };

  const columns = [
    ...roomTableColumns(data, { showInstitute: isAcademicOffice }),
    { key: "actions", label: "", className: "table__actions", render: rowButtons },
  ];

  return (
    <>
      <PageTitle
        title="Դասասենյակներ"
        subtitle={
          isAcademicOffice
            ? "Լսարանը պատկանում է ինստիտուտի (նրա ամբիոնը նշում է դեկանատը) կամ ամբողջ համալսարանին"
            : "Ձեր ինստիտուտի և համալսարանային լսարանները։ Ինստիտուտի լսարանը կարող եք կապել ամբիոնի հետ"
        }
        buttons={
          isAcademicOffice && (
            <button type="button" className="btn btn--primary" onClick={() => setEditing({})}>
              <PlusIcon /> Ավելացնել լսարան
            </button>
          )
        }
      />

      <FilterBar>
        <SearchBox value={search} onChange={setSearch} placeholder="Որոնել ըստ լսարանի համարի" />
        <div className="filter-row">
          {isAcademicOffice && (
            <DropdownFilter
              label="Ինստիտուտ"
              value={instituteId}
              onChange={chooseInstitute}
              allOptionLabel="Բոլորը"
              options={[
                { value: UNIVERSITY, label: UNIVERSITY_ROOM },
                ...data.institutes.map((institute) => ({ value: institute.id, label: institute.name })),
              ]}
            />
          )}
          {instituteId !== UNIVERSITY && (
            <DropdownFilter
              label="Ամբիոն"
              value={departmentId}
              onChange={setDepartmentId}
              allOptionLabel="Բոլորը"
              options={[
                { value: SHARED, label: SHARED_ROOM },
                ...(isAcademicOffice ? [] : [{ value: UNIVERSITY, label: UNIVERSITY_ROOM }]),
                ...departmentChoices.map((department) => ({ value: department.id, label: department.name })),
              ]}
            />
          )}
          <NumberFilter label="Նվազագույն տեղեր" value={minSeats} onChange={setMinSeats} placeholder="օր.՝ 40" />
          <NumberFilter label="Առավելագույն տեղեր" value={maxSeats} onChange={setMaxSeats} placeholder="օր.՝ 100" />
        </div>
        <div className="filter-row--end">
          <button type="button" className="link-btn" onClick={clearFilters}>
            Մաքրել զտիչները
          </button>
        </div>
      </FilterBar>

      <section className="card card--flush">
        <DataTable columns={columns} rows={rooms} emptyText="Լսարաններ չեն գտնվել" />
      </section>

      {editing && (
        <FormDialog
          title={isAcademicOffice ? (editing.id ? "Խմբագրել լսարանը" : "Նոր լսարան") : `Լսարան ${editing.name}`}
          fields={fields}
          initialValues={editing}
          onSubmit={save}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}
