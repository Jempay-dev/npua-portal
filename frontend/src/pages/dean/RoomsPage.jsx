import { useState } from "react";
import PageHeader from "../../components/ui/PageHeader.jsx";
import DataTable from "../../components/ui/DataTable.jsx";
import FormModal from "../../components/ui/FormModal.jsx";
import Badge from "../../components/ui/Badge.jsx";
import { FilterBar, SelectFilter } from "../../components/ui/Filters.jsx";
import { EditIcon, PlusIcon, TrashIcon } from "../../components/ui/Icons.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { addItem, newId, removeItem, updateItem, useData } from "../../data/store.js";
import { byId } from "../../data/queries.js";
import { ROOM_STATUS } from "../../data/constants.js";
import { toOptions } from "../../utils/format.js";

const SHARED = "Ընդհանուր"; // a room that belongs to no ամբիոն
const yesNo = (value) => (value ? "Այո" : "Ոչ");

export default function RoomsPage() {
  const data = useData();
  const { can } = useAuth();
  const canEdit = can("editData") || can("makeSchedule");

  const [departmentId, setDepartmentId] = useState("");
  const [status, setStatus] = useState("");
  const [editing, setEditing] = useState(null);

  const departmentOptions = data.departments.map((d) => ({ value: d.id, label: d.name }));

  // "shared" in the filter means rooms without an ամբիոն.
  const rooms = data.rooms.filter(
    (r) =>
      (!departmentId || (departmentId === "shared" ? !r.departmentId : r.departmentId === departmentId)) &&
      (!status || r.status === status)
  );

  const fields = [
    { name: "name", label: "Լսարան", required: true },
    { name: "capacity", label: "Տեղերի քանակ", type: "number", required: true },
    { name: "departmentId", label: "Ամբիոն (դատարկ՝ ընդհանուր)", type: "select", full: true, options: departmentOptions },
    { name: "projector", label: "Պրոյեկտոր", type: "yesno" },
    { name: "computer", label: "Համակարգիչ", type: "yesno" },
    { name: "status", label: "Կարգավիճակ", type: "select", required: true, full: true, options: toOptions(ROOM_STATUS) },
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
    { key: "name", label: "Լսարան", className: "strong" },
    { key: "capacity", label: "Տեղեր", className: "num" },
    { key: "department", label: "Ամբիոն", render: (r) => byId(data.departments, r.departmentId)?.name ?? SHARED },
    { key: "projector", label: "Պրոյեկտոր", render: (r) => yesNo(r.projector) },
    { key: "computer", label: "Համակարգիչ", render: (r) => yesNo(r.computer) },
    {
      key: "status",
      label: "Կարգավիճակ",
      render: (r) => <Badge tone={ROOM_STATUS[r.status].tone}>{ROOM_STATUS[r.status].label}</Badge>,
    },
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
        subtitle="Քննատախտակը օգտագործում է միայն առարկայի ամբիոնի կամ ընդհանուր, օգտագործելի լսարանները"
        actions={
          canEdit && (
            <button type="button" className="btn btn--primary" onClick={() => setEditing({ status: "usable" })}>
              <PlusIcon /> Ավելացնել լսարան
            </button>
          )
        }
      />

      <FilterBar>
        <div className="filter-row">
          <SelectFilter
            label="Ամբիոն"
            value={departmentId}
            onChange={setDepartmentId}
            allLabel="Բոլորը"
            options={[{ value: "shared", label: SHARED }, ...departmentOptions]}
          />
          <SelectFilter label="Կարգավիճակ" value={status} onChange={setStatus} allLabel="Բոլորը" options={toOptions(ROOM_STATUS)} />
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
