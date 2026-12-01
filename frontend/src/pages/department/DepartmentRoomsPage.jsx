import { useState } from "react";
import PageHeader from "../../components/ui/PageHeader.jsx";
import DataTable from "../../components/ui/DataTable.jsx";
import { roomColumns, roomMatches } from "../../components/ui/roomColumns.jsx";
import { FilterBar, NumberFilter, SearchBox } from "../../components/ui/Filters.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { useData } from "../../data/store.js";

// Page for the ամբիոնի վարիչ: the rooms (լսարաններ) that belong to his ամբիոն.
// View only — rooms are added and changed by the դեկանատ. Shared rooms are not listed.

export default function DepartmentRoomsPage() {
  const data = useData();
  const { headOf } = useAuth();
  const [search, setSearch] = useState("");
  const [minSeats, setMinSeats] = useState("");
  const [maxSeats, setMaxSeats] = useState("");

  const ownRooms = data.rooms.filter((r) => r.departmentId === headOf.id);
  const rooms = ownRooms.filter((r) => roomMatches(r, search, minSeats, maxSeats));

  const clearFilters = () => {
    setSearch("");
    setMinSeats("");
    setMaxSeats("");
  };

  return (
    <>
      <PageHeader title="Դասասենյակներ" subtitle={`${headOf.name} · ${ownRooms.length} լսարան`} />

      <FilterBar>
        <SearchBox value={search} onChange={setSearch} placeholder="Որոնել ըստ լսարանի համարի" />
        <div className="filter-row">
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
        <DataTable columns={roomColumns(data, { showDepartment: false })} rows={rooms} empty="Լսարաններ չեն գտնվել" />
      </section>
    </>
  );
}
