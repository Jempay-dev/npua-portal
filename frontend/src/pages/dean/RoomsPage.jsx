import { useState } from "react";
import PageHeader from "../../components/ui/PageHeader.jsx";
import DataTable from "../../components/ui/DataTable.jsx";
import FormModal from "../../components/ui/FormModal.jsx";
import { SHARED_ROOM, UNIVERSITY_ROOM, roomColumns, roomMatches } from "../../components/ui/roomColumns.jsx";
import { FilterBar, NumberFilter, SearchBox, SelectFilter } from "../../components/ui/Filters.jsx";
import { EditIcon, PlusIcon, TrashIcon } from "../../components/ui/Icons.jsx";
import { useAuth, useInstituteData } from "../../context/AuthContext.jsx";
import { addItem, newId, removeItem, updateItem } from "../../data/store.js";
import { instituteLabel } from "../../data/queries.js";

// Դասասենյակներ.
//   Ուսումնական մաս: adds / edits / deletes rooms and says which ինստիտուտ each belongs to (or the whole university).
//   Դեկանատ:  sees its ինստիտուտ's rooms and the university-wide ones; it may only give its own
//             rooms to one of its ամբիոններ (or leave them shared in the ինստիտուտ).
// The Քննատախտակ uses a room only if it has enough seats and the exam may use it (see scheduler.js).

// Special values of the Ամբիոն / Ինստիտուտ filters.
const SHARED = "shared"; // ինստիտուտ room without an ամբիոն
const UNIVERSITY = "university"; // room without an ինստիտուտ

export default function RoomsPage() {
  const data = useInstituteData();
  const { can, isRector, instituteId: myInstitute } = useAuth();
  const canLink = !isRector && can("editData"); // դեկանատ: link own rooms to an ամբիոն

  const [search, setSearch] = useState("");
  const [instituteId, setInstituteId] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [minSeats, setMinSeats] = useState("");
  const [maxSeats, setMaxSeats] = useState("");
  const [editing, setEditing] = useState(null);

  // The Ամբիոն filter only offers ամբիոններ of the chosen ինստիտուտ.
  const departmentChoices = data.departments.filter((d) => !instituteId || d.instituteId === instituteId);

  const ownerMatches = (r) => {
    if (instituteId === UNIVERSITY && r.instituteId) return false;
    if (instituteId && instituteId !== UNIVERSITY && r.instituteId !== instituteId) return false;
    if (departmentId === SHARED) return r.instituteId && !r.departmentId;
    if (departmentId === UNIVERSITY) return !r.instituteId;
    return !departmentId || r.departmentId === departmentId;
  };

  const rooms = data.rooms.filter((r) => ownerMatches(r) && roomMatches(r, search, minSeats, maxSeats));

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
  const fields = isRector
    ? [
        { name: "name", label: "Լսարան", required: true },
        { name: "capacity", label: "Տեղերի քանակ", type: "number", required: true },
        {
          name: "instituteId",
          label: `Ինստիտուտ (դատարկ՝ ${UNIVERSITY_ROOM.toLowerCase()})`,
          type: "select",
          full: true,
          options: data.institutes.map((i) => ({ value: i.id, label: instituteLabel(i) })),
        },
        { name: "projector", label: "Պրոյեկտոր", type: "yesno" },
        { name: "computer", label: "Համակարգիչ", type: "yesno" },
      ]
    : [
        {
          name: "departmentId",
          label: `Ամբիոն (դատարկ՝ ${SHARED_ROOM.toLowerCase()})`,
          type: "select",
          full: true,
          options: data.departments.map((d) => ({ value: d.id, label: d.name })),
        },
      ];

  const save = (values) => {
    if (isRector) {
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

  const actions = (r) => {
    if (isRector) {
      return (
        <div className="row-actions">
          <button type="button" className="icon-btn" title="Խմբագրել" onClick={() => setEditing(r)}>
            <EditIcon />
          </button>
          <button type="button" className="icon-btn icon-btn--danger" title="Ջնջել" onClick={() => remove(r)}>
            <TrashIcon />
          </button>
        </div>
      );
    }
    // University-wide rooms belong to no ինստիտուտ, so a դեկանատ can't give them to an ամբիոն.
    if (!canLink || r.instituteId !== myInstitute) return null;
    return (
      <div className="row-actions">
        <button type="button" className="icon-btn" title="Կապել ամբիոնի հետ" onClick={() => setEditing(r)}>
          <EditIcon />
        </button>
      </div>
    );
  };

  const columns = [
    ...roomColumns(data, { showInstitute: isRector }),
    { key: "actions", label: "", className: "table__actions", render: actions },
  ];

  return (
    <>
      <PageHeader
        title="Դասասենյակներ"
        subtitle={
          isRector
            ? "Լսարանը պատկանում է ինստիտուտի (նրա ամբիոնը նշում է դեկանատը) կամ ամբողջ համալսարանին"
            : "Ձեր ինստիտուտի և համալսարանային լսարանները։ Ինստիտուտի լսարանը կարող եք կապել ամբիոնի հետ"
        }
        actions={
          isRector && (
            <button type="button" className="btn btn--primary" onClick={() => setEditing({})}>
              <PlusIcon /> Ավելացնել լսարան
            </button>
          )
        }
      />

      <FilterBar>
        <SearchBox value={search} onChange={setSearch} placeholder="Որոնել ըստ լսարանի համարի" />
        <div className="filter-row">
          {isRector && (
            <SelectFilter
              label="Ինստիտուտ"
              value={instituteId}
              onChange={chooseInstitute}
              allLabel="Բոլորը"
              options={[
                { value: UNIVERSITY, label: UNIVERSITY_ROOM },
                ...data.institutes.map((i) => ({ value: i.id, label: instituteLabel(i) })),
              ]}
            />
          )}
          {instituteId !== UNIVERSITY && (
            <SelectFilter
              label="Ամբիոն"
              value={departmentId}
              onChange={setDepartmentId}
              allLabel="Բոլորը"
              options={[
                { value: SHARED, label: SHARED_ROOM },
                ...(isRector ? [] : [{ value: UNIVERSITY, label: UNIVERSITY_ROOM }]),
                ...departmentChoices.map((d) => ({ value: d.id, label: d.name })),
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
        <DataTable columns={columns} rows={rooms} empty="Լսարաններ չեն գտնվել" />
      </section>

      {editing && (
        <FormModal
          title={isRector ? (editing.id ? "Խմբագրել լսարանը" : "Նոր լսարան") : `Լսարան ${editing.name}`}
          fields={fields}
          initialValues={editing}
          onSubmit={save}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}
