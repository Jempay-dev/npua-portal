import { useState } from "react";
import PageTitle from "../../components/common/PageTitle.jsx";
import DataTable from "../../components/common/DataTable.jsx";
import { roomTableColumns, roomMatchesFilters } from "./roomTable.jsx";
import { FilterBar, NumberFilter, SearchBox } from "../../components/common/Filters.jsx";
import { useCurrentUser } from "../../CurrentUser.jsx";
import { useDatabase } from "../../data/database.js";

// Page for the ամբիոնի վարիչ: the rooms (լսարաններ) that belong to his ամբիոն.
// View only — rooms are added and changed by the դեկանատ. Shared rooms are not listed.

export default function DepartmentRoomsPage() {
  const data = useDatabase();
  const { ledDepartment } = useCurrentUser();
  const [search, setSearch] = useState("");
  const [minSeats, setMinSeats] = useState("");
  const [maxSeats, setMaxSeats] = useState("");

  const ownRooms = data.rooms.filter((r) => r.departmentId === ledDepartment.id);
  const rooms = ownRooms.filter((r) => roomMatchesFilters(r, search, minSeats, maxSeats));

  const clearFilters = () => {
    setSearch("");
    setMinSeats("");
    setMaxSeats("");
  };

  return (
    <>
      <PageTitle title="Դասասենյակներ" subtitle={`${ledDepartment.name} · ${ownRooms.length} լսարան`} />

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
        <DataTable
          columns={roomTableColumns(data, { showDepartment: false })}
          rows={rooms}
          empty="Լսարաններ չեն գտնվել"
        />
      </section>
    </>
  );
}
