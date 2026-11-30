import { useState } from "react";
import PageHeader from "../../components/ui/PageHeader.jsx";
import DataTable from "../../components/ui/DataTable.jsx";
import { roomColumns } from "../../components/ui/roomColumns.jsx";
import { FilterBar, SearchBox, SelectFilter } from "../../components/ui/Filters.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { useData } from "../../data/store.js";
import { ROOM_STATUS } from "../../data/constants.js";
import { matches, toOptions } from "../../utils/format.js";

// Page for the ամբիոնի վարիչ: the rooms (լսարաններ) that belong to his ամբիոն.
// View only — rooms are added and changed by the դեկանատ. Shared rooms are not listed.

export default function DepartmentRoomsPage() {
  const data = useData();
  const { headOf } = useAuth();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");

  const ownRooms = data.rooms.filter((r) => r.departmentId === headOf.id);
  const rooms = ownRooms.filter((r) => matches(r.name, search) && (!status || r.status === status));

  return (
    <>
      <PageHeader title="Դասասենյակներ" subtitle={`${headOf.name} · ${ownRooms.length} լսարան`} />

      <FilterBar>
        <SearchBox value={search} onChange={setSearch} placeholder="Որոնել ըստ լսարանի համարի" />
        <div className="filter-row">
          <SelectFilter label="Կարգավիճակ" value={status} onChange={setStatus} allLabel="Բոլորը" options={toOptions(ROOM_STATUS)} />
        </div>
      </FilterBar>

      <section className="card card--flush">
        <DataTable columns={roomColumns(data, { showDepartment: false })} rows={rooms} empty="Լսարաններ չեն գտնվել" />
      </section>
    </>
  );
}
