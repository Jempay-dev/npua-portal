import { useState } from "react";
import PageHeader from "../../components/ui/PageHeader.jsx";
import DataTable from "../../components/ui/DataTable.jsx";
import FormModal from "../../components/ui/FormModal.jsx";
import { SHARED_ROOM, roomColumns, roomMatches } from "../../components/ui/roomColumns.jsx";
import { FilterBar, NumberFilter, SearchBox, SelectFilter } from "../../components/ui/Filters.jsx";
import { EditIcon, PlusIcon, TrashIcon } from "../../components/ui/Icons.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { addItem, newId, removeItem, updateItem, useData } from "../../data/store.js";

// Դասասենյակներ (դեկանատ): every room, with add / edit / delete.
// The Քննատախտակ uses a room only if it has enough seats and belongs to the subject's ամբիոն or is shared.

export default function RoomsPage() {
  const data = useData();
  const { can } = useAuth();
  const canEdit = can("editData") || can("makeSchedule");

  const [search, setSearch] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [minSeats, setMinSeats] = useState("");
  const [maxSeats, setMaxSeats] = useState("");
  const [editing, setEditing] = useState(null);

  const departmentOptions = data.departments.map((d) => ({ value: d.id, label: d.name }));

  // "shared" in the filter means rooms without an ամբիոն.
  const rooms = data.rooms.filter(
    (r) =>
      (!departmentId || (departmentId === "shared" ? !r.departmentId : r.departmentId === departmentId)) &&
      roomMatches(r, search, minSeats, maxSeats)
  );

  const clearFilters = () => {
    setSearch("");
    setDepartmentId("");
    setMinSeats("");
    setMaxSeats("");
  };

  const fields = [
    { name: "name", label: "Լսարան", required: true },
    { name: "capacity", label: "Տեղերի քանակ", type: "number", required: true },
    { name: "departmentId", label: "Ամբիոն (դատարկ՝ ընդհանուր)", type: "select", full: true, options: departmentOptions },
    { name: "projector", label: "Պրոյեկտոր", type: "yesno" },
    { name: "computer", label: "Համակարգիչ", type: "yesno" },
  ];

  const save = (values) => {
    const room = { ...values, departmentId: values.departmentId || null };
    if (editing.id) updateItem("rooms", editing.id, room);
    else addItem("rooms", { id: newId("r"), ...room });
    setEditing(null);
  };

  const remove = (room) => {
    if (confirm(`Ջնջե՞լ ${room.name} լսարանը։`)) removeItem("rooms", room.id);
  };

  const columns = [
    ...roomColumns(data),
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
      <PageHeader
        title="Դասասենյակներ"
        subtitle="Քննատախտակը օգտագործում է միայն առարկայի ամբիոնի կամ ընդհանուր լսարանները"
        actions={
          canEdit && (
            <button type="button" className="btn btn--primary" onClick={() => setEditing({})}>
              <PlusIcon /> Ավելացնել լսարան
            </button>
          )
        }
      />

      <FilterBar>
        <SearchBox value={search} onChange={setSearch} placeholder="Որոնել ըստ լսարանի համարի" />
        <div className="filter-row">
          <SelectFilter
            label="Ամբիոն"
            value={departmentId}
            onChange={setDepartmentId}
            allLabel="Բոլորը"
            options={[{ value: "shared", label: SHARED_ROOM }, ...departmentOptions]}
          />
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
          title={editing.id ? "Խմբագրել լսարանը" : "Նոր լսարան"}
          fields={fields}
          initialValues={editing}
          onSubmit={save}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}
